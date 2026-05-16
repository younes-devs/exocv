/* ── middleware/security.js ── */
'use strict';

const rateLimit   = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss         = require('xss');

/* ══════════════════════════════════════════════════════════════
   SANITISATION INPUTS — Protection injection NoSQL + XSS
══════════════════════════════════════════════════════════════ */

/**
 * Nettoie récursivement un objet :
 * - Supprime les clés MongoDB ($where, $gt, etc.)
 * - Échappe le HTML dans les strings (anti-XSS)
 */
function deepSanitize(obj) {
  // Ne pas toucher aux Buffers (body raw des webhooks — vérification signature HMAC)
  if (Buffer.isBuffer(obj) || ArrayBuffer.isView(obj)) return obj;
  if (typeof obj === 'string') {
    // Supprimer les caractères de contrôle dangereux
    return xss(obj.trim(), {
      whiteList:      {},   // aucune balise HTML autorisée
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script', 'style']
    });
  }
  if (Array.isArray(obj)) {
    return obj.map(deepSanitize);
  }
  if (obj && typeof obj === 'object') {
    const clean = {};
    for (const key of Object.keys(obj)) {
      // Refuser les clés qui commencent par $ ou contiennent . (injection NoSQL)
      if (key.startsWith('$') || key.includes('.')) continue;
      clean[key] = deepSanitize(obj[key]);
    }
    return clean;
  }
  return obj;
}

/**
 * Middleware Express — sanitise req.body, req.query, req.params
 * Exception : le champ "html" de /generate-pdf est du HTML CV légitime,
 * il ne doit pas être sanitisé (sinon toutes les balises sont supprimées).
 */
function sanitizeInputs(req, res, next) {
  if (req.body) {
    // Webhook routes — body est un Buffer raw pour vérification HMAC, ne pas toucher
    if (Buffer.isBuffer(req.body)) return next();
    if (req.path === '/generate-pdf' || req.path === '/generate-image') {
      // Préserver le HTML du CV — sanitiser uniquement les autres champs
      const { html, css, fontUrl, filename, format, ...rest } = req.body;
      req.body = {
        html,
        css,
        fontUrl,
        format,
        filename: filename ? String(filename).replace(/[^a-zA-Z0-9_\- ]/g, '') : filename,
        ...deepSanitize(rest)
      };
    } else {
      req.body = deepSanitize(req.body);
    }
  }
  if (req.query)  req.query  = deepSanitize(req.query);
  if (req.params) req.params = deepSanitize(req.params);
  next();
}

/* ══════════════════════════════════════════════════════════════
   VALIDATION HELPERS
══════════════════════════════════════════════════════════════ */

const EMAIL_REGEX    = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
const PASSWORD_REGEX = /^.{8,128}$/;  // 8 à 128 caractères
const TOKEN_REGEX    = /^[a-f0-9]{64}$/;  // hex 64 chars (sha256 output)

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function isValidPassword(password) {
  return typeof password === 'string' && PASSWORD_REGEX.test(password);
}

function isValidToken(token) {
  return typeof token === 'string' && TOKEN_REGEX.test(token);
}

/**
 * Middleware de validation pour /auth/register et /auth/login
 */
function validateAuthBody(req, res, next) {
  const { email, password } = req.body;

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Adresse email invalide.' });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Mot de passe invalide (8-128 caractères requis).' });
  }
  next();
}

/* ══════════════════════════════════════════════════════════════
   RATE LIMITERS SPÉCIALISÉS
══════════════════════════════════════════════════════════════ */

// Limiter très strict pour les tentatives de connexion (anti brute-force)
const authStrictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max:      10,               // 10 tentatives max par IP
  skipSuccessfulRequests: true, // ne compte pas les succès
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Trop de tentatives. Compte temporairement bloqué 15 minutes.' },
  handler: (req, res, next, options) => {
    console.warn(`  ⚠ Brute-force détecté : ${req.ip} sur ${req.path}`);
    res.status(429).json(options.message);
  }
});

// Limiter pour les routes sensibles (mot de passe oublié, etc.)
const sensitiveRouteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 heure
  max:      5,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Trop de demandes. Réessayez dans 1 heure.' }
});

// Limiter pour l'API IA
const aiStrictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max:      10,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Quota IA atteint (10/heure). Réessayez plus tard.' }
});

/* ══════════════════════════════════════════════════════════════
   DÉTECTION ACTIVITÉ SUSPECTE
══════════════════════════════════════════════════════════════ */

/**
 * Log les requêtes suspectes (trop longues, payloads énormes, etc.)
 */
function suspicionDetector(req, res, next) {
  const start = Date.now();

  // Payload trop grand (hors routes avec photos base64)
  const contentLength = parseInt(req.headers['content-length'] || '0');
  const LARGE_PAYLOAD_ROUTES = ['/generate-pdf', '/generate-image', '/cv/sync', '/ai/improve', '/ai/cover-letter', '/ai/score'];
  const isLargePayloadRoute  = LARGE_PAYLOAD_ROUTES.some(r => req.path.startsWith(r));
  if (!isLargePayloadRoute && contentLength > 100_000) {  // 100 Ko max ailleurs
    console.warn(`  ⚠ Payload suspect : ${contentLength} bytes sur ${req.path} depuis ${req.ip}`);
    return res.status(413).json({ error: 'Payload trop volumineux.' });
  }
  // Log quand même les gros syncs pour monitoring (sans bloquer)
  if (req.path.startsWith('/cv/sync') && contentLength > 2_000_000) {
    console.warn(`  ⚠ Sync volumineux : ${contentLength} bytes depuis ${req.ip}`);
  }

  // User-agent vide ou suspect (bots basiques)
  const ua = req.headers['user-agent'] || '';
  if (!ua || ua.length < 5) {
    console.warn(`  ⚠ User-agent absent/suspect : ${req.ip} → ${req.path}`);
    // Ne pas bloquer — juste logger (certains clients légitimes n'ont pas d'UA)
  }

  res.on('finish', () => {
    const duration = Date.now() - start;
    if (duration > 10_000) {  // >10s = anormal
      console.warn(`  ⚠ Requête lente : ${req.method} ${req.path} → ${duration}ms`);
    }
  });

  next();
}

/* ══════════════════════════════════════════════════════════════
   CSRF — Double Submit Cookie Pattern (simple, sans session)
   Pour les routes API avec JWT, le JWT remplace le CSRF token
   car les cookies tiers ne peuvent pas accéder au localStorage
══════════════════════════════════════════════════════════════ */

/**
 * Vérifie que la requête vient bien d'un contexte browser autorisé.
 * En production : Origin ou Referer doit correspondre à FRONTEND_URL.
 * Sur toutes les mutations : X-Requested-With requis (defense-in-depth CSRF).
 */
function checkOrigin(req, res, next) {
  // Webhooks externes — ont leur propre vérification de signature, skip checkOrigin
  if (req.path.startsWith('/stripe/webhook'))       return next();
  if (req.path.startsWith('/lemonsqueezy/webhook')) return next();
  if (req.path.startsWith('/paddle/webhook'))       return next();
  // Routes admin — protégées par adminAuth (ADMIN_SECRET), pas par CSRF
  if (req.path.startsWith('/notifications/admin'))       return next();
  if (req.path.startsWith('/admin/broadcast-customization')) return next();

  // GET / HEAD / OPTIONS sont sans effet de bord
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  // Vérification X-Requested-With sur toutes les mutations (anti-CSRF léger)
  // Exception : si un JWT Authorization est présent, c'est suffisant
  // (les tokens localStorage ne peuvent pas être volés par CSRF)
  const xrw     = req.headers['x-requested-with'] || '';
  const authHdr = req.headers.authorization || '';
  const hasJwt  = authHdr.startsWith('Bearer ') && authHdr.length > 15;
  if (!xrw && !hasJwt) {
    // Toléré en dev pour faciliter les tests curl/Postman
    if (process.env.NODE_ENV === 'production') {
      console.warn(`  ⚠ X-Requested-With absent et pas de JWT : ${req.ip} → ${req.path}`);
      return res.status(403).json({ error: 'Requête non autorisée.' });
    }
  }

  // En dev local — skip la vérif Origin
  if (process.env.NODE_ENV !== 'production') return next();

  const origin  = req.headers.origin  || '';
  const referer = req.headers.referer || '';

  // Liste des origines autorisées — doit rester alignée avec le CORS de server.js
  const allowedOrigins = [
    'http://localhost',
    'http://127.0.0.1',
    'https://exocv.com',
    'https://www.exocv.com',
    process.env.FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
  ].filter(Boolean);

  const isAllowed = (str) => allowedOrigins.some((a) => str.startsWith(a));

  if (!isAllowed(origin) && !isAllowed(referer)) {
    console.warn(`  ⚠ Origin non autorisé : "${origin || referer}" sur ${req.path} depuis ${req.ip}`);
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }

  next();
}

module.exports = {
  sanitizeInputs,
  validateAuthBody,
  authStrictLimiter,
  sensitiveRouteLimiter,
  aiStrictLimiter,
  suspicionDetector,
  checkOrigin,
  isValidEmail,
  isValidPassword,
  isValidToken,
  deepSanitize
};