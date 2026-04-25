/* ── routes/applications.routes.js ── */
'use strict';

const express     = require('express');
const rateLimit   = require('express-rate-limit');
const Application = require('../models/Application');
const { verifyToken, requireVerified } = require('../middleware/auth');
const { requirePlan }                  = require('../middleware/planGate');

const router = express.Router();

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: 'Trop de requêtes. Ralentissez.' }
});

/* ══════════════════════════════════════════════════════════════
   GET /applications
   → Toutes les candidatures de l'utilisateur (tri par date desc)
══════════════════════════════════════════════════════════════ */
router.get('/', verifyToken, requireVerified, requirePlan(['max']), async (req, res) => {
  try {
    const apps = await Application.find({ userId: req.user._id })
      .sort({ appliedAt: -1, createdAt: -1 })
      .lean();
    res.json({ applications: apps });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /applications
   → Crée une nouvelle candidature
══════════════════════════════════════════════════════════════ */
router.post('/', verifyToken, requireVerified, requirePlan(['max']), writeLimiter, async (req, res) => {
  try {
    const { jobTitle, company, platform, jobUrl, location, salary, status, appliedAt, followUpDate, contactName, contactEmail, notes } = req.body;

    if (!jobTitle || !jobTitle.trim()) return res.status(400).json({ error: 'Le titre du poste est requis.' });
    if (!company  || !company.trim())  return res.status(400).json({ error: 'Le nom de l\'entreprise est requis.' });

    const app = await Application.create({
      userId:       req.user._id,
      jobTitle:     jobTitle.trim().slice(0, 200),
      company:      company.trim().slice(0, 200),
      platform:     platform || 'Autre',
      jobUrl:       jobUrl   || null,
      location:     location || '',
      salary:       salary   || '',
      status:       status   || 'en_attente',
      appliedAt:    appliedAt ? new Date(appliedAt) : new Date(),
      followUpDate: followUpDate ? new Date(followUpDate) : null,
      contactName:  contactName  || '',
      contactEmail: contactEmail || '',
      notes:        notes        || ''
    });

    res.status(201).json({ application: app });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   PUT /applications/:id
   → Met à jour une candidature existante
══════════════════════════════════════════════════════════════ */
router.put('/:id', verifyToken, requireVerified, requirePlan(['max']), writeLimiter, async (req, res) => {
  try {
    const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
    if (!app) return res.status(404).json({ error: 'Candidature introuvable.' });

    const fields = ['jobTitle','company','platform','jobUrl','location','salary','status','contactName','contactEmail','notes'];
    fields.forEach(f => { if (req.body[f] !== undefined) app[f] = req.body[f]; });

    if (req.body.appliedAt    !== undefined) app.appliedAt    = req.body.appliedAt    ? new Date(req.body.appliedAt)    : null;
    if (req.body.followUpDate !== undefined) app.followUpDate = req.body.followUpDate ? new Date(req.body.followUpDate) : null;

    await app.save();
    res.json({ application: app });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   DELETE /applications/:id
   → Supprime une candidature
══════════════════════════════════════════════════════════════ */
router.delete('/:id', verifyToken, requireVerified, requirePlan(['max']), writeLimiter, async (req, res) => {
  try {
    const result = await Application.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Candidature introuvable.' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

module.exports = router;
