/* ── models/Application.js ── */
'use strict';

const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  jobTitle: { type: String, required: true, trim: true, maxlength: 200 },
  company:  { type: String, required: true, trim: true, maxlength: 200 },

  platform: {
    type: String,
    default: 'Autre',
    enum: ['LinkedIn', 'Indeed', 'Welcome to the Jungle', 'Monster', 'Apec', 'Glassdoor', 'Site entreprise', 'Recommandation', 'Autre'],
    maxlength: 100
  },

  jobUrl:   { type: String, default: null, trim: true, maxlength: 500 },
  location: { type: String, default: '', trim: true, maxlength: 200 },
  salary:   { type: String, default: '', trim: true, maxlength: 100 },

  status: {
    type: String,
    enum: ['en_attente', 'entretien_planifie', 'entretien_passe', 'offre_recue', 'accepte', 'refuse', 'abandonne'],
    default: 'en_attente'
  },

  appliedAt:    { type: Date, default: Date.now },
  followUpDate: { type: Date, default: null },

  contactName:  { type: String, default: '', trim: true, maxlength: 200 },
  contactEmail: { type: String, default: '', trim: true, maxlength: 200 },

  notes: { type: String, default: '', trim: true, maxlength: 3000 }

}, { timestamps: true });

module.exports = mongoose.model('Application', ApplicationSchema);
