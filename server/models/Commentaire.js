/* ── models/Commentaire.js ── */
'use strict';

const mongoose = require('mongoose');

const CommentaireSchema = new mongoose.Schema({

  // ── Identité (depuis le compte connecté — null si anonyme) ────
  email:     { type: String, default: null },
  firstName: { type: String, default: null, trim: true },
  lastName:  { type: String, default: null, trim: true },

  // ── Feedback ──────────────────────────────────────────────────
  rating:  { type: Number, min: 1, max: 5, default: null },
  comment: { type: String, default: null, trim: true, maxlength: 1000 },

  // ── Contexte ──────────────────────────────────────────────────
  format:  { type: String, enum: ['pdf', 'jpg', 'png', null], default: null },

  createdAt: { type: Date, default: Date.now }

}, { versionKey: false });

module.exports = mongoose.model('Commentaire', CommentaireSchema);
