/**
 * ExoCV — Serveur principal v2.0
 * ─────────────────────────────────────────────────────────────
 * PDF     : POST /generate-pdf  (Puppeteer)
 * Auth    : /auth/*             (JWT + MongoDB + Email)
 * Health  : GET  /health
 */

require('dotenv').config({ path: require('path').join(__dirname, '.env') });

// Force Google DNS pour résoudre les SRV MongoDB Atlas (DNS local ne supporte pas SRV)
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit  = require('express-rate-limit');
const mongoose   = require('mongoose');
const puppeteer  = require('puppeteer');
const path       = require('path');

const authRoutes             = require('./routes/auth.routes');
const aiRoutes               = require('./routes/ai.routes');
const paddleRoutes           = require('./routes/paddle.routes');
const lsRoutes               = require('./routes/lemonsqueezy.routes');
const supportRoutes          = require('./routes/support.routes');
const cvRoutes               = require('./routes/cv.routes');
const applicationsRoutes     = require('./routes/applications.routes');
const feedbackRoutes         = require('./routes/feedback.routes');
const { router: notifRouter, runCvReminderJob, runWeeklyTipJob } = require('./routes/notifications.routes');
const {
  sanitizeInputs,
  suspicionDetector,
  checkOrigin
} = require('./middleware/security');
const { verifyToken }        = require('./middleware/auth');
const { checkPdfCooldown, checkExportCooldown } = require('./middleware/planGate');

const app  = express();
app.set('trust proxy', 1);   // Railway / Vercel reverse proxy — requis pour express-rate-limit
const PORT = process.env.PORT || 3000;

/* ══════════════════════════════════════════════════════════════
   CONNEXION MONGODB
══════════════════════════════════════════════════════════════ */
// Vérifications variables d'environnement
if (!process.env.JWT_SECRET)          console.warn('  ⚠ JWT_SECRET non défini dans .env');
if (!process.env.Groq_API_KEY)      console.warn('  ⚠ Groq_API_KEY non défini — IA désactivée');
if (!process.env.LS_API_KEY)          console.warn('  ⚠ LS_API_KEY non défini — Lemon Squeezy désactivé');
if (!process.env.LS_STORE_ID)         console.warn('  ⚠ LS_STORE_ID non défini — Lemon Squeezy désactivé');
if (!process.env.LS_WEBHOOK_SECRET)   console.warn('  ⚠ LS_WEBHOOK_SECRET non défini — webhooks LS non vérifiés');
if (!process.env.SUPPORT_EMAIL)       console.warn('  ⚠ SUPPORT_EMAIL non défini — utilise FROM_EMAIL');

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('  ✓ MongoDB connecté'))
  .catch(err => {
    console.error('  ✗ MongoDB connexion échouée :', err.message);
    console.error('  → Vérifiez MONGODB_URI dans votre fichier .env');
  });

/* ══════════════════════════════════════════════════════════════
   MIDDLEWARE GLOBAUX
══════════════════════════════════════════════════════════════ */

// Sécurité HTTP headers
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'", "'unsafe-inline'", "cdnjs.cloudflare.com", "fonts.googleapis.com"],
      styleSrc:    ["'self'", "'unsafe-inline'", "fonts.googleapis.com"],
      fontSrc:     ["'self'", "fonts.gstatic.com"],
      imgSrc:      ["'self'", "data:", "blob:"],
      connectSrc:  ["'self'", ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : [])],
      frameSrc:    ["'none'"],
      objectSrc:   ["'none'"],
      baseUri:     ["'self'"],
      formAction:  ["'self'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  hsts: {
    maxAge:            63072000,   // 2 ans
    includeSubDomains: true,
    preload:           true
  },
  referrerPolicy:             { policy: 'strict-origin-when-cross-origin' },
  permittedCrossDomainPolicies: false,
  crossOriginOpenerPolicy:    { policy: 'same-origin' },
  crossOriginResourcePolicy:  { policy: 'same-origin' }
}));

// Permissions-Policy — désactive les APIs sensibles non utilisées
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), fullscreen=(self)');
  next();
});

// CORS
const allowedOrigins = [
  'http://localhost',
  'http://127.0.0.1',
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  'https://exocv.com',
  'https://www.exocv.com',
  process.env.FRONTEND_URL,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
  credentials: true
}));

// Détection activité suspecte
app.use(suspicionDetector);

// Vérification origine (anti-CSRF en production)
app.use(checkOrigin);

// Cookie parser — pour l'état CSRF de Google OAuth
app.use(cookieParser());

// Webhooks — raw body AVANT express.json (ordre critique pour vérif signature)
app.use('/paddle/webhook',       express.raw({ type: 'application/json' }));
app.use('/lemonsqueezy/webhook', express.raw({ type: 'application/json' }));

// Body parser — 10mb pour les photos base64
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Sanitisation globale inputs (anti-XSS + anti-injection NoSQL)
app.use(sanitizeInputs);

// Rate limiter global (protection DDoS basique)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max: 300,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Trop de requêtes. Réessayez dans 15 minutes.' }
});
app.use(globalLimiter);

// Fichiers statiques frontend
app.use(express.static(path.join(__dirname, '..')));  // sert les fichiers HTML/CSS/JS de CV/

/* ══════════════════════════════════════════════════════════════
   ROUTES AUTH
══════════════════════════════════════════════════════════════ */
app.use('/auth',          authRoutes);
app.use('/ai',            aiRoutes);
app.use('/paddle',        paddleRoutes);
app.use('/lemonsqueezy',  lsRoutes);
app.use('/support',       supportRoutes);
app.use('/cv',           cvRoutes);
app.use('/applications', applicationsRoutes);
app.use('/feedback',     feedbackRoutes);
app.use('/notifications', notifRouter);

/* ══════════════════════════════════════════════════════════════
   ROUTE : POST /generate-pdf
   Body : { html, css, filename }
   → Puppeteer → PDF A4 pixel-perfect
══════════════════════════════════════════════════════════════ */
const pdfLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 20,
  message: { error: 'Quota PDF atteint (20/heure). Réessayez plus tard.' }
});

const coverLetterExportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 30,
  message: { error: 'Quota export lettre atteint (30/heure). Réessayez plus tard.' }
});

const COVER_LETTER_EXPORT_COOLDOWN_MS = 4 * 60 * 1000;

app.post('/cover-letter/export', coverLetterExportLimiter, verifyToken, async (req, res) => {
  const user = req.user;
  if (!user) return res.status(401).json({ error: 'Non authentifié.' });

  const format = String(req.body && req.body.format || '').toLowerCase();
  const safeFormat = format === 'word' || format === 'doc' ? 'word'
                  : format === 'pdf' ? 'pdf'
                  : null;
  if (!safeFormat) {
    return res.status(400).json({ error: 'Format export lettre invalide.' });
  }

  const now = Date.now();
  const last = user.lastCoverLetterExportAt ? new Date(user.lastCoverLetterExportAt).getTime() : 0;
  const diff = now - last;
  if (diff < COVER_LETTER_EXPORT_COOLDOWN_MS) {
    const remainSec = Math.ceil((COVER_LETTER_EXPORT_COOLDOWN_MS - diff) / 1000);
    return res.status(429).json({
      error: `Attendez encore ${remainSec} seconde${remainSec > 1 ? 's' : ''} avant le prochain téléchargement de lettre.`,
      cooldown: true,
      remainSec
    });
  }

  user.lastCoverLetterExportAt = new Date();
  await user.save({ validateBeforeSave: false }).catch(() => {});

  console.log(`  ✓ Lettre téléchargée : ${safeFormat.toUpperCase()} — ${user.email || user._id}`);
  res.json({ ok: true, format: safeFormat });
});

/* Stockage temporaire des PDF générés (token → buffer) */
const pdfStore = new Map();
// Nettoyage toutes les 5 min des tokens expirés
setInterval(() => {
  const now = Date.now();
  for (const [token, entry] of pdfStore.entries()) {
    if (entry.expiresAt < now) pdfStore.delete(token);
  }
}, 5 * 60 * 1000);

/* ── Browser Puppeteer persistant ─────────────────────────────
   Lancer Chrome une seule fois au lieu d'une fois par PDF.
   Gain : ~10s sur la 2ème demande et suivantes.
─────────────────────────────────────────────────────────────── */
let _browser = null;
async function getOrLaunchBrowser() {
  if (_browser) {
    try { await _browser.pages(); return _browser; } catch(e) { _browser = null; }
  }
  _browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--font-rendering-hinting=medium']
  });
  _browser.on('disconnected', () => { _browser = null; });
  return _browser;
}

function shouldWatermarkCvExport(req) {
  const dbPlan = String(req && req.user && req.user.plan ? req.user.plan : 'free').trim().toLowerCase();
  const tokenPlan = String(req && req.authPlan ? req.authPlan : '').trim().toLowerCase();
  return !['pro', 'max'].includes(dbPlan) && !['pro', 'max'].includes(tokenPlan);
}

async function applyCvExportWatermark(page, enabled) {
  await page.evaluate((shouldAddWatermark) => {
    const paper = document.querySelector('.cv-paper');
    if (!paper) return;

    paper.querySelectorAll('.exocv-export-watermark').forEach(node => node.remove());
    if (!shouldAddWatermark) return;

    const useWhiteWatermark =
      paper.classList.contains('cv-noir-layout') ||
      paper.classList.contains('cv-split-layout');

    const currentPosition = window.getComputedStyle(paper).position;
    if (currentPosition === 'static') {
      paper.style.setProperty('position', 'relative', 'important');
    }

    const watermark = document.createElement('div');
    watermark.className = 'exocv-export-watermark';
    watermark.textContent = 'exocv';

    Object.assign(watermark.style, {
      position: 'absolute',
      right: '18px',
      bottom: '14px',
      zIndex: '9999',
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSize: '10px',
      fontWeight: '700',
      letterSpacing: '0.08em',
      lineHeight: '1',
      textTransform: 'lowercase',
      color: useWhiteWatermark ? '#ffffff' : '#000000',
      pointerEvents: 'none',
      userSelect: 'none'
    });

    paper.appendChild(watermark);
  }, !!enabled);
}

app.post('/generate-pdf', pdfLimiter, verifyToken, checkPdfCooldown, async (req, res) => {
  const { html, css, filename, fontUrl } = req.body;
  if (!html) return res.status(400).json({ error: 'Champ html manquant.' });

  // Polices de base toujours disponibles (template styles les référencent)
  const baseFontsUrl = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Epilogue:wght@300;400;500;600;700;800&family=EB+Garamond:wght@400;500;600;700&family=Lato:wght@300;400;700&family=Merriweather:wght@300;400;700&display=swap';
  const extraFontLink = (fontUrl && /^https:\/\/fonts\.googleapis\.com\//.test(fontUrl))
    ? `<link href="${fontUrl}" rel="stylesheet"/>` : '';

  const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=794, initial-scale=1.0"/>
  <link href="${baseFontsUrl}" rel="stylesheet"/>
  ${extraFontLink}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page { size: 210mm 297mm; margin: 0; }
    html, body {
      width: 794px;
      margin: 0;
      padding: 0;
      background: #ffffff;
      overflow: visible;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    /* PDF context — base neutre, avant le CSS du template */
    .cv-paper { min-height: 0 !important; width: 794px !important; }
    /* Layouts flex : s'assurer qu'ils occupent bien les 794px */
    .cv-split-layout,
    .cv-modern-layout,
    .cv-elegant-body,
    .cv-timeline-layout,
    .cv-bold-layout,
    .cv-compact-layout,
    .cv-classic,
    .cv-grid-layout,
    .cv-executive { width: 100%; }
    .cv-split-main,
    .cv-elegant-main,
    .cv-modern-main { min-width: 0; }
    ${css || ''}
    /* ── Overrides PDF garantis — placés APRÈS main.css pour toujours gagner ── */
    /* Fond blanc — NE PAS forcer sur .cv-paper (casserait les templates sombres Noir/Terra) */
    html, body { background: #ffffff !important; }
    /* Colonnes bicolore/modern : largeurs explicites pour Puppeteer */
    .cv-split-sidebar            { flex: 0 0 238px !important; width: 238px !important; max-width: 238px !important; min-width: 238px !important; }
    .cv-split-main               { flex: 0 0 556px !important; width: 556px !important; max-width: 556px !important; min-width: 0 !important; }
    .cv-modern-layout .cv-sidebar{ flex: 0 0 255px !important; width: 255px !important; max-width: 255px !important; min-width: 255px !important; }
    .cv-modern-layout .cv-main   { flex: 0 0 539px !important; width: 539px !important; max-width: 539px !important; min-width: 0 !important; }
    /* Grid columns */
    .cv-grid-layout .cv-grid-body { display: flex !important; }
    .cv-grid-layout .cv-grid-left { flex: 0 0 230px !important; width: 230px !important; max-width: 230px !important; min-width: 230px !important; background: #f4f4f6 !important; }
    .cv-grid-layout .cv-grid-right { flex: 1 !important; min-width: 0 !important; }
    /* Elegant : flex:1 sur le body force une hauteur artificielle = hauteur page Puppeteer.
       On neutralise le flex vertical pour que le body prenne sa hauteur naturelle. */
    .cv-paper.cv-elegant { height: auto !important; }
    .cv-elegant-body     { flex: none !important; }
    /* Fonds explicites par template */
    .cv-paper.cv-noir-layout  { background: #13151f !important; color: #e8e8e8 !important; }
    .cv-paper.cv-noir-layout .cv-header { background: #1e2136 !important; }
    .cv-paper.cv-terra-layout { background: #faf6f0 !important; }
    /* Templates clairs : fond blanc explicite */
    .cv-paper:not(.cv-noir-layout):not(.cv-terra-layout) { background: #ffffff !important; color: #111 !important; }
    /* text-align justify → left dans le PDF (pre-line + justify = vide à droite sur dernières lignes) */
    .cv-paper .cv-entry-desc,
    .cv-paper .cv-summary        { text-align: left !important; }
    /* Structure title/date : le titre prend toute la largeur, la date passe dessous si besoin */
    .cv-paper .cv-entry-head     { flex-wrap: wrap !important; align-items: baseline !important; gap: 2px 8px !important; }
    .cv-paper .cv-entry-title    { flex: 1 1 55% !important; min-width: 0 !important; overflow-wrap: break-word !important; }
    .cv-paper .cv-entry-date,
    .cv-paper .cv-proj-link      { flex: 0 0 auto !important; white-space: nowrap !important; max-width: 42% !important; overflow: hidden !important; text-overflow: ellipsis !important; }
  </style>
</head>
<body>${html}</body>
</html>`;

  let page;
  try {
    const browser = await getOrLaunchBrowser();
    page = await browser.newPage();
    // Viewport exactement = largeur cv-paper pour que flex:1 distribute correctement
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
    await page.setContent(fullHtml, { waitUntil: 'networkidle2', timeout: 30000 });
    await Promise.race([
      page.evaluateHandle('document.fonts.ready'),
      new Promise(resolve => setTimeout(resolve, 5000))
    ]);

    // Force backgrounds for dark/colored templates via JS (bypasses all CSS cascade issues)
    await page.evaluate(() => {
      const noir  = document.querySelector('.cv-noir-layout');
      const terra = document.querySelector('.cv-terra-layout');
      if (noir) {
        noir.style.setProperty('background',       '#13151f', 'important');
        noir.style.setProperty('background-color', '#13151f', 'important');
        noir.style.setProperty('color',            '#e8e8e8', 'important');
        document.body.style.setProperty('background',       '#13151f', 'important');
        document.body.style.setProperty('background-color', '#13151f', 'important');
        const header = noir.querySelector('.cv-header');
        if (header) {
          header.style.setProperty('background',       '#1e2136', 'important');
          header.style.setProperty('background-color', '#1e2136', 'important');
        }
      }
      if (terra) {
        terra.style.setProperty('background',       '#faf6f0', 'important');
        terra.style.setProperty('background-color', '#faf6f0', 'important');
        document.body.style.setProperty('background',       '#faf6f0', 'important');
        document.body.style.setProperty('background-color', '#faf6f0', 'important');
      }
    });

    await applyCvExportWatermark(page, shouldWatermarkCvExport(req));

    const pdfBuffer = await page.pdf({
      format: 'A4', printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      preferCSSPageSize: true, displayHeaderFooter: false,
      // pas de pageRanges : si le contenu dépasse 1 page, le PDF inclut les pages suivantes
    });
    await page.close();

    const safeName = (filename || 'mon_cv').replace(/[^a-zA-Z0-9_\-]/g, '_');
    // Mettre à jour lastPdfAt (cooldown partagé tous les plans)
    if (req.user) {
      req.user.lastPdfAt = new Date();
      await req.user.save({ validateBeforeSave: false }).catch(() => {});
    }

    // Stocker le PDF et retourner un token (pour iOS Safari native download popup)
    const { randomBytes } = require('crypto');
    const token = randomBytes(32).toString('hex');
    pdfStore.set(token, {
      buffer:    pdfBuffer,
      filename:  safeName,
      expiresAt: Date.now() + 10 * 60 * 1000 // 10 min
    });
    console.log(`  ✓ PDF : ${safeName}_CV.pdf (${Math.round(pdfBuffer.length / 1024)} Ko) — token émis`);
    res.json({ ok: true, token, filename: safeName });

  } catch (err) {
    if (page) await page.close().catch(() => {});
    console.error('  ✗ PDF :', err.message);
    res.status(500).json({ error: 'Échec génération PDF. Réessayez.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   ROUTE : POST /generate-image
   Body : { html, css, filename, fontUrl, format }
   → Puppeteer screenshot → JPG ou PNG haute résolution
══════════════════════════════════════════════════════════════ */
const imgLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 30,
  message: { error: 'Quota image atteint (30/heure). Réessayez plus tard.' }
});

const imageStore = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [token, entry] of imageStore.entries()) {
    if (entry.expiresAt < now) imageStore.delete(token);
  }
}, 5 * 60 * 1000);

app.post('/generate-image', imgLimiter, verifyToken, checkExportCooldown, async (req, res) => {
  const { html, css, filename, fontUrl, format } = req.body;
  if (!html) return res.status(400).json({ error: 'Champ html manquant.' });

  const imgFormat  = format === 'png' ? 'png' : 'jpeg';
  const mimeType   = imgFormat === 'png' ? 'image/png' : 'image/jpeg';
  const fileExt    = imgFormat === 'png' ? '.png' : '.jpg';

  const baseFontsUrl = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Epilogue:wght@300;400;500;600;700;800&family=EB+Garamond:wght@400;500;600;700&family=Lato:wght@300;400;700&family=Merriweather:wght@300;400;700&display=swap';
  const extraFontLink = (fontUrl && /^https:\/\/fonts\.googleapis\.com\//.test(fontUrl))
    ? `<link href="${fontUrl}" rel="stylesheet"/>` : '';

  const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=794, initial-scale=1.0"/>
  <link href="${baseFontsUrl}" rel="stylesheet"/>
  ${extraFontLink}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 794px; margin: 0; padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cv-paper { width: 794px !important; }
    .cv-split-layout, .cv-modern-layout, .cv-elegant-body,
    .cv-timeline-layout, .cv-bold-layout, .cv-compact-layout,
    .cv-classic, .cv-grid-layout, .cv-executive { width: 100%; }
    .cv-split-main, .cv-elegant-main, .cv-modern-main { min-width: 0; }
    ${css || ''}
    html, body { background: #ffffff !important; }
    .cv-split-sidebar             { flex: 0 0 238px !important; width: 238px !important; }
    .cv-split-main                { flex: 0 0 556px !important; width: 556px !important; }
    .cv-modern-layout .cv-sidebar { flex: 0 0 255px !important; width: 255px !important; }
    .cv-modern-layout .cv-main    { flex: 0 0 539px !important; width: 539px !important; }
    .cv-grid-layout .cv-grid-body { display: flex !important; }
    .cv-grid-layout .cv-grid-left { flex: 0 0 230px !important; width: 230px !important; background: #f4f4f6 !important; }
    .cv-grid-layout .cv-grid-right { flex: 1 !important; min-width: 0 !important; }
    .cv-paper.cv-noir-layout  { background: #13151f !important; color: #e8e8e8 !important; }
    .cv-paper.cv-noir-layout .cv-header { background: #1e2136 !important; }
    .cv-paper.cv-terra-layout { background: #faf6f0 !important; }
    .cv-paper:not(.cv-noir-layout):not(.cv-terra-layout) { background: #ffffff !important; color: #111 !important; }
    .cv-paper .cv-entry-head { flex-wrap: wrap !important; align-items: baseline !important; gap: 2px 8px !important; }
    .cv-paper .cv-entry-title { flex: 1 1 55% !important; min-width: 0 !important; overflow-wrap: break-word !important; }
    .cv-paper .cv-entry-date, .cv-paper .cv-proj-link { flex: 0 0 auto !important; white-space: nowrap !important; }
  </style>
</head>
<body>${html}</body>
</html>`;

  let page;
  try {
    const browser = await getOrLaunchBrowser();
    page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
    await page.setContent(fullHtml, { waitUntil: 'networkidle2', timeout: 30000 });
    await Promise.race([
      page.evaluateHandle('document.fonts.ready'),
      new Promise(resolve => setTimeout(resolve, 5000))
    ]);

    // Force backgrounds (même logique que le PDF)
    await page.evaluate(() => {
      const noir  = document.querySelector('.cv-noir-layout');
      const terra = document.querySelector('.cv-terra-layout');
      if (noir) {
        noir.style.setProperty('background', '#13151f', 'important');
        noir.style.setProperty('color', '#e8e8e8', 'important');
        document.body.style.setProperty('background', '#13151f', 'important');
        const header = noir.querySelector('.cv-header');
        if (header) header.style.setProperty('background', '#1e2136', 'important');
      }
      if (terra) {
        terra.style.setProperty('background', '#faf6f0', 'important');
        document.body.style.setProperty('background', '#faf6f0', 'important');
      }
    });

    await applyCvExportWatermark(page, shouldWatermarkCvExport(req));

    const imgBuffer = await page.screenshot({
      type:            imgFormat,
      fullPage:        true,
      omitBackground:  false,
      ...(imgFormat === 'jpeg' ? { quality: 95 } : {})
    });
    await page.close();

    const safeName = (filename || 'mon_cv').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const { randomBytes } = require('crypto');
    const token = randomBytes(32).toString('hex');
    imageStore.set(token, {
      buffer:    imgBuffer,
      filename:  safeName,
      mimeType,
      fileExt,
      expiresAt: Date.now() + 10 * 60 * 1000
    });
    // Mettre à jour lastPdfAt (cooldown partagé tous les plans)
    if (req.user) {
      req.user.lastPdfAt = new Date();
      await req.user.save({ validateBeforeSave: false }).catch(() => {});
    }
    console.log(`  ✓ Image ${imgFormat.toUpperCase()} : ${safeName}_CV${fileExt} (${Math.round(imgBuffer.length / 1024)} Ko)`);
    res.json({ ok: true, token, filename: safeName });

  } catch (err) {
    if (page) await page.close().catch(() => {});
    console.error('  ✗ Image :', err.message);
    res.status(500).json({ error: 'Échec génération image. Réessayez.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   ROUTE : GET /download-image/:token
══════════════════════════════════════════════════════════════ */
app.get('/download-image/:token', (req, res) => {
  const entry = imageStore.get(req.params.token);
  if (!entry || entry.expiresAt < Date.now()) {
    imageStore.delete(req.params.token);
    return res.status(404).json({ error: 'Lien expiré. Régénérez l\'image.' });
  }
  imageStore.delete(req.params.token);
  res.setHeader('Content-Type', entry.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${entry.filename}_CV${entry.fileExt}"`);
  res.setHeader('Content-Length', entry.buffer.length);
  res.setHeader('Cache-Control', 'no-store');
  res.end(entry.buffer);
  console.log(`  ✓ Image téléchargée : ${entry.filename}_CV${entry.fileExt}`);
});

/* ══════════════════════════════════════════════════════════════
   ROUTE : GET /download-pdf/:token
   → Sert le PDF stocké en mémoire (token one-time, 10 min)
   → Déclenche le popup natif "Télécharger ?" sur iOS Safari
══════════════════════════════════════════════════════════════ */
app.get('/download-pdf/:token', (req, res) => {
  const entry = pdfStore.get(req.params.token);
  if (!entry) {
    return res.status(404).json({ error: 'Lien expiré ou invalide. Régénérez le PDF.' });
  }
  if (entry.expiresAt < Date.now()) {
    pdfStore.delete(req.params.token);
    return res.status(410).json({ error: 'Lien expiré. Régénérez le PDF.' });
  }
  // One-time use
  pdfStore.delete(req.params.token);

  // application/octet-stream : Safari ne peut pas l'afficher inline
  // → il affiche le popup natif "Voulez-vous télécharger ?" au lieu du viewer PDF
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${entry.filename}_CV.pdf"`);
  res.setHeader('Content-Length', entry.buffer.length);
  res.setHeader('Cache-Control', 'no-store');
  res.end(entry.buffer);
  console.log(`  ✓ PDF téléchargé : ${entry.filename}_CV.pdf`);
});

/* ══════════════════════════════════════════════════════════════
   HEALTH CHECK — version minimale en production
══════════════════════════════════════════════════════════════ */
app.get('/health', async (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    // En prod : juste le statut, aucune info système
    const ok = mongoose.connection.readyState === 1;
    return res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded' });
  }
  const dbState  = mongoose.connection.readyState;
  const dbStatus = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    status:    'ok',
    mongodb:   dbStatus[dbState] || 'unknown',
    timestamp: new Date().toISOString()
  });
});


/* ══════════════════════════════════════════════════════════════
   404 catch-all
══════════════════════════════════════════════════════════════ */
app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

app.use((err, req, res, next) => {
  // Connexion coupée par le client (fermeture onglet, réseau) — pas une erreur serveur
  if (err.code === 'ECONNABORTED' || err.type === 'request.aborted' || err.status === 400 && err.type === 'request.aborted') {
    return; // ignorer silencieusement
  }
  // Payload trop grand côté body-parser
  if (err.status === 413 || err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload trop volumineux.' });
  }
  console.error('  ✗ Erreur non gérée :', err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Erreur serveur interne.' });
});

/* ══════════════════════════════════════════════════════════════
   DÉMARRAGE
══════════════════════════════════════════════════════════════ */
/* ══════════════════════════════════════════════════════════════
   CRON JOBS — Notifications email
   node-cron optionnel — installer avec : npm install node-cron
══════════════════════════════════════════════════════════════ */
try {
  const cron = require('node-cron');
  // Rappel CV non terminé — chaque jour à 10h UTC
  cron.schedule('0 10 * * *', function() {
    console.log('  ⏰ Cron : CV reminder job');
    runCvReminderJob();
  });
  // Conseil hebdomadaire — chaque lundi à 9h UTC
  cron.schedule('0 9 * * 1', function() {
    console.log('  ⏰ Cron : Weekly tip job');
    runWeeklyTipJob();
  });
  console.log('  ✓ Cron jobs planifiés');
} catch(e) {
  console.warn('  ⚠ node-cron non installé — cron jobs désactivés. Installez avec : npm install node-cron');
}

app.listen(PORT, () => {
  // Préchauffer Chrome dès le démarrage → 1ère demande PDF aussi rapide que les suivantes
  getOrLaunchBrowser()
    .then(() => console.log('  ✓ Puppeteer browser préchauffé'))
    .catch(e  => console.warn('  ⚠ Puppeteer pre-warm échoué :', e.message));

  console.log(`
  ◈ ExoCV Server v2.0 démarré
  → http://localhost:${PORT}

  Routes disponibles :
  → POST /auth/register     — Inscription
  → POST /auth/login        — Connexion
  → GET  /auth/verify/:tok  — Vérification email
  → POST /auth/resend       — Renvoi email
  → POST /auth/forgot       — Mot de passe oublié
  → POST /auth/reset        — Réinitialisation MDP
  → GET  /auth/me           — Profil (protégée)
  → POST /auth/refresh      — Renouveler token
  → POST /lemonsqueezy/checkout — Créer session paiement LS
  → POST /lemonsqueezy/webhook  — Événements Lemon Squeezy
  → GET  /lemonsqueezy/portal   — Portail gestion abonnement LS
  → GET  /lemonsqueezy/status   — Statut plan utilisateur
  → POST /ai/improve        — Amélioration CV par IA
  → POST /ai/cover-letter   — Lettre de motivation IA
  → POST /generate-pdf      — Export PDF
  → GET  /cv/all            — Liste CV cloud
  → POST /cv/sync           — Synchronisation CV cloud
  → GET  /cv/restore/all    — Restauration depuis cloud
  → GET  /notifications/preferences — Préférences notifications
  → PUT  /notifications/preferences — Mettre à jour préférences
  → POST /support/contact           — Formulaire de contact
  → GET  /health            — État du serveur
  `);
});
