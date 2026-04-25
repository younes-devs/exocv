/* ── routes/notifications.routes.js ── */
'use strict';

const express   = require('express');
const { verifyToken } = require('../middleware/auth');
const User      = require('../models/User');
const { sendMail } = require('../services/email');

const router = express.Router();

/* ══════════════════════════════════════════════════════════
   GET /notifications/preferences
   → Retourne les préférences de notification de l'utilisateur
══════════════════════════════════════════════════════════ */
router.get('/preferences', verifyToken, async (req, res) => {
  res.json({
    ok: true,
    preferences: req.user.emailNotifications || {
      cvReminder:  true,
      weeklyTip:   false,
      planExpiry:  true,
      newFeatures: true
    }
  });
});

/* ══════════════════════════════════════════════════════════
   PUT /notifications/preferences
   Body : { cvReminder, weeklyTip, planExpiry, newFeatures }
   → Met à jour les préférences
══════════════════════════════════════════════════════════ */
router.put('/preferences', verifyToken, async (req, res) => {
  try {
    const { cvReminder, weeklyTip, planExpiry, newFeatures } = req.body;

    const prefs = {
      cvReminder:  cvReminder  !== undefined ? !!cvReminder  : true,
      weeklyTip:   weeklyTip   !== undefined ? !!weeklyTip   : false,
      planExpiry:  planExpiry  !== undefined ? !!planExpiry  : true,
      newFeatures: newFeatures !== undefined ? !!newFeatures : true
    };

    await User.findByIdAndUpdate(req.user._id, {
      emailNotifications: prefs
    });

    res.json({ ok: true, preferences: prefs });
  } catch (err) {
    console.error('Notifications prefs error:', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   POST /notifications/activity
   Body : { type: 'cv_saved' }
   → Met à jour lastCvActivity (appelé par le frontend au save)
══════════════════════════════════════════════════════════ */
router.post('/activity', verifyToken, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      lastCvActivity: new Date()
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

/* ══════════════════════════════════════════════════════════
   TEMPLATES D'EMAILS
══════════════════════════════════════════════════════════ */

function emailBase(content, preheader) {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#0c0f1a;margin:0;padding:40px 20px">
  <!-- Preheader invisible -->
  <span style="display:none;max-height:0;overflow:hidden">${preheader || ''}</span>
  <div style="max-width:520px;margin:0 auto;background:#141826;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.08)">
    <div style="background:linear-gradient(135deg,#141826,#1c2237);padding:28px 32px;border-bottom:1px solid rgba(200,146,42,.2);text-align:center">
      <span style="font-family:Georgia,serif;font-size:1.4rem;color:#e8eaf0">CV<strong style="color:#c8922a">Pro</strong></span>
    </div>
    <div style="padding:32px;color:#8892b0;font-size:.9rem;line-height:1.7">${content}</div>
    <div style="padding:16px 32px;text-align:center;font-size:.75rem;color:rgba(136,146,176,.4);border-top:1px solid rgba(255,255,255,.05)">
      ExoCV · <a href="{{FRONTEND_URL}}/dashboard.html#notifications" style="color:rgba(136,146,176,.5)">Gérer mes notifications</a> · 
      <a href="{{FRONTEND_URL}}/legal.html" style="color:rgba(136,146,176,.5)">Confidentialité</a>
    </div>
  </div>
</body>
</html>`;
}

function makeHtml(template, vars) {
  var html = template;
  Object.keys(vars).forEach(function(k) {
    html = html.split('{{' + k + '}}').join(vars[k]);
  });
  return html;
}

/* ══════════════════════════════════════════════════════════
   ENVOI D'EMAILS — Fonctions exportées pour le cron
══════════════════════════════════════════════════════════ */

// Rappel CV non terminé (après 3 jours sans activité)
async function sendCvReminderEmail(user) {
  const content = `
    <h2 style="color:#e8eaf0;font-size:1.1rem;margin:0 0 12px">Votre CV vous attend !</h2>
    <p>Vous avez commencé à créer votre CV sur ExoCV il y a quelques jours. Prenez 5 minutes pour le finaliser — votre prochain employeur pourrait vous attendre.</p>
    <div style="text-align:center;margin:28px 0">
      <a href="${process.env.FRONTEND_URL}/app.html" style="background:linear-gradient(135deg,#c8922a,#e8b84b);color:#0c0f1a;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.9rem;display:inline-block">
        Terminer mon CV →
      </a>
    </div>
    <p style="font-size:.82rem">💡 <strong style="color:#e8eaf0">Astuce :</strong> Ajoutez une description de poste à l'étape 1 pour que l'IA optimise votre CV pour cette offre spécifique.</p>`;

  await sendMail({
    to:      user.email,
    subject: 'ExoCV — Votre CV vous attend 📄',
    html:    emailBase(content, 'Finalisez votre CV en quelques minutes'),
    text:    `Votre CV ExoCV attend d'être finalisé. Connectez-vous sur ${process.env.FRONTEND_URL}/app.html`
  });
}

// Conseil hebdomadaire ATS
async function sendWeeklyTipEmail(user) {
  const tips = [
    {
      title: 'Optimisez vos mots-clés ATS',
      body:  'Les recruteurs utilisent des mots-clés spécifiques dans leurs ATS. Lisez attentivement l\'offre d\'emploi et intégrez exactement les mêmes termes dans votre CV.',
      cta:   'Améliorer mon CV avec l\'IA'
    },
    {
      title: 'La règle des verbes d\'action',
      body:  'Commencez chaque point d\'expérience par un verbe d\'action fort : "Développé", "Géré", "Augmenté", "Réduit", "Lancé"... Les ATS et les recruteurs adorent.',
      cta:   'Retoucher mon CV'
    },
    {
      title: 'Quantifiez vos réalisations',
      body:  '"Augmenté les ventes de 35%" est 10x plus percutant que "Augmenté les ventes". Ajoutez des chiffres partout où c\'est possible.',
      cta:   'Mettre à jour mon CV'
    }
  ];
  const tip = tips[Math.floor(Math.random() * tips.length)];

  const content = `
    <h2 style="color:#e8eaf0;font-size:1.1rem;margin:0 0 12px">💡 Conseil de la semaine</h2>
    <h3 style="color:#c8922a;margin:0 0 12px">${tip.title}</h3>
    <p>${tip.body}</p>
    <div style="text-align:center;margin:28px 0">
      <a href="${process.env.FRONTEND_URL}/app.html" style="background:linear-gradient(135deg,#c8922a,#e8b84b);color:#0c0f1a;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.9rem;display:inline-block">
        ${tip.cta} →
      </a>
    </div>`;

  await sendMail({
    to:      user.email,
    subject: `ExoCV — 💡 ${tip.title}`,
    html:    emailBase(content, tip.title),
    text:    `${tip.title}\n\n${tip.body}\n\nVoir sur ${process.env.FRONTEND_URL}/app.html`
  });
}

/* ══════════════════════════════════════════════════════════
   CRON — À appeler depuis un scheduler (node-cron ou cron AWS)
   Exemple d'appel depuis server.js avec node-cron :

   const cron = require('node-cron');
   const { runCvReminderJob, runWeeklyTipJob } = require('./routes/notifications.routes');
   cron.schedule('0 10 * * *', runCvReminderJob);  // chaque jour à 10h
   cron.schedule('0 9 * * 1', runWeeklyTipJob);    // chaque lundi à 9h
══════════════════════════════════════════════════════════ */

async function runCvReminderJob() {
  try {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Users qui ont de l'activité il y a 3-7 jours (pas trop récents, pas trop anciens)
    const users = await User.find({
      verified:                true,
      'emailNotifications.cvReminder': true,
      lastCvActivity:          { $gte: sevenDaysAgo, $lte: threeDaysAgo }
    }).select('email emailNotifications lastCvActivity');

    console.log(`  → CV reminder job : ${users.length} users à notifier`);

    for (const user of users) {
      try {
        await sendCvReminderEmail(user);
        console.log(`  ✓ Reminder envoyé : ${user.email}`);
        await new Promise(r => setTimeout(r, 200)); // éviter le spam
      } catch(e) {
        console.error(`  ✗ Reminder échec : ${user.email} — ${e.message}`);
      }
    }
  } catch (err) {
    console.error('CV reminder job error:', err.message);
  }
}

async function runWeeklyTipJob() {
  try {
    const users = await User.find({
      verified:  true,
      'emailNotifications.weeklyTip': true
    }).select('email');

    console.log(`  → Weekly tip job : ${users.length} users`);

    for (const user of users) {
      try {
        await sendWeeklyTipEmail(user);
        await new Promise(r => setTimeout(r, 200));
      } catch(e) {
        console.error(`  ✗ Tip échec : ${user.email} — ${e.message}`);
      }
    }
  } catch (err) {
    console.error('Weekly tip job error:', err.message);
  }
}

module.exports = {
  router,
  runCvReminderJob,
  runWeeklyTipJob,
  sendCvReminderEmail,
  sendWeeklyTipEmail
};