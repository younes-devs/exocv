#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════
   BROADCAST — Nouvelle page de personnalisation
   Usage : node scripts/broadcast-customization.js [--dry-run]
   --dry-run : affiche les emails sans envoyer
═══════════════════════════════════════════════════════════════ */
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User     = require('../models/User');
const { sendMail } = require('../services/email');

const DRY_RUN      = process.argv.includes('--dry-run');
const BATCH_SIZE   = 10;    /* emails envoyés en parallèle */
const DELAY_MS     = 1500;  /* pause entre chaque batch (ms) */
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://exocv.com';

/* ── Template HTML ─────────────────────────────────────────── */
function buildHtml(firstName) {
  const name    = firstName ? firstName.trim() : null;
  const greeting = name ? `Bonjour ${name} 👋` : 'Bonjour 👋';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Helvetica Neue',Arial,sans-serif;background:#f0f2f5;padding:32px 16px}
    .wrap{max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
    .hdr{background:linear-gradient(135deg,#0055b3,#0071e3);padding:36px 32px;text-align:center}
    .logo{font-size:1.8rem;color:#fff;font-weight:300;letter-spacing:-.02em}
    .logo strong{font-weight:800}
    .badge{display:inline-block;margin-top:14px;background:rgba(255,255,255,.2);color:#fff;font-size:.72rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:5px 14px;border-radius:20px}
    .body{padding:36px 32px;color:#374151;font-size:.95rem;line-height:1.75}
    .body h2{color:#0f172a;font-size:1.25rem;font-weight:700;margin-bottom:16px}
    .body p{margin-bottom:14px}
    .features{background:#f8faff;border:1px solid #e0e9ff;border-radius:12px;padding:20px 24px;margin:20px 0;list-style:none}
    .features li{padding:7px 0;color:#374151;display:flex;align-items:flex-start;gap:10px;font-size:.9rem}
    .features li::before{content:'✦';color:#0071e3;font-size:.75rem;margin-top:3px;flex-shrink:0}
    .btn{display:block;width:fit-content;margin:28px auto 0;padding:15px 40px;background:#0071e3;color:#fff;border-radius:980px;text-decoration:none;font-weight:700;font-size:.95rem;text-align:center}
    .divider{height:1px;background:#f1f5f9;margin:28px 0}
    .tip{background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 18px;font-size:.85rem;color:#92400e}
    .ftr{background:#f8faff;padding:22px 32px;text-align:center;font-size:.75rem;color:#9ca3af;border-top:1px solid #e5e7eb}
    .ftr a{color:#6b7280;text-decoration:underline}
  </style>
</head>
<body>
  <div class="wrap">

    <div class="hdr">
      <div class="logo">Exo<strong>CV</strong></div>
      <div class="badge">✨ Nouvelle fonctionnalité</div>
    </div>

    <div class="body">
      <h2>${greeting}</h2>
      <p>On vient de lancer une <strong>nouvelle page de personnalisation avancée</strong> pour ton CV — et on pense que tu vas l'adorer.</p>

      <ul class="features">
        <li>Réorganise l'ordre des sections par glisser-déposer</li>
        <li>Renomme chaque titre de section selon ton style</li>
        <li>Choisis la couleur principale de ton CV en un clic</li>
        <li>Ajuste la taille de la police et les marges</li>
        <li>Preview en temps réel sur tous tes changements</li>
      </ul>

      <p>Tout ça est <strong>100% gratuit</strong> et disponible maintenant sur ton compte ExoCV.</p>

      <a href="${FRONTEND_URL}/customize-advanced.html" class="btn">
        🎨 Personnaliser mon CV maintenant
      </a>

      <div class="divider"></div>

      <div class="tip">
        💡 <strong>Astuce :</strong> commence par choisir un template dans le builder, puis viens ici pour le peaufiner. Le combo est redoutable !
      </div>
    </div>

    <div class="ftr">
      Tu reçois cet email car tu as un compte ExoCV.<br>
      <a href="${FRONTEND_URL}/dashboard.html#notifications">Se désabonner des emails marketing</a>
      &nbsp;·&nbsp;
      <a href="${FRONTEND_URL}">exocv.com</a>
    </div>

  </div>
</body>
</html>`;
}

function buildText(firstName) {
  const name = firstName ? firstName.trim() : null;
  return `${name ? `Bonjour ${name},` : 'Bonjour,'}

On vient de lancer une nouvelle page de personnalisation avancée pour votre CV !

Nouvelles fonctionnalités :
- Réorganiser l'ordre des sections par glisser-déposer
- Renommer chaque titre de section
- Choisir la couleur principale
- Ajuster la police et les marges
- Preview en temps réel

Tout est gratuit : ${FRONTEND_URL}/customize-advanced.html

—
ExoCV · Se désabonner : ${FRONTEND_URL}/dashboard.html#notifications`;
}

/* ── Utilitaire : pause ────────────────────────────────────── */
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ── Main ──────────────────────────────────────────────────── */
async function main() {
  console.log('\n══════════════════════════════════════════');
  console.log('  ExoCV — Broadcast nouvelle customisation');
  if (DRY_RUN) console.log('  MODE : DRY RUN (aucun envoi réel)');
  console.log('══════════════════════════════════════════\n');

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB connecté\n');

  /* Récupère tous les utilisateurs vérifiés */
  const users = await User.find({ verified: true }).select('email firstName').lean();
  console.log(`📋 ${users.length} utilisateurs vérifiés trouvés\n`);

  let sent = 0, failed = 0;

  /* Envoi par batch */
  for (let i = 0; i < users.length; i += BATCH_SIZE) {
    const batch = users.slice(i, i + BATCH_SIZE);

    await Promise.all(batch.map(async user => {
      try {
        if (DRY_RUN) {
          console.log(`  [DRY] → ${user.email}`);
          return;
        }
        await sendMail({
          to:      user.email,
          subject: '✨ Nouveauté ExoCV — Personnalise ton CV comme jamais',
          html:    buildHtml(user.firstName),
          text:    buildText(user.firstName),
          transactional: false
        });
        console.log(`  ✓ ${user.email}`);
        sent++;
      } catch (err) {
        console.error(`  ✗ ${user.email} — ${err.message}`);
        failed++;
      }
    }));

    /* Pause entre batches pour éviter le rate-limit */
    if (i + BATCH_SIZE < users.length) {
      process.stdout.write(`  ⏳ Pause ${DELAY_MS}ms...\r`);
      await sleep(DELAY_MS);
    }
  }

  console.log('\n══════════════════════════════════════════');
  console.log(`  ✅ Envoyés  : ${sent}`);
  console.log(`  ❌ Échoués  : ${failed}`);
  console.log(`  📊 Total    : ${users.length}`);
  console.log('══════════════════════════════════════════\n');

  await mongoose.disconnect();
}

main().catch(err => {
  console.error('Erreur fatale :', err);
  process.exit(1);
});
