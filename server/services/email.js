/* ── services/email.js ── */
'use strict';

/* ══════════════════════════════════════════════
   TRANSPORT — Resend (prioritaire) ou SMTP
══════════════════════════════════════════════ */

async function sendMail({ to, subject, html, text, headers = {}, transactional = false }) {
  const from     = `"${process.env.FROM_NAME || 'ExoCV'}" <${process.env.FROM_EMAIL || 'noreply@exocv.com'}>`;
  const frontend = process.env.FRONTEND_URL || 'https://exocv.com';

  // ── Headers selon le type d'email ─────────────────
  // Transactionnel (vérif, reset mdp) : PAS de List-Unsubscribe
  // → Gmail les classe en inbox principale
  // Marketing (rappel, tips) : List-Unsubscribe obligatoire
  // → Gmail peut les classer en Promotions, c'est normal
  const baseHeaders = { 'X-Mailer': 'ExoCV Mailer 2.0', ...headers };
  if (!transactional) {
    const unsubUrl  = `${frontend}/dashboard.html#notifications`;
    const unsubMail = `mailto:unsubscribe@${(process.env.FROM_EMAIL || 'noreply@exocv.com').split('@')[1]}?subject=unsubscribe`;
    baseHeaders['List-Unsubscribe']      = `<${unsubUrl}>, <${unsubMail}>`;
    baseHeaders['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }

  // ── Option A : Resend ─────────────────────────
  if (process.env.RESEND_API_KEY) {
    const { Resend } = require('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from, to, subject, html, text,
      headers: baseHeaders
    });
    if (error) {
      console.error('  ✗ Resend erreur :', error.message);
      throw new Error(error.message);
    }
    console.log(`  ✓ Email Resend envoyé à ${to} (${data.id})`);
    return { ok: true, messageId: data.id };
  }

  // ── Option B : SMTP classique (Gmail, Mailtrap…) ──
  if (process.env.SMTP_HOST) {
    const nodemailer = require('nodemailer');
    const transport  = nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    const info = await transport.sendMail({ from, to, subject, html, text, headers: baseHeaders });
    console.log(`  ✓ Email SMTP envoyé à ${to} (${info.messageId})`);
    return { ok: true, messageId: info.messageId };
  }

  // ── Aucun transport : log seulement (dev) ─────
  console.log('\n  ── [EMAIL — MODE DEV] ──────────────────────');
  console.log(`  À      : ${to}`);
  console.log(`  Sujet  : ${subject}`);
  console.log(`  Texte  : ${text || '(voir html)'}`);
  console.log('  ────────────────────────────────────────────\n');
  return { ok: true, dev: true };
}

/* ══════════════════════════════════════════════
   TEMPLATE DE BASE
══════════════════════════════════════════════ */
function baseTemplate({ title, content, footerNote }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <style>
    body  { font-family:'Helvetica Neue',Arial,sans-serif; background:#0c0f1a; margin:0; padding:40px 20px; }
    .wrap { max-width:520px; margin:0 auto; background:#141826; border-radius:16px;
            border:1px solid rgba(255,255,255,.08); overflow:hidden; }
    .hdr  { background:linear-gradient(135deg,#141826,#1c2237); padding:32px; text-align:center;
            border-bottom:1px solid rgba(200,146,42,.2); }
    .logo { font-size:1.6rem; color:#e8eaf0; letter-spacing:-.02em; font-weight:300; }
    .logo strong { color:#c8922a; font-weight:700; }
    .body { padding:36px 32px; color:#8892b0; font-size:.95rem; line-height:1.7; }
    .body h2 { color:#e8eaf0; font-size:1.2rem; margin:0 0 16px; font-weight:600; }
    .btn  { display:block; width:fit-content; margin:28px auto; padding:14px 36px;
            background:linear-gradient(135deg,#c8922a,#e8b84b); color:#0c0f1a;
            border-radius:10px; text-decoration:none; font-weight:700; font-size:.95rem; }
    .note { background:rgba(224,92,92,.1); border:1px solid rgba(224,92,92,.2);
            border-radius:8px; padding:12px 16px; font-size:.82rem; margin-top:20px; color:#f08080; }
    .url  { word-break:break-all; color:#c8922a; font-size:.78rem; margin-top:20px; }
    .ftr  { padding:20px 32px; text-align:center; font-size:.75rem;
            color:rgba(136,146,176,.5); border-top:1px solid rgba(255,255,255,.05); }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hdr">
      <div class="logo">Exo<strong>CV</strong></div>
    </div>
    <div class="body">
      <h2>${title}</h2>
      ${content}
    </div>
    <div class="ftr">${footerNote}</div>
  </div>
</body>
</html>`;
}

/* ══════════════════════════════════════════════
   EMAIL DE VÉRIFICATION
══════════════════════════════════════════════ */
async function sendVerificationEmail({ to, verifyUrl }) {
  const subject = 'Confirmez votre adresse email — ExoCV';

  const html = baseTemplate({
    title: 'Vérifiez votre adresse email',
    content: `
      <p>Merci de vous être inscrit sur ExoCV. Cliquez sur le bouton ci-dessous pour activer votre compte.</p>
      <a href="${verifyUrl}" class="btn">✓ Vérifier mon email</a>
      <p style="margin-top:24px;font-size:.85rem">Ce lien expire dans <strong style="color:#e8eaf0">24 heures</strong>.</p>
      <p class="url">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>${verifyUrl}</p>
    `,
    footerNote: 'ExoCV · Vous recevez cet email car vous venez de créer un compte.<br>Si ce n\'est pas vous, ignorez cet email.'
  });

  const text = `ExoCV — Vérifiez votre email\n\nActivez votre compte :\n${verifyUrl}\n\nExpire dans 24 heures.`;
  return sendMail({ to, subject, html, text, transactional: true });
}

/* ══════════════════════════════════════════════
   EMAIL DE RÉINITIALISATION MOT DE PASSE
══════════════════════════════════════════════ */
async function sendResetEmail({ to, resetUrl }) {
  const subject = 'Réinitialisation de votre mot de passe ExoCV';

  const html = baseTemplate({
    title: 'Réinitialisation de mot de passe',
    content: `
      <p>Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le bouton ci-dessous.</p>
      <a href="${resetUrl}" class="btn">Réinitialiser mon mot de passe</a>
      <div class="note">⚠ Ce lien expire dans <strong>1 heure</strong>. Si vous n'avez pas demandé cela, ignorez cet email — votre compte reste sécurisé.</div>
    `,
    footerNote: 'ExoCV · Ne partagez jamais ce lien.'
  });

  const text = `ExoCV — Réinitialisation de mot de passe\n\n${resetUrl}\n\nExpire dans 1 heure.`;
  return sendMail({ to, subject, html, text, transactional: true });
}

module.exports = { sendMail, sendVerificationEmail, sendResetEmail };
