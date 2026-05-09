/* ── routes/auth.routes.js ── */
'use strict';

const express   = require('express');
const crypto    = require('crypto');
const rateLimit = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');

const User                                   = require('../models/User');
const { signToken, verifyToken }             = require('../middleware/auth');
const {
  validateAuthBody,
  authStrictLimiter,
  sensitiveRouteLimiter,
  isValidEmail,
  isValidPassword,
  isValidToken
} = require('../middleware/security');
const { sendVerificationEmail,
        sendResetEmail }                     = require('../services/email');

const router = express.Router();

/* ── Rate limiters ─────────────────────────────────────────── */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message: { error: "Trop de tentatives d'inscription. Réessayez dans 1 heure." },
  standardHeaders: true, legacyHeaders: false
});
const loginLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 15,
  message: { error: 'Trop de tentatives de connexion. Réessayez dans 1 heure.' },
  standardHeaders: true, legacyHeaders: false
});
const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 3,
  message: { error: "Trop d'envois. Réessayez dans 1 heure." }
});
const forgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 3,
  message: { error: 'Trop de demandes. Réessayez dans 1 heure.' }
});
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  message: { error: 'Trop de tentatives. Réessayez dans 1 heure.' }
});
const changePwdLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 5,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' }
});
const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' }
});

/* ══════════════════════════════════════════════════════════
   POST /auth/register
   Body : { email, password }
══════════════════════════════════════════════════════════ */
router.post('/register', registerLimiter, authStrictLimiter, validateAuthBody, async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    if (!email || !password)      return res.status(400).json({ error: 'Email et mot de passe requis.' });
    if (!firstName || !firstName.trim()) return res.status(400).json({ error: 'Le prénom est requis.' });
    if (!lastName  || !lastName.trim())  return res.status(400).json({ error: 'Le nom est requis.' });
    if (password.length < 8)      return res.status(400).json({ error: 'Le mot de passe doit faire au moins 8 caractères.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Adresse email invalide.' });

    const existing = await User.findOne({ email: email.toLowerCase().trim() }).select('+verifyToken +verifyExpires');
    if (existing) {
      if (!existing.verified) {
        const raw       = existing.createVerifyToken();
        await existing.save({ validateBeforeSave: false });
        const verifyUrl = `${process.env.FRONTEND_URL}/login.html?mode=verify&token=${raw}`;
        sendVerificationEmail({ to: existing.email, verifyUrl }).catch(console.error);
        return res.status(200).json({ ok: true, message: 'Email de vérification renvoyé.' });
      }
      return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
    }

    const user      = new User({
      email:     email.toLowerCase().trim(),
      password,
      firstName: firstName.trim(),
      lastName:  lastName.trim()
    });
    const raw       = user.createVerifyToken();
    await user.save();

    const verifyUrl = `${process.env.FRONTEND_URL}/login.html?mode=verify&token=${raw}`;
    sendVerificationEmail({ to: user.email, verifyUrl }).catch(console.error);

    res.status(201).json({ ok: true, message: 'Compte créé. Vérifiez votre email pour activer votre compte.' });
  } catch (err) {
    console.error('Register error:', err);
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map(e => e.message).join(', ');
      return res.status(400).json({ error: msg });
    }
    res.status(500).json({ error: 'Erreur serveur. Réessayez.' });
  }
});

/* ══════════════════════════════════════════════════════════
   POST /auth/login
   Body : { email, password }
══════════════════════════════════════════════════════════ */
router.post('/login', loginLimiter, authStrictLimiter, validateAuthBody, async (req, res) => {
  try {
    const { email, password, stayLogged } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) return res.status(401).json({ error: 'Identifiants incorrects.' });

    // Vérifier le verrou compte
    if (user.isLocked()) {
      const remainMin = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(423).json({
        error: `Compte temporairement verrouillé. Réessayez dans ${remainMin} minute${remainMin > 1 ? 's' : ''}.`,
        locked: true
      });
    }

    const match = await user.comparePassword(password);
    if (!match) {
      await user.incLoginAttempts();
      const attemptsLeft = Math.max(0, 10 - (user.loginAttempts + 1));
      const msg = attemptsLeft > 0
        ? `Identifiants incorrects. ${attemptsLeft} tentative${attemptsLeft > 1 ? 's' : ''} restante${attemptsLeft > 1 ? 's' : ''}.`
        : 'Compte verrouillé 30 minutes après trop de tentatives.';
      return res.status(401).json({ error: msg });
    }

    // Succès — remettre les tentatives à zéro
    await user.resetLoginAttempts();

    // Vérifier si l'email est confirmé
    if (!user.verified) {
      return res.status(403).json({
        error: 'Veuillez vérifier votre adresse email avant de vous connecter. Vérifiez votre boîte mail (et vos spams).',
        notVerified: true
      });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Durée du token : 30 jours si "rester connecté", sinon 24h
    const persist = stayLogged === true || stayLogged === 'true';
    const expiresIn = persist ? '30d' : '24h';
    const token = signToken(user, expiresIn);

    res.setHeader('Cache-Control', 'no-store');
    res.json({ token, user: user.toSafeJSON(), expiresIn });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Erreur serveur. Réessayez.' });
  }
});

/* ══════════════════════════════════════════════════════════
   GET /auth/verify/:token
══════════════════════════════════════════════════════════ */
router.get('/verify/:token', verifyLimiter, async (req, res) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user   = await User.findOne({
      verifyToken:   hashed,
      verifyExpires: { $gt: Date.now() }
    }).select('+verifyToken +verifyExpires');

    if (!user) return res.status(400).json({ error: 'Lien invalide ou expiré. Demandez un nouvel envoi.' });

    user.verified      = true;
    user.verifyToken   = undefined;
    user.verifyExpires = undefined;
    user.lastLogin     = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user);
    res.json({ ok: true, token, user: user.toSafeJSON() });
  } catch (err) {
    console.error('Verify error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   POST /auth/resend
   Body : { email }
══════════════════════════════════════════════════════════ */
router.post('/resend', resendLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email requis.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+verifyToken +verifyExpires');
    if (user && !user.verified) {
      const raw       = user.createVerifyToken();
      await user.save({ validateBeforeSave: false });
      const verifyUrl = `${process.env.FRONTEND_URL}/login.html?mode=verify&token=${raw}`;
      sendVerificationEmail({ to: user.email, verifyUrl }).catch(console.error);
    }
    res.json({ ok: true }); // toujours OK (anti-énumération)
  } catch (err) {
    console.error('Resend error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   POST /auth/forgot
   Body : { email }
══════════════════════════════════════════════════════════ */
router.post('/forgot', forgotLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Email invalide.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+resetToken +resetExpires');
    if (user && user.verified) {
      const raw      = user.createResetToken();
      await user.save({ validateBeforeSave: false });
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password.html?mode=reset&token=${raw}`;
      sendResetEmail({ to: user.email, resetUrl }).catch(console.error);
    }
    res.json({ ok: true, message: "Si ce compte existe, un email de réinitialisation a été envoyé." });
  } catch (err) {
    console.error('Forgot error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   POST /auth/reset
   Body : { token, password }
══════════════════════════════════════════════════════════ */
router.post('/reset', resetLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)       return res.status(400).json({ error: 'Token et mot de passe requis.' });
    if (!isValidPassword(password)) return res.status(400).json({ error: 'Mot de passe invalide (8-128 caractères).' });

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user   = await User.findOne({
      resetToken:   hashed,
      resetExpires: { $gt: Date.now() }
    }).select('+resetToken +resetExpires');

    if (!user) return res.status(400).json({ error: 'Lien invalide ou expiré.' });

    user.password     = password;
    user.resetToken   = undefined;
    user.resetExpires = undefined;
    await user.save();

    const jwtToken = signToken(user);
    res.json({ ok: true, token: jwtToken, user: user.toSafeJSON() });
  } catch (err) {
    console.error('Reset error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   GET /auth/me  (protégée)
══════════════════════════════════════════════════════════ */
router.get('/me', verifyToken, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

/* ══════════════════════════════════════════════════════════
   POST /auth/refresh  (protégée)
══════════════════════════════════════════════════════════ */
router.post('/refresh', verifyToken, (req, res) => {
  const token = signToken(req.user);
  res.json({ token, user: req.user.toSafeJSON() });
});

/* ══════════════════════════════════════════════════════════
   POST /auth/change-password  (protégée)
   Body : { currentPassword, newPassword }
══════════════════════════════════════════════════════════ */
router.post('/change-password', changePwdLimiter, verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Les deux mots de passe sont requis.' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ error: 'Nouveau mot de passe invalide (8-128 caractères).' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit être différent de l\'ancien.' });
    }

    // Récupérer le user avec le password
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable.' });

    const match = await user.comparePassword(currentPassword);
    if (!match) return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });

    user.password = newPassword;  // hash automatique via pre-save hook
    await user.save();

    console.log(`  ✓ Mot de passe changé : ${user.email}`);
    res.json({ ok: true });
  } catch (err) {
    console.error('Change-password error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   DELETE /auth/delete-account  (protégée)
══════════════════════════════════════════════════════════ */
router.delete('/delete-account', verifyToken, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: 'Mot de passe requis pour supprimer le compte.' });
    }

    // Récupérer le user avec le mot de passe pour confirmation
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable.' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ error: 'Mot de passe incorrect.' });

    await User.findByIdAndDelete(user._id);
    console.log(`  ✓ Compte supprimé : ${user.email}`);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete-account error:', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   GOOGLE OAUTH
   GET  /auth/google           → redirige vers Google
   GET  /auth/google/callback  → reçoit le code, crée JWT
══════════════════════════════════════════════════════════ */
const googleOAuthLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 20,
  message: { error: 'Trop de tentatives Google. Réessayez dans 1 heure.' }
});

function getGoogleClient() {
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL
    || `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/google/callback`;
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    callbackUrl
  );
}

// ── Étape 1 : Redirection vers Google ──────────────────────
router.get('/google', googleOAuthLimiter, (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({ error: 'Google OAuth non configuré.' });
  }
  const client = getGoogleClient();

  // Stocker l'URL de retour dans un state pour la sécurité CSRF
  const state  = crypto.randomBytes(16).toString('hex');
  const returnTo = req.query.return || 'ai-cv-builder.html';

  // Stocker le state et returnTo dans un cookie temporaire (httpOnly, sameSite=lax)
  res.cookie('oauth_state',    state,    { httpOnly: true, sameSite: 'lax', maxAge: 10 * 60 * 1000 });
  res.cookie('oauth_return',   returnTo, { httpOnly: true, sameSite: 'lax', maxAge: 10 * 60 * 1000 });

  const url = client.generateAuthUrl({
    access_type: 'offline',
    scope:       ['openid', 'email', 'profile'],
    state,
    prompt:      'select_account'
  });

  res.redirect(url);
});

// ── Étape 2 : Callback de Google ───────────────────────────
router.get('/google/callback', googleOAuthLimiter, async (req, res) => {
  const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:3000';

  try {
    const { code, state, error } = req.query;

    // Erreur retournée par Google (ex: user a refusé)
    if (error) {
      return res.redirect(`${FRONTEND}/login.html?error=google_denied`);
    }

    if (!code) return res.redirect(`${FRONTEND}/login.html?error=google_no_code`);

    // Vérification CSRF state
    const savedState = req.cookies && req.cookies.oauth_state;
    if (!savedState || savedState !== state) {
      return res.redirect(`${FRONTEND}/login.html?error=google_state`);
    }
    const returnTo = (req.cookies && req.cookies.oauth_return) || 'ai-cv-builder.html';

    // Effacer les cookies temporaires
    res.clearCookie('oauth_state');
    res.clearCookie('oauth_return');

    // Échange du code contre des tokens
    const client = getGoogleClient();
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    // Décoder l'id_token pour obtenir les infos utilisateur
    const ticket  = await client.verifyIdToken({
      idToken:  tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, given_name, family_name, picture, email_verified } = payload;

    if (!email) return res.redirect(`${FRONTEND}/login.html?error=google_no_email`);

    // Dériver prénom / nom depuis le payload Google
    const gFirstName = given_name || (name ? name.split(' ')[0] : null) || null;
    const gLastName  = family_name || (name && name.includes(' ') ? name.split(' ').slice(1).join(' ') : null) || null;

    // ── Trouver ou créer l'utilisateur ────────────────────
    let user = await User.findOne({ $or: [{ googleId }, { email: email.toLowerCase() }] });

    if (!user) {
      // Nouveau compte via Google
      user = new User({
        email:         email.toLowerCase(),
        googleId,
        googlePicture: picture || null,
        firstName:     gFirstName,
        lastName:      gLastName,
        verified:      !!email_verified,
        lastLogin:     new Date()
      });
      await user.save();
      console.log(`  ✓ Nouveau compte Google : ${email}`);

    } else {
      // Compte existant : lier Google si pas encore fait
      let changed = false;
      if (!user.googleId)      { user.googleId = googleId; changed = true; }
      if (!user.googlePicture && picture) { user.googlePicture = picture; changed = true; }
      if (!user.verified && email_verified) { user.verified = true; changed = true; }
      // Remplir prénom/nom si manquants (rétrocompatibilité)
      if (!user.firstName && gFirstName) { user.firstName = gFirstName; changed = true; }
      if (!user.lastName  && gLastName)  { user.lastName  = gLastName;  changed = true; }
      user.lastLogin = new Date();
      if (changed) await user.save({ validateBeforeSave: false });
      else         await user.updateOne({ lastLogin: new Date() });
      console.log(`  ✓ Connexion Google : ${email}`);
    }

    // Générer le JWT (30 jours — confort pour OAuth)
    const token = signToken(user, '30d');

    // Rediriger vers le frontend avec le token dans le fragment URL
    // Le fragment (#) n'est jamais envoyé au serveur → sécurité ✓
    const dest = encodeURIComponent(returnTo);
    res.redirect(`${FRONTEND}/login.html?google_ok=1&return=${dest}#google_token=${token}`);

  } catch (err) {
    console.error('  ✗ Google OAuth callback error:', err.message);
    res.redirect(`${FRONTEND}/login.html?error=google_failed`);
  }
});

module.exports = router;