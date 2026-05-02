/* ── routes/support.routes.js ── */
'use strict';

const express   = require('express');
const rateLimit = require('express-rate-limit');
const { sendMail } = require('../services/email');

const router = express.Router();

/* ── Rate limiter : 1 message toutes les 5 min (anti-flood) ── */
const supportCooldown = rateLimit({
  windowMs: 5 * 60 * 1000,   // 5 min
  max:      1,
  message:  { error: 'Veuillez attendre 5 minutes avant d\'envoyer un nouveau message.' }
});

/* ── Rate limiter : 5 messages par heure (anti-spam) ── */
const supportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1h
  max:      5,
  message:  { error: 'Trop de messages envoyés. Réessayez dans 1 heure.' }
});

/* ══════════════════════════════════════════════════════════
   POST /support/contact
   Body : { email, subject, message }
   Public — pas besoin d'être connecté
══════════════════════════════════════════════════════════ */
router.post('/contact', supportCooldown, supportLimiter, async (req, res) => {
  try {
    const { email, subject, message } = req.body;

    // Validation
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Email invalide.' });
    }
    const VALID_SUBJECTS = ['bug', 'billing', 'ai', 'pdf', 'account', 'other'];
    if (!subject || !VALID_SUBJECTS.includes(subject)) {
      return res.status(400).json({ error: 'Sujet invalide.' });
    }
    if (!message || typeof message !== 'string' || message.trim().length < 10) {
      return res.status(400).json({ error: 'Message trop court (10 caractères minimum).' });
    }
    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message trop long (2000 caractères maximum).' });
    }

    const subjectLabels = {
      bug:     'Bug / Problème technique',
      billing: 'Facturation / Abonnement',
      ai:      'IA / Amélioration CV',
      pdf:     'Export PDF',
      account: 'Mon compte',
      other:   'Autre'
    };
    // subjectLabel est garanti dans la whitelist — jamais de valeur utilisateur directe
    const subjectLabel = subjectLabels[subject];
    const safeEmail = email.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // Envoyer l'email au support
    const supportEmail = process.env.SUPPORT_EMAIL || process.env.FROM_EMAIL || 'support@exocv.com';

    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f5f5f5;padding:20px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.1)">
    <div style="background:#1c2237;padding:20px 24px">
      <span style="font-size:1.2rem;color:#e8eaf0;font-weight:700">CV<strong style="color:#c8922a">Pro</strong> — Support</span>
    </div>
    <div style="padding:24px">
      <h2 style="margin:0 0 16px;font-size:1.1rem;color:#333">Nouveau message de support</h2>
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="padding:8px 0;font-weight:600;color:#555;width:90px;vertical-align:top">De :</td>
          <td style="padding:8px 0;color:#333">${safeEmail}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;font-weight:600;color:#555;vertical-align:top">Sujet :</td>
          <td style="padding:8px 0;color:#333">${subjectLabel}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;font-weight:600;color:#555;vertical-align:top">Message :</td>
          <td style="padding:8px 0;color:#333;white-space:pre-wrap">${message.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;font-weight:600;color:#555;vertical-align:top">IP :</td>
          <td style="padding:8px 0;color:#999;font-size:.85rem">${req.ip}</td>
        </tr>
      </table>
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid #eee">
        <a href="mailto:${safeEmail}" style="background:#c8922a;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:.9rem">
          Répondre à ${safeEmail}
        </a>
      </div>
    </div>
    <div style="padding:12px 24px;background:#f9f9f9;font-size:.75rem;color:#999;text-align:center">
      ExoCV Support · ${new Date().toLocaleString('fr-FR')}
    </div>
  </div>
</body>
</html>`;

    await sendMail({
      to:      supportEmail,
      subject: `[ExoCV Support] ${subjectLabel} — ${email}`,
      html,
      text:    `De: ${email}\nSujet: ${subjectLabel}\n\n${message}`
    });

    // Email de confirmation à l'utilisateur
    await sendMail({
      to:      email,
      subject: 'ExoCV — Nous avons bien reçu votre message',
      html: `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#0c0f1a;padding:40px 20px">
  <div style="max-width:520px;margin:0 auto;background:#141826;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.08)">
    <div style="background:linear-gradient(135deg,#141826,#1c2237);padding:28px;text-align:center;border-bottom:1px solid rgba(200,146,42,.2)">
      <span style="font-family:Georgia,serif;font-size:1.4rem;color:#e8eaf0">CV<strong style="color:#c8922a">Pro</strong></span>
    </div>
    <div style="padding:32px;color:#8892b0;font-size:.9rem;line-height:1.7">
      <h2 style="color:#e8eaf0;font-size:1.1rem;margin:0 0 12px">Merci de nous avoir contactés !</h2>
      <p>Nous avons bien reçu votre message concernant <strong style="color:#e8eaf0">${subjectLabel}</strong>.</p>
      <p style="margin-top:12px">Notre équipe vous répondra à cette adresse dans les <strong style="color:#e8eaf0">24 heures</strong>.</p>
      <div style="margin-top:24px;padding:16px;background:rgba(200,146,42,.07);border:1px solid rgba(200,146,42,.15);border-radius:8px;font-size:.83rem">
        <strong style="color:#c8922a">Votre message :</strong><br>
        <span style="white-space:pre-wrap">${message.replace(/</g,'&lt;').replace(/>/g,'&gt;').substring(0, 200)}${message.length > 200 ? '...' : ''}</span>
      </div>
    </div>
    <div style="padding:16px;text-align:center;font-size:.75rem;color:rgba(136,146,176,.5);border-top:1px solid rgba(255,255,255,.05)">
      ExoCV · Si vous n'avez pas envoyé ce message, ignorez cet email.
    </div>
  </div>
</body>
</html>`,
      text: `Bonjour,\n\nNous avons bien reçu votre message et vous répondrons dans les 24h.\n\nÀ bientôt,\nL'équipe ExoCV`
    }).catch(() => {}); // Ne pas bloquer si l'email de confirmation échoue

    console.log(`  ✓ Support contact : ${email} — ${subjectLabel}`);
    res.json({ ok: true });

  } catch (err) {
    console.error('Support contact error:', err.message);
    res.status(500).json({ error: 'Erreur lors de l\'envoi du message.' });
  }
});

module.exports = router;