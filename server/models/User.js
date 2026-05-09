/* ── models/User.js ── */
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');

const UserSchema = new mongoose.Schema({

  email: {
    type: String, required: true, unique: true,
    lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email invalide']
  },

  password: {
    type: String,
    minlength: 8,
    select: false,
    // Requis seulement si le compte n'est pas Google
    required: function() { return !this.googleId; }
  },

  // ── Identité ──────────────────────────────────────────────
  firstName: { type: String, default: null, trim: true },
  lastName:  { type: String, default: null, trim: true },

  // ── Google OAuth ───────────────────────────────────────────
  googleId:      { type: String, default: null, sparse: true },
  googlePicture: { type: String, default: null },

  verified: { type: Boolean, default: false },

  verifyToken:   { type: String, select: false },
  verifyExpires: { type: Date,   select: false },

  resetToken:    { type: String, select: false },
  resetExpires:  { type: Date,   select: false },

  // ── Plan & abonnement ──────────────────────────────────────
  plan: {
    type: String,
    enum: ['free', 'pro', 'max'],
    default: 'free'
  },

  planPeriod: {
    type: String,
    enum: ['monthly', 'annual', null],
    default: null
  },

  planExpiresAt: { type: Date, default: null },

  // ── Crédits IA unitaires ($2 chacun) ───────────────────────
  aiCredits:   { type: Number, default: 0, min: 0 },
  firstAiUsed: { type: Boolean, default: false }, // 1 IA gratuite utilisée

  // ── Limites pro (15/jour, 3 min entre requêtes) ────────────
  aiUsedToday: { type: Number, default: 0 },
  aiDayReset:  { type: Date, default: null },
  lastAiAt:    { type: Date, default: null },

  // ── Limites free (1 par action toutes les 24h) ─────────────
  lastImproveAt:     { type: Date, default: null },
  lastCoverLetterAt: { type: Date, default: null },
  lastScoreAt:       { type: Date, default: null },

  // ── Limite interview IA (15/jour, 3 min entre requêtes — plan Max) ──
  interviewUsedToday: { type: Number, default: 0 },
  interviewDayReset:  { type: Date, default: null },
  lastInterviewAt:    { type: Date, default: null },

  // ── Protection brute-force compte ─────────────────────────
  loginAttempts: { type: Number, default: 0 },
  lockUntil:     { type: Date,   default: null },

  // ── Cooldown export (PDF/JPG/PNG — 4 min, free + pro) ─────
  lastPdfAt: { type: Date, default: null },

  // ── Paddle (legacy — conservé pour les anciens abonnements) ──
  paddleCustomerId:     { type: String, default: null },
  paddleSubscriptionId: { type: String, default: null },

  // ── Lemon Squeezy ─────────────────────────────────────────
  lsCustomerId:       { type: String, default: null },
  lsSubscriptionId:   { type: String, default: null },
  // Idempotency : IDs des commandes déjà traitées (évite double crédit sur retry webhook)
  lsProcessedOrderIds: { type: [String], default: [], select: false },

  // ── Compatibilité legacy ───────────────────────────────────
  cvGenerated: { type: Number, default: 0 },

  // ── Notifications ──────────────────────────────────────────
  emailNotifications: {
    cvReminder:  { type: Boolean, default: true },
    weeklyTip:   { type: Boolean, default: false },
    planExpiry:  { type: Boolean, default: true },
    newFeatures: { type: Boolean, default: true }
  },

  // ── Sessions entretien IA ──────────────────────────────────
  interviewSessions: {
    type: [{
      _id:       { type: mongoose.Schema.Types.ObjectId, auto: true },
      title:     { type: String, required: true },
      company:   { type: String, default: '' },
      questions: [{
        q:    { type: String },
        a:    { type: String },
        type: { type: String }
      }],
      createdAt: { type: Date, default: Date.now }
    }],
    default: []
  },

  lastCvActivity: { type: Date, default: null },
  lastLogin:      { type: Date, default: null },
  createdAt:      { type: Date, default: Date.now }

}, { versionKey: false });

/* ── Hash avant sauvegarde ── */
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/* ── Méthodes d'instance ── */
UserSchema.methods.comparePassword = async function(plain) {
  if (!this.password) return false; // compte Google sans mot de passe
  return bcrypt.compare(plain, this.password);
};

UserSchema.methods.isGoogleOnly = function() {
  return !!this.googleId && !this.password;
};

UserSchema.methods.createVerifyToken = function() {
  const raw          = crypto.randomBytes(32).toString('hex');
  this.verifyToken   = crypto.createHash('sha256').update(raw).digest('hex');
  this.verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return raw;
};

UserSchema.methods.createResetToken = function() {
  const raw         = crypto.randomBytes(32).toString('hex');
  this.resetToken   = crypto.createHash('sha256').update(raw).digest('hex');
  this.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
  return raw;
};

/* ── Brute-force account lockout ── */
const MAX_LOGIN_ATTEMPTS = 10;
const LOCK_DURATION_MS   = 30 * 60 * 1000; // 30 min

UserSchema.methods.isLocked = function() {
  return this.lockUntil && this.lockUntil > Date.now();
};

UserSchema.methods.incLoginAttempts = async function() {
  // Si le verrou a expiré, remettre à zéro
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({ $set: { loginAttempts: 1 }, $unset: { lockUntil: 1 } });
  }
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= MAX_LOGIN_ATTEMPTS && !this.isLocked()) {
    updates.$set = { lockUntil: new Date(Date.now() + LOCK_DURATION_MS) };
  }
  return this.updateOne(updates);
};

UserSchema.methods.resetLoginAttempts = async function() {
  if (this.loginAttempts === 0 && !this.lockUntil) return;
  return this.updateOne({ $set: { loginAttempts: 0 }, $unset: { lockUntil: 1 } });
};

/* ── Helpers plan ── */
UserSchema.methods.isPro  = function() { return this.plan === 'pro' || this.plan === 'max'; };
UserSchema.methods.isMax  = function() { return this.plan === 'max'; };
UserSchema.methods.isPaid = function() { return this.plan !== 'free'; };

/* ── toSafeJSON ── */
UserSchema.methods.toSafeJSON = function() {
  return {
    id:           this._id,
    email:        this.email,
    firstName:    this.firstName || null,
    lastName:     this.lastName  || null,
    verified:     this.verified,
    googleId:     !!this.googleId,  // boolean: a-t-il un compte Google lié ?
    googlePicture:this.googlePicture,
    plan:         this.plan,
    planPeriod:   this.planPeriod,
    planExpiresAt:this.planExpiresAt,
    aiCredits:    this.aiCredits,
    firstAiUsed:  this.firstAiUsed,
    aiUsedToday:        this.aiUsedToday,
    interviewUsedToday: this.interviewUsedToday,
    cvGenerated:        this.cvGenerated,
    createdAt:    this.createdAt,
    lastLogin:    this.lastLogin,
    emailNotifications: this.emailNotifications,
    lastCvActivity: this.lastCvActivity
  };
};

module.exports = mongoose.model('User', UserSchema);
