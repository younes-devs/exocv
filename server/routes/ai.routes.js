/* ── routes/ai.routes.js ── */
'use strict';

const express   = require('express');
const rateLimit = require('express-rate-limit');
const { verifyToken, requireVerified }           = require('../middleware/auth');
const { checkAiAccess, commitAiUsage, requirePlan } = require('../middleware/planGate');
const { deepSanitize }                           = require('../middleware/security');

const router = express.Router();

/* ── Rate limiter global (anti-abus, indépendant du plan) ── */
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 60,
  message: { error: 'Trop de requêtes IA. Réessayez plus tard.' }
});

const ITV_COOLDOWN_MS = 3 * 60 * 1000;  // 3 min entre entretiens
const ITV_DAY_LIMIT   = 15;             // 15 entretiens/jour

const AI_TIMEOUT_MS = 30_000; // 30s max

/* ── Helper IA (Gemini 2.0 Flash) ── */
async function callAI(messages, maxTokens) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  // Séparer le message système des messages utilisateur
  let systemInstruction = null;
  const contents = [];
  for (const msg of messages) {
    if (msg.role === 'system') {
      systemInstruction = { parts: [{ text: msg.content }] };
    } else {
      contents.push({
        role:  msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      });
    }
  }

  const body = {
    contents,
    generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 }
  };
  if (systemInstruction) body.systemInstruction = systemInstruction;

  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
        signal:  controller.signal
      }
    );
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Délai IA dépassé. Réessayez.');
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Erreur IA ' + response.status);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}

/* ── Nettoyage anti-prompt injection ── */
function sanitizeForPrompt(str, maxLen) {
  if (typeof str !== 'string') return '';
  return str
    .slice(0, maxLen || 3000)
    .replace(/<[^>]*>/g, '')                       // strip HTML
    .replace(/\bignore\b.{0,40}\binstructions?\b/gi, '') // instruction override attempts
    .replace(/\bsystem\s*:/gi, '')
    .replace(/\bassistant\s*:/gi, '')
    .trim();
}

/* ── Sérialiser le CV en texte ── */
function cvToText(cv) {
  const lines = [];

  lines.push('=== INFORMATIONS PERSONNELLES ===');
  lines.push('Nom : ' + (cv.firstName || '') + ' ' + (cv.lastName || ''));
  lines.push('Titre : ' + (cv.jobTitle || ''));
  if (cv.email)   lines.push('Email : ' + cv.email);
  if (cv.phone)   lines.push('Téléphone : ' + cv.phone);
  if (cv.city || cv.country) lines.push('Localisation : ' + [cv.city, cv.country].filter(Boolean).join(', '));
  if (cv.linkedin) lines.push('LinkedIn : ' + cv.linkedin);
  if (cv.website)  lines.push('Site web : ' + cv.website);
  if (cv.summary)  lines.push('\nRésumé : ' + cv.summary);

  if (cv.exps && cv.exps.length) {
    lines.push('\n=== EXPÉRIENCES PROFESSIONNELLES ===');
    cv.exps.forEach(e => {
      if (!e.pos && !e.company) return;
      lines.push('\nPoste : ' + (e.pos || ''));
      lines.push('Entreprise : ' + (e.company || ''));
      let dates = '';
      if (e.start) dates += e.start;
      if (e.start && (e.end || e.current)) dates += ' — ';
      if (e.current) dates += 'Présent'; else if (e.end) dates += e.end;
      if (dates) lines.push('Période : ' + dates);
      if (e.desc) lines.push('Description : ' + e.desc);
    });
  }

  if (cv.edus && cv.edus.length) {
    lines.push('\n=== FORMATION ===');
    cv.edus.forEach(e => {
      if (!e.degree && !e.school) return;
      lines.push('\nDiplôme : ' + (e.degree || ''));
      lines.push('Établissement : ' + (e.school || ''));
      if (e.sy || e.ey) lines.push('Période : ' + (e.sy || '') + (e.sy && e.ey ? ' — ' : '') + (e.ey || ''));
      if (e.desc) lines.push('Description : ' + e.desc);
    });
  }

  if (cv.skills && cv.skills.length) {
    lines.push('\n=== COMPÉTENCES TECHNIQUES ===');
    lines.push(cv.skills.join(', '));
  }
  if (cv.soft && cv.soft.length) {
    lines.push('\n=== COMPÉTENCES COMPORTEMENTALES ===');
    lines.push(cv.soft.join(', '));
  }
  if (cv.langs && cv.langs.length) {
    lines.push('\n=== LANGUES ===');
    cv.langs.filter(l => l.name).forEach(l => {
      lines.push(l.name + (l.level ? ' — ' + l.level : ''));
    });
  }
  if (cv.projs && cv.projs.length) {
    lines.push('\n=== PROJETS ===');
    cv.projs.forEach(p => {
      if (!p.name) return;
      lines.push('\nProjet : ' + p.name);
      if (p.tech) lines.push('Technologies : ' + p.tech);
      if (p.desc) lines.push('Description : ' + p.desc);
    });
  }
  if (cv.certs && cv.certs.length) {
    lines.push('\n=== CERTIFICATIONS ===');
    cv.certs.forEach(c => {
      if (!c.name) return;
      lines.push(c.name + (c.org ? ' — ' + c.org : '') + (c.year ? ' (' + c.year + ')' : ''));
    });
  }

  return lines.join('\n');
}

/* ══════════════════════════════════════════════════════════════
   POST /ai/improve
   free  : 1 gratuit puis crédits ($2)
   pro   : 15/jour + 3 min cooldown
   max   : illimité
══════════════════════════════════════════════════════════════ */
router.post('/improve', aiLimiter, verifyToken, requireVerified, checkAiAccess, async (req, res) => {
  try {
    const { cv, jobDesc, lang } = req.body;
    if (!cv || typeof cv !== 'object') {
      return res.status(400).json({ error: 'Données CV manquantes ou invalides.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const sanitizedCV      = deepSanitize(cv);
    const sanitizedJobDesc = sanitizeForPrompt(jobDesc, 3000);

    const cvText   = cvToText(sanitizedCV);
    const langName = lang === 'ar' ? 'arabe' : lang === 'en' ? 'anglais'
                   : lang === 'es' ? 'espagnol' : lang === 'de' ? 'allemand' : 'français';
    const hasOffer = sanitizedJobDesc && sanitizedJobDesc.trim().length > 20;

    const systemPrompt = `Tu es un expert en recrutement et rédaction de CV professionnels ATS.
Tu reçois un CV existant et tu dois l'améliorer pour maximiser son score ATS.
Réponds UNIQUEMENT en JSON valide, sans markdown, sans explication.
La langue de sortie doit être : ${langName}.`;

    const userPrompt = hasOffer
      ? `CV du candidat :\n${cvText}\n\nOffre d'emploi :\n${sanitizedJobDesc.slice(0, 2000)}\n\nAméliore ce CV pour maximiser l'adéquation avec l'offre. Retourne ce JSON :\n{"summary":"...","exps":[{"index":0,"desc":"..."}],"skills":["..."],"improvements":["..."]}`
      : `CV du candidat :\n${cvText}\n\nAméliore ce CV de manière générale pour maximiser le score ATS. Retourne ce JSON :\n{"summary":"...","exps":[{"index":0,"desc":"..."}],"improvements":["..."]}`;

    const raw = await callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      1500
    );

    let result;
    try {
      result = JSON.parse(raw.replace(/```json|```/g, '').trim());
    } catch(e) {
      return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
    }

    await commitAiUsage(req.user);
    console.log(`  ✓ IA improve : ${req.user.email} (plan: ${req.user.plan})`);

    return res.json({
      ok:          true,
      improved:    result,
      cvGenerated: req.user.cvGenerated,
      plan:        req.user.plan,
      aiCredits:   req.user.aiCredits,
      aiUsedToday: req.user.aiUsedToday
    });

  } catch (err) {
    console.error('AI improve error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /ai/cover-letter
   Mêmes règles d'accès que /improve
══════════════════════════════════════════════════════════════ */
router.post('/cover-letter', aiLimiter, verifyToken, requireVerified, checkAiAccess, async (req, res) => {
  try {
    const { cv, jobDesc, lang } = req.body;
    if (!cv || typeof cv !== 'object') {
      return res.status(400).json({ error: 'Données CV invalides.' });
    }

    const sanitizedCV      = deepSanitize(cv);
    const sanitizedJobDesc = sanitizeForPrompt(jobDesc, 3000);

    if (!sanitizedJobDesc || sanitizedJobDesc.trim().length < 20) {
      return res.status(400).json({
        error: 'Description de l\'offre requise pour générer une lettre de motivation.'
      });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const cvText   = cvToText(sanitizedCV);
    const langName = lang === 'ar' ? 'arabe' : lang === 'en' ? 'anglais'
                   : lang === 'es' ? 'espagnol' : lang === 'de' ? 'allemand' : 'français';

    const systemPrompt = `Tu es un expert en recrutement spécialisé dans la rédaction de lettres de motivation percutantes.
Réponds en ${langName}. Réponds UNIQUEMENT avec la lettre, sans titre ni explication.`;

    const userPrompt = `Profil du candidat :\n${cvToText(sanitizedCV)}\n\nOffre d'emploi :\n${sanitizedJobDesc.slice(0, 2000)}\n\nRédige une lettre de motivation professionnelle de 3-4 paragraphes, ~300 mots. Commence par une accroche percutante. Termine par un appel à l'action. Pas d'objet ni de formule d'appel.`;

    const letter = await callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      800
    );

    await commitAiUsage(req.user);
    console.log(`  ✓ IA cover-letter : ${req.user.email}`);

    return res.json({ ok: true, letter, plan: req.user.plan, aiCredits: req.user.aiCredits });

  } catch (err) {
    console.error('AI cover-letter error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /ai/score
   Mêmes règles d'accès que /improve
══════════════════════════════════════════════════════════════ */
router.post('/score', aiLimiter, verifyToken, requireVerified, checkAiAccess, async (req, res) => {
  try {
    const { cv } = req.body;
    if (!cv || typeof cv !== 'object') {
      return res.status(400).json({ error: 'Données CV invalides.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const cvText = cvToText(deepSanitize(cv));

    const systemPrompt = `Tu es un expert ATS et recruteur senior avec 15 ans d'expérience.
Tu analyses des CV et donnes un score objectif. Réponds UNIQUEMENT avec du JSON valide, aucun texte avant ou après.`;

    const userPrompt = `Analyse ce CV et retourne exactement ce JSON :
{
  "score": 74,
  "badge": "Bon",
  "breakdown": {
    "completude":  { "score": 80, "comment": "Conseil court" },
    "experience":  { "score": 70, "comment": "Conseil court" },
    "competences": { "score": 75, "comment": "Conseil court" },
    "lisibilite":  { "score": 85, "comment": "Conseil court" },
    "impact":      { "score": 65, "comment": "Conseil court" },
    "mots_cles":   { "score": 70, "comment": "Conseil court" }
  },
  "suggestions": ["Conseil 1","Conseil 2","Conseil 3"]
}

Badge : "Excellent" si ≥ 85, "Bon" si ≥ 70, "Moyen" si ≥ 55, "À améliorer" sinon.
Commentaires en français, 1 phrase max.

CV :
${cvText}`;

    const raw = await callAI([
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userPrompt }
    ], 700);

    let parsed;
    try {
      parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    } catch (e) {
      return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
    }

    if (typeof parsed.score !== 'number') {
      return res.status(500).json({ error: 'Score IA invalide. Réessayez.' });
    }

    // Score ne consomme pas de crédit (lecture seule)
    // mais on met à jour lastAiAt pour le cooldown pro
    if (req.user.plan === 'pro') {
      req.user.lastAiAt = new Date();
      await req.user.save({ validateBeforeSave: false });
    }

    res.json({ ...parsed, plan: req.user.plan });

  } catch (err) {
    console.error('AI score error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /ai/interview
   Réservé au plan Max
══════════════════════════════════════════════════════════════ */
router.post('/interview', aiLimiter, verifyToken, requireVerified, requirePlan(['max']), async (req, res) => {
  try {
    const { title, company, description } = req.body;

    if (!title || typeof title !== 'string' || title.trim().length < 2) {
      return res.status(400).json({ error: 'Titre du poste requis.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    // ── Cooldown 3 min ───────────────────────────────────────
    const user = req.user;
    const now  = new Date();
    if (user.lastInterviewAt) {
      const diff = now - new Date(user.lastInterviewAt);
      if (diff < ITV_COOLDOWN_MS) {
        const remainSec = Math.ceil((ITV_COOLDOWN_MS - diff) / 1000);
        return res.status(429).json({
          error:     `Attendez encore ${remainSec} seconde${remainSec > 1 ? 's' : ''} avant le prochain entretien IA.`,
          cooldown:  true,
          remainSec: remainSec
        });
      }
    }

    // ── Limite 15/jour ───────────────────────────────────────
    const resetDay = user.interviewDayReset ? new Date(user.interviewDayReset) : null;
    if (!resetDay || resetDay.toDateString() !== now.toDateString()) {
      user.interviewUsedToday = 0;
      user.interviewDayReset  = now;
    }
    if (user.interviewUsedToday >= ITV_DAY_LIMIT) {
      return res.status(429).json({
        error:      `Limite de ${ITV_DAY_LIMIT} entretiens IA atteinte pour aujourd'hui. Revenez demain.`,
        dailyLimit: true
      });
    }

    const safeTitle   = sanitizeForPrompt(title, 200);
    const safeCompany = sanitizeForPrompt(company, 200);
    const safeDesc    = sanitizeForPrompt(description, 3000);

    const prompt = `Tu es un expert RH et coach en entretien d'embauche.
Génère exactement 10 questions d'entretien pour le poste : "${safeTitle}"${safeCompany ? ` chez ${safeCompany}` : ''}.
${safeDesc ? `\nOffre :\n${safeDesc}\n` : ''}
Mélange : technique, comportemental, expérience.

Réponds UNIQUEMENT avec ce JSON :
{"questions":[{"q":"question","a":"réponse détaillée (3-5 phrases)","type":"technique|comportemental|experience"}]}`;

    const raw = await callAI([{ role: 'user', content: prompt }], 3000);

    let result;
    try {
      result = JSON.parse(raw.replace(/```json|```/g, '').trim());
    } catch (e) {
      return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
    }

    if (!result.questions || !Array.isArray(result.questions)) {
      return res.status(500).json({ error: 'Format de réponse IA invalide.' });
    }

    // ── Enregistrer quota + session ──────────────────────────
    user.lastInterviewAt    = now;
    user.interviewUsedToday = (user.interviewUsedToday || 0) + 1;

    if (!user.interviewSessions) user.interviewSessions = [];
    user.interviewSessions.unshift({
      title:     title.trim(),
      company:   (company || '').trim(),
      questions: result.questions,
      createdAt: now
    });
    if (user.interviewSessions.length > 20) user.interviewSessions.splice(20);

    await user.save({ validateBeforeSave: false });

    const session = user.interviewSessions[0];
    console.log(`  ✓ IA interview : ${req.user.email} (${result.questions.length} questions, ${user.interviewUsedToday}/${ITV_DAY_LIMIT} today)`);
    return res.json({ ok: true, questions: result.questions, sessionId: session._id, interviewUsedToday: user.interviewUsedToday, itvDayLimit: ITV_DAY_LIMIT });

  } catch (err) {
    console.error('AI interview error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   GET /ai/interview-sessions
   Retourne les sessions sauvegardées de l'utilisateur
══════════════════════════════════════════════════════════════ */
router.get('/interview-sessions', verifyToken, requireVerified, async (req, res) => {
  try {
    const sessions = (req.user.interviewSessions || []).map(s => ({
      id:        s._id,
      title:     s.title,
      company:   s.company,
      questions: s.questions,
      createdAt: s.createdAt
    }));
    return res.json({ ok: true, sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   DELETE /ai/interview-sessions/:id
══════════════════════════════════════════════════════════════ */
router.delete('/interview-sessions/:id', verifyToken, requireVerified, async (req, res) => {
  try {
    const user = req.user;
    const before = (user.interviewSessions || []).length;
    user.interviewSessions = (user.interviewSessions || []).filter(
      s => s._id.toString() !== req.params.id
    );
    if (user.interviewSessions.length === before) {
      return res.status(404).json({ error: 'Session introuvable.' });
    }
    await user.save({ validateBeforeSave: false });
    return res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
module.exports.cvToText = cvToText;
