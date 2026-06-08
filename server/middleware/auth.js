/* ── middleware/auth.js ── */
'use strict';

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/* ══════════════════════════════════════════════
   signToken — génère un JWT signé
   payload : { id, email, verified, plan }
══════════════════════════════════════════════ */
function signToken(user, expiresIn) {
  return jwt.sign(
    {
      id:       user._id,
      email:    user.email,
      verified: user.verified,
      plan:     user.plan
    },
    process.env.JWT_SECRET,
    { expiresIn: expiresIn || process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/* ══════════════════════════════════════════════
   verifyToken — middleware Express
   → Lit le header Authorization: Bearer <token>
   → Vérifie la signature + expiry
   → Attache req.user (document Mongoose)
   → next(err) si invalide
══════════════════════════════════════════════ */
async function verifyToken(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token manquant.' });
    }

    const token   = header.slice(7).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.authPlan = decoded.plan || null;

    // Vérifier que le user existe toujours en base
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Utilisateur introuvable.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expirée. Reconnectez-vous.' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token invalide.' });
    }
    next(err);
  }
}

/* ══════════════════════════════════════════════
   requireVerified — à chaîner après verifyToken
   → Bloque si l'email n'est pas encore vérifié
══════════════════════════════════════════════ */
function requireVerified(req, res, next) {
  if (!req.user.verified) {
    return res.status(403).json({
      error: 'Veuillez vérifier votre adresse email avant de continuer.'
    });
  }
  next();
}

module.exports = { signToken, verifyToken, requireVerified };
