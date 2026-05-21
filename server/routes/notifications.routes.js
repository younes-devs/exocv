/* ── routes/notifications.routes.js ── */
'use strict';

const express   = require('express');
const { verifyToken } = require('../middleware/auth');
const User      = require('../models/User');
const { sendMail } = require('../services/email');

const router = express.Router();
const CV_REMINDER_DAILY_LIMIT = Math.max(0, parseInt(process.env.CV_REMINDER_DAILY_LIMIT || '50', 10) || 50);
const WEEKLY_TIP_SEND_LIMIT   = Math.max(0, parseInt(process.env.WEEKLY_TIP_SEND_LIMIT || '50', 10) || 50);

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
  const fe = process.env.FRONTEND_URL || 'https://exocv.com';
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="color-scheme" content="light dark"/>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
</head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#f4f4f5;margin:0;padding:40px 20px">
  <!-- Preheader invisible -->
  <span style="display:none;max-height:0;overflow:hidden;mso-hide:all">${preheader || ''}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</span>
  <div style="max-width:520px;margin:0 auto">
    <!-- Logo -->
    <div style="text-align:center;padding:20px 0 12px">
      <span style="font-family:Georgia,serif;font-size:1.5rem;color:#111;letter-spacing:-.02em">Exo<strong style="color:#c8922a">CV</strong></span>
    </div>
    <!-- Card -->
    <div style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;box-shadow:0 1px 4px rgba(0,0,0,.06)">
      <div style="background:linear-gradient(135deg,#1a1f35,#252c45);padding:24px 32px;text-align:center">
        <span style="font-size:.75rem;font-weight:700;letter-spacing:.08em;color:rgba(200,146,42,.9);text-transform:uppercase">ExoCV</span>
      </div>
      <div style="padding:32px;color:#444;font-size:.93rem;line-height:1.7">${content}</div>
      <!-- Footer -->
      <div style="padding:16px 32px 20px;text-align:center;font-size:.75rem;color:#999;border-top:1px solid #f0f0f0">
        <p style="margin:0 0 6px">Vous recevez cet email car vous avez un compte ExoCV.</p>
        <p style="margin:0">
          <a href="${fe}/dashboard.html#notifications" style="color:#c8922a;text-decoration:none">Gérer mes notifications</a>
          &nbsp;·&nbsp;
          <a href="${fe}/legal.html" style="color:#999;text-decoration:none">Confidentialité</a>
        </p>
      </div>
    </div>
    <p style="text-align:center;font-size:.7rem;color:#bbb;margin:16px 0 0">© 2026 ExoCV · exocv.com</p>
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

  const fe = process.env.FRONTEND_URL || 'https://exocv.com';
  await sendMail({
    to:      user.email,
    subject: 'Votre CV ExoCV attend une dernière touche',
    html:    emailBase(content, 'Quelques minutes suffisent pour finaliser votre CV'),
    text:    `Votre CV ExoCV n'est pas encore terminé.\n\nReprenez-le ici : ${fe}/ai-cv-builder.html\n\nCe rappel vous a été envoyé car vous avez activé les notifications de rappel dans vos préférences ExoCV.\nPour vous désabonner : ${fe}/dashboard.html#notifications`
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

  const fe = process.env.FRONTEND_URL || 'https://exocv.com';
  await sendMail({
    to:      user.email,
    subject: `Conseil CV de la semaine : ${tip.title}`,
    html:    emailBase(content, tip.title),
    text:    `Conseil CV de la semaine\n\n${tip.title}\n\n${tip.body}\n\nAppliquer ce conseil : ${fe}/ai-cv-builder.html\n\nPour vous désabonner des conseils hebdomadaires : ${fe}/dashboard.html#notifications`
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
    })
      .sort({ lastCvActivity: 1, _id: 1 })
      .limit(CV_REMINDER_DAILY_LIMIT)
      .select('email emailNotifications lastCvActivity');

    console.log(`  → CV reminder job : ${users.length} users à notifier (max ${CV_REMINDER_DAILY_LIMIT}/jour)`);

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
    })
      .sort({ _id: 1 })
      .limit(WEEKLY_TIP_SEND_LIMIT)
      .select('email');

    console.log(`  → Weekly tip job : ${users.length} users (max ${WEEKLY_TIP_SEND_LIMIT}/envoi)`);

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

/* ══════════════════════════════════════════════════════════
   ADMIN — Routes de test (protégées par ADMIN_SECRET)
   Usage :
     POST /notifications/admin/test-reminder  → envoie le reminder à TON email
     POST /notifications/admin/test-tip       → envoie le weekly tip à TON email
     POST /notifications/admin/run-reminder   → déclenche le vrai job maintenant
     POST /notifications/admin/run-tip        → déclenche le vrai tip job maintenant
   Header requis : x-admin-secret: <ADMIN_SECRET>
══════════════════════════════════════════════════════════ */
function adminAuth(req, res, next) {
  const secret = process.env.ADMIN_SECRET;
  // Accepte le secret via header OU query param (pour accès navigateur)
  const provided = req.headers['x-admin-secret'] || req.query.secret;
  if (!secret || provided !== secret) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }
  next();
}

// Aperçu HTML de l'email de rappel (dans le navigateur)
router.get('/admin/preview-reminder', adminAuth, (req, res) => {
  const fakeUser = { email: process.env.FROM_EMAIL || 'test@exocv.com' };
  const fe = process.env.FRONTEND_URL || 'https://exocv.com';
  const content = `
    <h2 style="color:#1a1f35;font-size:1.1rem;margin:0 0 12px">Votre CV vous attend !</h2>
    <p>Vous avez commencé à créer votre CV sur ExoCV il y a quelques jours. Prenez 5 minutes pour le finaliser — votre prochain employeur pourrait vous attendre.</p>
    <div style="text-align:center;margin:28px 0">
      <a href="${fe}/ai-cv-builder.html" style="background:linear-gradient(135deg,#c8922a,#e8b84b);color:#0c0f1a;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.9rem;display:inline-block">
        Terminer mon CV →
      </a>
    </div>
    <p style="font-size:.82rem">Astuce : ajoutez une description de poste à l'étape 1 pour que l'IA optimise votre CV pour cette offre.</p>`;
  res.send(emailBase(content, 'Finalisez votre CV en quelques minutes'));
});

// Aperçu HTML du weekly tip (dans le navigateur)
router.get('/admin/preview-tip', adminAuth, (req, res) => {
  const fe = process.env.FRONTEND_URL || 'https://exocv.com';
  const content = `
    <h2 style="color:#1a1f35;font-size:1.1rem;margin:0 0 12px">Conseil de la semaine</h2>
    <h3 style="color:#c8922a;margin:0 0 12px">Quantifiez vos réalisations</h3>
    <p>"Augmenté les ventes de 35%" est 10x plus percutant que "Augmenté les ventes". Ajoutez des chiffres partout où c'est possible.</p>
    <div style="text-align:center;margin:28px 0">
      <a href="${fe}/ai-cv-builder.html" style="background:linear-gradient(135deg,#c8922a,#e8b84b);color:#0c0f1a;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.9rem;display:inline-block">
        Mettre à jour mon CV →
      </a>
    </div>`;
  res.send(emailBase(content, 'Conseil CV de la semaine'));
});

// Envoyer un email de test à l'adresse admin
router.post('/admin/test-reminder', adminAuth, async (req, res) => {
  try {
    const email = req.body.email || process.env.FROM_EMAIL;
    await sendCvReminderEmail({ email });
    res.json({ ok: true, sent_to: email });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/admin/test-tip', adminAuth, async (req, res) => {
  try {
    const email = req.body.email || process.env.FROM_EMAIL;
    await sendWeeklyTipEmail({ email });
    res.json({ ok: true, sent_to: email });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

// Déclencher le vrai job (envoie à tous les users éligibles)
router.post('/admin/run-reminder', adminAuth, async (req, res) => {
  res.json({ ok: true, message: 'Job lancé en arrière-plan' });
  runCvReminderJob();
});

router.post('/admin/run-tip', adminAuth, async (req, res) => {
  res.json({ ok: true, message: 'Job lancé en arrière-plan' });
  runWeeklyTipJob();
});

module.exports = {
  router,
  runCvReminderJob,
  runWeeklyTipJob,
  sendCvReminderEmail,
  sendWeeklyTipEmail
};
