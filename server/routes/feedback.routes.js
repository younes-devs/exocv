/* ── routes/feedback.routes.js ── */
'use strict';

const express    = require('express');
const rateLimit  = require('express-rate-limit');
const jwt        = require('jsonwebtoken');
const Commentaire = require('../models/Commentaire');
const User        = require('../models/User');

const router = express.Router();

const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 10,
  message: { error: 'Trop de tentatives. Réessayez plus tard.' },
  standardHeaders: true, legacyHeaders: false
});

/* ══════════════════════════════════════════════════════════
   POST /feedback
   Body : { rating?, comment?, format? }
   Auth : optionnelle — on enrichit avec les infos user si token valide
══════════════════════════════════════════════════════════ */
router.post('/', feedbackLimiter, async (req, res) => {
  try {
    // ── Auth optionnelle : tente de lire le JWT si présent ──────
    let email = null, firstName = null, lastName = null;

    const authHeader = req.headers['authorization'] || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
        const userId  = decoded.id || decoded._id;
        if (userId) {
          const user = await User.findById(userId).lean();
          if (user) {
            email     = user.email     || null;
            firstName = user.firstName || null;
            lastName  = user.lastName  || null;
          }
        }
      } catch (_) { /* token invalide ou expiré — on continue sans user */ }
    }

    // ── Validation payload ───────────────────────────────────────
    const { rating, comment, format } = req.body;

    const ratingVal  = rating  ? parseInt(rating, 10) : null;
    const commentVal = comment ? String(comment).trim().slice(0, 1000) : null;
    const formatVal  = ['pdf', 'jpg', 'png'].includes(format) ? format : null;

    if (ratingVal !== null && (isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5)) {
      return res.status(400).json({ error: 'Note invalide (1-5).' });
    }

    // Rien à enregistrer si ni note ni commentaire
    if (!ratingVal && !commentVal) {
      return res.status(400).json({ error: 'Veuillez fournir une note ou un commentaire.' });
    }

    // ── Sauvegarde ───────────────────────────────────────────────
    const doc = new Commentaire({
      email,
      firstName,
      lastName,
      rating:  ratingVal,
      comment: commentVal,
      format:  formatVal
    });
    await doc.save();

    res.json({ ok: true });
  } catch (err) {
    console.error('Feedback error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

module.exports = router;
