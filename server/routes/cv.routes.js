/* ── routes/cv.routes.js ── */
'use strict';

const express   = require('express');
const mongoose  = require('mongoose');
const rateLimit = require('express-rate-limit');
const { verifyToken, requireVerified } = require('../middleware/auth');

const router = express.Router();

/* ── Rate limiter sync ── */
const syncLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,  // 2 min
  max:      5,               // 5 syncs/2min max — stoppe les boucles retry
  message:  { error: 'Trop de syncs. Ralentissez.' }
});

/* ── Limite taille body spécifique sync (3 MB max) ── */
const syncBodyLimit = express.json({ limit: '3mb' });

/* ── Timeout bulkWrite : 30s max pour éviter les requêtes de 186s ── */
function withTimeout(promise, ms) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Timeout après ${ms}ms`)), ms)
  );
  return Promise.race([promise, timeout]);
}

/* ── Limite photo : 1 MB max en base64 (après compression frontend ~20-60 KB) ── */
const PHOTO_MAX_BYTES = 1_000_000;

/* ══════════════════════════════════════════════════════════════
   SCHÉMA MongoDB pour les CV
   Stocké dans la même base que les users, collection "exocvfiles"
══════════════════════════════════════════════════════════════ */
const ExoCVfileSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  localId:   { type: String, required: true },    // l'ID généré côté client (cv_timestamp_xxx)
  name:      { type: String, default: 'Mon CV', maxlength: 100 },
  star:      { type: Boolean, default: false },
  tpl:       { type: String, default: 'classic' },
  preview:   { type: String, default: 'Nouveau CV', maxlength: 200 },
  thumb:     { type: String, default: '?', maxlength: 10 },
  data:      { type: mongoose.Schema.Types.Mixed },  // tout le snapshot CV
  photo:     { type: String, default: null },         // base64 (limité)
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Index composé userId + localId pour unicité par user
ExoCVfileSchema.index({ userId: 1, localId: 1 }, { unique: true });

const ExoCVfile = mongoose.model('ExoCVfile', ExoCVfileSchema);

/* ══════════════════════════════════════════════════════════════
   GET /cv/all
   → Retourne tous les CV de l'utilisateur (sans les photos)
══════════════════════════════════════════════════════════════ */
router.get('/all', verifyToken, requireVerified, async (req, res) => {
  try {
    const profiles = await ExoCVfile.find(
      { userId: req.user._id },
      { photo: 0, data: 0 }   // exclure photo et data (trop lourd pour listing)
    ).sort({ updatedAt: -1 }).lean();

    res.json({ ok: true, profiles });
  } catch (err) {
    console.error('CV list error:', err.message);
    res.status(500).json({ error: 'Erreur lors du chargement des CV.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   GET /cv/:localId
   → Retourne un CV complet avec ses données (pour restauration)
══════════════════════════════════════════════════════════════ */
router.get('/:localId', verifyToken, requireVerified, async (req, res) => {
  try {
    const profile = await ExoCVfile.findOne({
      userId:  req.user._id,
      localId: req.params.localId
    }).lean();

    if (!profile) {
      return res.status(404).json({ error: 'CV introuvable.' });
    }

    res.json({ ok: true, profile });
  } catch (err) {
    console.error('CV get error:', err.message);
    res.status(500).json({ error: 'Erreur lors du chargement du CV.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /cv/sync
   Body : { profiles: [...metas], data: { localId: snapshot } }
   → Upsert de tous les profils locaux vers MongoDB
   → Stratégie : last-write-wins sur updatedAt
══════════════════════════════════════════════════════════════ */
router.post('/sync', syncLimiter, syncBodyLimit, verifyToken, requireVerified, async (req, res) => {
  const t0 = Date.now();
  try {
    const { profiles, data, photos } = req.body;

    if (!Array.isArray(profiles) || profiles.length === 0) {
      return res.json({ ok: true, synced: 0 });
    }

    // Limiter le nombre de CV (éviter abus)
    if (profiles.length > 20) {
      return res.status(400).json({ error: 'Maximum 20 CV par compte.' });
    }

    const userId = req.user._id;
    const ops    = [];

    const LOCAL_ID_REGEX = /^[a-zA-Z0-9_\-]{1,64}$/;

    for (const meta of profiles) {
      if (!meta.id || typeof meta.id !== 'string') continue;
      // Valider le format de l'ID local (alphanumérique + _ -)
      if (!LOCAL_ID_REGEX.test(meta.id)) continue;

      const snapshot  = data && data[meta.id] ? data[meta.id] : null;
      const photo     = photos && photos[meta.id] ? photos[meta.id] : null;

      // Vérifier que la photo ne dépasse pas 400 KB
      if (photo && photo.length > PHOTO_MAX_BYTES) {
        console.warn(`  ⚠ Photo trop grande pour ${meta.id} (${photo.length} bytes), ignorée`);
      }

      // Date : accepter uniquement une date valide, pas dans le futur
      let updatedAt = new Date();
      if (meta.updatedAt) {
        const d = new Date(meta.updatedAt);
        if (!isNaN(d.getTime()) && d <= new Date()) updatedAt = d;
      }

      // Template : whitelist
      const VALID_TPLS = ['classic','modern','minimal','bold','elegant','compact','executive','tech','timeline','split','noir','terra','grid'];
      const safeTpl = VALID_TPLS.includes(meta.tpl) ? meta.tpl : 'classic';

      const update = {
        userId,
        localId:   meta.id,
        name:      (meta.name || 'Mon CV').substring(0, 100),
        star:      !!meta.star,
        tpl:       safeTpl,
        preview:   (meta.preview || 'Nouveau CV').substring(0, 200),
        thumb:     (meta.thumb || '?').substring(0, 10),
        updatedAt
      };

      if (snapshot)                                update.data  = snapshot;
      if (photo && photo.length <= PHOTO_MAX_BYTES) update.photo = photo;

      ops.push({
        updateOne: {
          filter: { userId, localId: meta.id },
          update: { $set: update },
          upsert: true
        }
      });
    }

    if (ops.length > 0) {
      // Timeout 30s max — évite les requêtes suspendues indéfiniment
      await withTimeout(
        ExoCVfile.bulkWrite(ops, { ordered: false }),
        30_000
      );
    }

    const ms = Date.now() - t0;
    if (ms > 5000) console.warn(`  ⚠ Sync lente : ${req.user.email} → ${ms}ms`);
    console.log(`  ✓ CV sync : ${req.user.email} (${ops.length} profils) ${ms}ms`);
    res.json({ ok: true, synced: ops.length });

  } catch (err) {
    const ms = Date.now() - t0;
    if (err.message && err.message.startsWith('Timeout')) {
      console.error(`  ✗ CV sync timeout : ${req.user?.email} après ${ms}ms`);
      return res.status(503).json({ error: 'Sync timeout. Réessayez.' });
    }
    console.error('CV sync error:', err.message);
    res.status(500).json({ error: 'Erreur de synchronisation.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   DELETE /cv/:localId
   → Supprime un CV du cloud (appelé quand l'user supprime un profil)
══════════════════════════════════════════════════════════════ */
router.delete('/:localId', verifyToken, requireVerified, async (req, res) => {
  try {
    await ExoCVfile.deleteOne({
      userId:  req.user._id,
      localId: req.params.localId
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('CV delete error:', err.message);
    res.status(500).json({ error: 'Erreur lors de la suppression.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   GET /cv/restore/all
   → Télécharge tous les CV du cloud pour restauration locale
   → Utilisé quand l'user se connecte sur un nouvel appareil
══════════════════════════════════════════════════════════════ */
router.get('/restore/all', verifyToken, requireVerified, async (req, res) => {
  try {
    const profiles = await ExoCVfile.find(
      { userId: req.user._id }
    ).sort({ updatedAt: -1 }).lean();

    res.json({ ok: true, profiles });
  } catch (err) {
    console.error('CV restore error:', err.message);
    res.status(500).json({ error: 'Erreur lors de la restauration.' });
  }
});

module.exports = router;