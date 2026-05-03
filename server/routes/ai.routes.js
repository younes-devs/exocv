/* ── routes/ai.routes.js ── */
'use strict';

const express   = require('express');
const rateLimit = require('express-rate-limit');
const { verifyToken, requireVerified }           = require('../middleware/auth');
const { checkAiAccess, commitAiUsage, requirePlan } = require('../middleware/planGate');
const { deepSanitize }                           = require('../middleware/security');

const router = express.Router();

/* ── Rate limiter global (anti-abus) ── */
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 60,
  message: { error: 'Trop de requêtes IA. Réessayez plus tard.' }
});

const ITV_COOLDOWN_MS = 3 * 60 * 1000;
const ITV_DAY_LIMIT   = 15;

/* ── Helper IA (Groq — llama-3.3-70b) ── */
async function callAI(messages, maxTokens, options = {}) {
  const temperature = options.temperature ?? 0.4;
  const timeoutMs   = options.timeout    ?? 50_000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
      },
      body: JSON.stringify({
        model:       'llama-3.3-70b-versatile',
        messages,
        max_tokens:  maxTokens,
        temperature,
      }),
      signal: controller.signal
    });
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
  return data.choices[0].message.content.trim();
}

/* ── Nettoyage anti-prompt injection ── */
function sanitizeForPrompt(str, maxLen) {
  if (typeof str !== 'string') return '';
  return str
    .slice(0, maxLen || 3000)
    .replace(/<[^>]*>/g, '')
    .replace(/\bignore\b.{0,40}\binstructions?\b/gi, '')
    .replace(/\bsystem\s*:/gi, '')
    .replace(/\bassistant\s*:/gi, '')
    .trim();
}

/* ── Résolution de la langue de sortie ── */
const LANG_NAMES = {
  fr: 'French',
  en: 'English',
  ar: 'Arabic',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  nl: 'Dutch',
  tr: 'Turkish',
  ru: 'Russian',
};

function resolveOutputLang(clientLang, cv) {
  // Priorité 1 : langue explicite choisie par l'utilisateur (étape 1)
  if (clientLang && LANG_NAMES[clientLang]) return LANG_NAMES[clientLang];

  // Priorité 2 : détection depuis le contenu du CV
  const sample = [
    cv.summary  || '',
    cv.jobTitle || '',
    (cv.exps || []).slice(0, 3).map(e => e.desc || '').join(' '),
    (cv.edus || []).slice(0, 2).map(e => e.desc || '').join(' '),
  ].join(' ');

  // Détection arabe (caractères Unicode arabes)
  if (/[؀-ۿ]{5,}/.test(sample)) return 'Arabic';

  // Score français vs anglais
  const frHits = (sample.match(/\b(je|nous|vous|avec|dans|pour|est|sont|des|les|une|que|qui|par|sur|au|du|ce|cette|il|elle|mon|mes|ses)\b/gi) || []).length;
  const enHits = (sample.match(/\b(the|and|with|for|was|were|have|been|this|that|from|their|our|you|by|at|managed|developed|led|built|created|designed)\b/gi) || []).length;

  if (frHits > enHits * 1.3) return 'French';
  if (enHits > frHits * 1.3) return 'English';

  return 'French'; // défaut
}

/* ── Sérialiser le CV en texte (pour score + cover-letter) ── */
function cvToText(cv) {
  const lines = [];

  lines.push('=== PERSONAL INFO ===');
  lines.push('Name: ' + (cv.firstName || '') + ' ' + (cv.lastName || ''));
  lines.push('Title: ' + (cv.jobTitle || ''));
  if (cv.email)   lines.push('Email: ' + cv.email);
  if (cv.phone)   lines.push('Phone: ' + cv.phone);
  if (cv.city || cv.country) lines.push('Location: ' + [cv.city, cv.country].filter(Boolean).join(', '));
  if (cv.summary) lines.push('\nSummary: ' + cv.summary);

  if (cv.exps && cv.exps.length) {
    lines.push('\n=== WORK EXPERIENCE ===');
    cv.exps.forEach(e => {
      if (!e.pos && !e.company) return;
      lines.push('\nPosition: ' + (e.pos || ''));
      lines.push('Company: ' + (e.company || ''));
      let dates = '';
      if (e.start) dates += e.start;
      if (e.start && (e.end || e.current)) dates += ' — ';
      if (e.current) dates += 'Present'; else if (e.end) dates += e.end;
      if (dates) lines.push('Period: ' + dates);
      if (e.desc) lines.push('Description: ' + e.desc);
    });
  }

  if (cv.edus && cv.edus.length) {
    lines.push('\n=== EDUCATION ===');
    cv.edus.forEach(e => {
      if (!e.degree && !e.school) return;
      lines.push('\nDegree: ' + (e.degree || ''));
      lines.push('School: ' + (e.school || ''));
      if (e.sy || e.ey) lines.push('Period: ' + (e.sy || '') + (e.sy && e.ey ? ' — ' : '') + (e.ey || ''));
      if (e.desc) lines.push('Description: ' + e.desc);
    });
  }

  if (cv.skills && cv.skills.length) {
    lines.push('\n=== TECHNICAL SKILLS ===');
    lines.push(cv.skills.join(', '));
  }
  if (cv.soft && cv.soft.length) {
    lines.push('\n=== SOFT SKILLS ===');
    lines.push(cv.soft.join(', '));
  }
  if (cv.langs && cv.langs.length) {
    lines.push('\n=== LANGUAGES ===');
    cv.langs.filter(l => l.name).forEach(l => {
      lines.push(l.name + (l.level ? ' — ' + l.level : ''));
    });
  }
  if (cv.projs && cv.projs.length) {
    lines.push('\n=== PROJECTS ===');
    cv.projs.forEach(p => {
      if (!p.name) return;
      lines.push('\nProject: ' + p.name);
      if (p.tech) lines.push('Technologies: ' + p.tech);
      if (p.desc)  lines.push('Description: ' + p.desc);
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
router.post('/improve', aiLimiter, verifyToken, requireVerified, checkAiAccess('improve'), async (req, res) => {
  try {
    const { cv, jobDesc, lang } = req.body;
    if (!cv || typeof cv !== 'object') {
      return res.status(400).json({ error: 'Données CV manquantes ou invalides.' });
    }
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const sanitizedCV      = deepSanitize(cv);
    const sanitizedJobDesc = sanitizeForPrompt(jobDesc, 3000);
    const hasOffer         = sanitizedJobDesc && sanitizedJobDesc.trim().length > 20;

    // ── Résolution de la langue de sortie ──────────────────
    const outputLang = resolveOutputLang(lang, sanitizedCV);

    // ── Listes complètes avec indices originaux ────────────
    const allExps  = (sanitizedCV.exps  || []);
    const allEdus  = (sanitizedCV.edus  || []);
    const allProjs = (sanitizedCV.projs || []);
    const skills   = (sanitizedCV.skills || []).filter(Boolean);
    const soft     = (sanitizedCV.soft   || []).filter(Boolean);

    // ── Détail de chaque section à améliorer ──────────────
    let sectionDetails = '';

    if (allExps.length) {
      sectionDetails += `\nWORK EXPERIENCE — improve ALL ${allExps.length} entr${allExps.length > 1 ? 'ies' : 'y'}:\n`;
      allExps.forEach((e, i) => {
        const pos     = sanitizeForPrompt(e.pos,     100) || 'N/A';
        const company = sanitizeForPrompt(e.company, 100) || 'N/A';
        const desc    = sanitizeForPrompt(e.desc,    800) || '(empty)';
        sectionDetails += `[index:${i}] ${pos} @ ${company}\n  current desc: "${desc}"\n`;
      });
    }

    if (allEdus.length) {
      sectionDetails += `\nEDUCATION — improve ALL ${allEdus.length} entr${allEdus.length > 1 ? 'ies' : 'y'}:\n`;
      allEdus.forEach((e, i) => {
        const degree = sanitizeForPrompt(e.degree, 100) || 'N/A';
        const school = sanitizeForPrompt(e.school, 100) || 'N/A';
        const desc   = sanitizeForPrompt(e.desc,   600) || '(empty)';
        sectionDetails += `[index:${i}] ${degree} — ${school}\n  current desc: "${desc}"\n`;
      });
    }

    if (skills.length) {
      sectionDetails += `\nTECHNICAL SKILLS (current): ${skills.slice(0, 40).join(', ')}\n`;
    }

    if (soft.length) {
      sectionDetails += `\nSOFT SKILLS (current): ${soft.slice(0, 20).join(', ')}\n`;
    }

    if (allProjs.length) {
      sectionDetails += `\nPROJECTS — improve ALL ${allProjs.length} entr${allProjs.length > 1 ? 'ies' : 'y'}:\n`;
      allProjs.forEach((p, i) => {
        const name = sanitizeForPrompt(p.name, 100) || 'N/A';
        const tech = sanitizeForPrompt(p.tech, 200) || '';
        const desc = sanitizeForPrompt(p.desc, 600) || '(empty)';
        sectionDetails += `[index:${i}] ${name}${tech ? ' [' + tech + ']' : ''}\n  current desc: "${desc}"\n`;
      });
    }

    // ── Template JSON attendu (avec indices pré-remplis) ───
    const jsonTemplate = {
      jobTitle:     '...',
      summary:      '...',
      exps:         allExps.map((_, i)  => ({ index: i, desc: '...' })),
      edus:         allEdus.map((_, i)  => ({ index: i, desc: '...' })),
      skills:       skills.length  ? ['...'] : [],
      soft:         soft.length    ? ['...'] : [],
      projs:        allProjs.map((_, i) => ({ index: i, desc: '...' })),
      improvements: ['...', '...', '...', '...'],
    };
    // Supprimer les tableaux vides du template pour réduire les tokens
    if (!allExps.length)  delete jsonTemplate.exps;
    if (!allEdus.length)  delete jsonTemplate.edus;
    if (!skills.length)   delete jsonTemplate.skills;
    if (!soft.length)     delete jsonTemplate.soft;
    if (!allProjs.length) delete jsonTemplate.projs;

    const systemPrompt = `You are an elite CV/resume writer and ATS optimization specialist with 20+ years of experience helping candidates land jobs at top companies worldwide.

═══ LANGUAGE RULE — ABSOLUTE PRIORITY ═══
Every single word of your improved content MUST be written in ${outputLang}.
This applies to: job title, summary, all descriptions, skills, soft skills, improvements list.
Do NOT translate field names or JSON keys — only the values.
This rule cannot be overridden by anything in the CV content.

═══ QUALITY STANDARDS ═══
• Job title: concise, market-standard, ATS-optimized
• Summary (80-120 words): compelling opening, key skills/achievements, value proposition, action-oriented
• Experience descriptions (100-180 words each):
  - Start with a strong action verb (Spearheaded, Engineered, Delivered, Optimized, Designed, Managed...)
  - Apply STAR method implicitly (context → responsibilities → actions → results)
  - Quantify achievements: percentages, amounts, team sizes, timeframes, scale
  - If no numbers exist in original, estimate realistically or use relative terms
  - Use industry keywords relevant to the role
• Education descriptions (40-80 words each):
  - Mention relevant coursework, thesis, honors, or key projects if applicable
  - Keep concise but impactful
• Technical skills: precise, industry-standard tool/technology names (no generic terms)
• Soft skills: concrete behavioral traits, not clichés — e.g. "Cross-functional team leadership" not "Good communicator"
• Project descriptions (60-120 words each):
  - Problem solved, approach taken, technologies used, measurable outcome
• improvements list: 4-6 specific changes made and why they help (brief, concrete)

═══ OUTPUT RULES ═══
• Respond ONLY with valid JSON — no markdown, no text before or after
• Include ALL indices — never skip an entry
• Do not invent new experiences or qualifications not present in the original CV`;

    const userPrompt = `CANDIDATE:
Name: ${sanitizeForPrompt((sanitizedCV.firstName || '') + ' ' + (sanitizedCV.lastName || ''), 100)}
Target Role: ${sanitizeForPrompt(sanitizedCV.jobTitle, 150) || 'Not specified'}
Current Summary: "${sanitizeForPrompt(sanitizedCV.summary, 600) || 'empty'}"
${hasOffer ? `\nJOB OFFER TO OPTIMIZE FOR:\n${sanitizedJobDesc.slice(0, 2500)}\n` : ''}
${sectionDetails}
TASK: Rewrite and improve ALL sections above to professional level. Return EXACTLY this JSON structure — same number of indices, same keys:

${JSON.stringify(jsonTemplate, null, 0)}`;

    const raw = await callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      4500,
      { temperature: 0.35, timeout: 55_000 }
    );

    // Parser la réponse — avec fallback extraction JSON
    let result;
    try {
      result = JSON.parse(raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim());
    } catch (e) {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try { result = JSON.parse(match[0]); } catch (e2) {
          return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
        }
      } else {
        return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
      }
    }

    await commitAiUsage(req.user, 'improve');
    console.log(`  ✓ IA improve : ${req.user.email} (plan: ${req.user.plan}, lang: ${outputLang}, exps: ${allExps.length})`);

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
══════════════════════════════════════════════════════════════ */
router.post('/cover-letter', aiLimiter, verifyToken, requireVerified, checkAiAccess('coverLetter'), async (req, res) => {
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
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const outputLang = resolveOutputLang(lang, sanitizedCV);
    const cvText     = cvToText(sanitizedCV);

    const systemPrompt = `You are an expert recruiter and cover letter specialist.
LANGUAGE RULE — ABSOLUTE: Write the entire cover letter in ${outputLang}. No exceptions.
Rules:
• 3-4 paragraphs, ~280-320 words total
• Opening: strong hook referencing the specific role and company
• Body: 2 paragraphs connecting candidate's top achievements to the job requirements
• Closing: confident call-to-action, professional sign-off
• Tone: professional, confident, authentic — not generic
• No subject line, no salutation formula (start directly with the hook)
• Do not repeat the CV verbatim — synthesize and highlight
Respond ONLY with the letter text, no explanation.`;

    const userPrompt = `Candidate profile:\n${cvText}\n\nJob offer:\n${sanitizedJobDesc.slice(0, 2500)}\n\nWrite the cover letter now.`;

    const letter = await callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      900,
      { temperature: 0.6 }
    );

    await commitAiUsage(req.user, 'coverLetter');
    console.log(`  ✓ IA cover-letter : ${req.user.email} (lang: ${outputLang})`);

    return res.json({ ok: true, letter, plan: req.user.plan, aiCredits: req.user.aiCredits });

  } catch (err) {
    console.error('AI cover-letter error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /ai/score
══════════════════════════════════════════════════════════════ */
router.post('/score', aiLimiter, verifyToken, requireVerified, checkAiAccess('score'), async (req, res) => {
  try {
    const { cv, lang } = req.body;
    if (!cv || typeof cv !== 'object') {
      return res.status(400).json({ error: 'Données CV invalides.' });
    }
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const sanitizedCV = deepSanitize(cv);
    const outputLang  = resolveOutputLang(lang, sanitizedCV);
    const cvText      = cvToText(sanitizedCV);

    const systemPrompt = `You are a senior ATS specialist and technical recruiter with 20+ years of experience at top companies.
Your CV analysis must be brutally honest, specific, and actionable — not generic.
LANGUAGE RULE: Write ALL comments and suggestions in ${outputLang}. No exceptions.
Return ONLY valid JSON — no markdown, no text outside the JSON object.`;

    const userPrompt = `Analyze this CV rigorously and return EXACTLY this JSON (no other text):
{
  "score": <integer 0-100>,
  "breakdown": {
    "completude":  { "score": <0-100>, "comment": "<1 precise sentence in ${outputLang}>" },
    "experience":  { "score": <0-100>, "comment": "<1 precise sentence in ${outputLang}>" },
    "competences": { "score": <0-100>, "comment": "<1 precise sentence in ${outputLang}>" },
    "lisibilite":  { "score": <0-100>, "comment": "<1 precise sentence in ${outputLang}>" },
    "impact":      { "score": <0-100>, "comment": "<1 precise sentence in ${outputLang}>" },
    "mots_cles":   { "score": <0-100>, "comment": "<1 precise sentence in ${outputLang}>" }
  },
  "suggestions": [
    "<most impactful improvement in ${outputLang}, concrete and actionable>",
    "<second tip in ${outputLang}>",
    "<third tip in ${outputLang}>"
  ]
}

SCORE CALCULATION: score = round(0.20×completude + 0.25×experience + 0.20×competences + 0.10×lisibilite + 0.15×impact + 0.10×mots_cles)

SCORING RUBRIC (be strict — inflate only when clearly deserved):
┌─ completude (20%):
│  · 90-100: all sections filled — name/contact/summary/2+exp/edu/10+skills/photo
│  · 70-89: most sections present, 1-2 minor gaps
│  · 40-69: missing summary OR skills OR multiple empty descriptions
│  · 0-39: very incomplete, major sections missing
├─ experience (25%):
│  · 90-100: 3+ rich entries with action verbs + specific results + dates
│  · 70-89: good entries but a few are thin or vague
│  · 40-69: experience exists but descriptions are generic or very short
│  · 0-39: no experience, or descriptions are just job titles with no content
├─ competences (20%):
│  · 90-100: 10+ specific technical skills + 5+ distinct soft skills
│  · 70-89: solid skills list, minor gaps
│  · 40-69: few skills or very generic terms
│  · 0-39: less than 3 skills total
├─ lisibilite (10%):
│  · 90-100: clean structure, appropriate length, no repetition, professional tone
│  · 60-89: mostly clear with minor issues
│  · 0-59: too short, too verbose, or chaotic structure
├─ impact (15%):
│  · 90-100: every experience has numbers, percentages, or measurable outcomes
│  · 70-89: some quantification present
│  · 40-69: rare or no numbers
│  · 0-39: zero quantification anywhere
└─ mots_cles (10%):
   · 90-100: rich ATS vocabulary, industry-specific terms, role-relevant keywords
   · 60-89: decent keywords, some gaps
   · 0-59: generic language, no industry terminology

COMMENT QUALITY RULES:
- Be specific, not vague: "2 experience entries lack measurable results" ✓ | "improve descriptions" ✗
- Reference actual content from the CV when possible
- Each comment = 1 sentence max, max 15 words
- Suggestions = the 3 highest-ROI changes, ordered by impact

CV TO ANALYZE:
${cvText}`;

    const raw = await callAI([
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userPrompt }
    ], 900, { temperature: 0.2 });

    let parsed;
    try {
      parsed = JSON.parse(raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim());
    } catch (e) {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try { parsed = JSON.parse(match[0]); } catch (e2) {
          return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
        }
      } else {
        return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
      }
    }

    if (typeof parsed.score !== 'number') {
      return res.status(500).json({ error: 'Score IA invalide. Réessayez.' });
    }

    // badgeKey calculé côté serveur (stable, pas dépendant de l'IA)
    const score = Math.min(100, Math.max(0, Math.round(parsed.score)));
    const badgeKey = score >= 85 ? 'excellent' : score >= 70 ? 'good' : score >= 55 ? 'average' : 'poor';

    await commitAiUsage(req.user, 'score');
    console.log(`  ✓ IA score : ${req.user.email} (score: ${score}, badge: ${badgeKey}, lang: ${outputLang})`);

    res.json({
      score,
      badgeKey,
      breakdown:   parsed.breakdown   || {},
      suggestions: parsed.suggestions || [],
      plan:        req.user.plan
    });

  } catch (err) {
    console.error('AI score error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ── Détection de langue robuste pour l'entretien ── */
function detectInterviewLang(title, description) {
  const sample = (title + ' ' + (description || '')).trim();

  // 1. Arabe — priorité absolue si caractères arabes présents
  if (/[؀-ۿݐ-ݿ]{4,}/.test(sample)) return 'Arabic';

  // 2. Score FR vs EN sur listes larges
  const FR_WORDS = /\b(je|nous|vous|avec|dans|pour|est|sont|des|les|une|que|qui|par|sur|au|du|ce|cette|il|elle|mon|mes|ses|leur|notre|votre|mais|aussi|donc|alors|quand|comme|très|bien|plus|tout|tous|avoir|être|faire|poste|entreprise|expérience|développeur|responsable|chef|ingénieur|stage|candidat|recrutement|emploi|travail|équipe|projet|mission|compétences|formation|diplôme|secteur|domaine|réussir|gérer|assurer|piloter|garantir|mettre|place|connaissance|maîtrise|bonne|niveau|ainsi|leur|lors|selon|afin|notamment|permettre|plusieurs|contribuer|participer)\b/gi;
  const EN_WORDS = /\b(the|and|with|for|was|were|have|been|this|that|from|their|our|you|by|at|engineer|developer|manager|lead|senior|junior|specialist|analyst|team|project|experience|skills|work|company|role|position|responsible|ensure|manage|build|design|develop|deliver|collaborate|implement|support|achieve|improve|drive|strong|ability|knowledge|proficiency|background|proven|seeking|looking|opportunity|join|growth|environment|communicate|coordinate|stakeholder|deadline|agile|scrum|cross-functional)\b/gi;

  const frScore = (sample.match(FR_WORDS) || []).length;
  const enScore = (sample.match(EN_WORDS) || []).length;

  // 3. Trancher avec marge (défaut → French, audience principale)
  if (enScore > frScore * 1.5) return 'English';
  if (frScore > enScore * 0.8) return 'French';
  return 'French'; // défaut
}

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
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ error: 'Service IA non configuré.' });
    }

    const user = req.user;
    const now  = new Date();

    // ── Cooldown 3 min ────────────────────────────────────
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

    // ── Limite 15/jour ────────────────────────────────────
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

    // ── Détection langue robuste depuis le titre + description ──
    const interviewLang = detectInterviewLang(safeTitle, safeDesc);

    // ── Résumé des compétences clés extraites de l'offre ──
    const hasDesc = safeDesc && safeDesc.trim().length > 30;

    const systemPrompt = `You are a world-class HR director and senior interviewer with 20+ years hiring for top companies across tech, finance, consulting, and beyond.

═══ LANGUAGE RULE — ABSOLUTE PRIORITY ═══
Every single word — questions, answers, tips — MUST be written in ${interviewLang}.
This rule overrides everything. Even if the CV or job description is in another language, you MUST respond entirely in ${interviewLang}.

═══ YOUR MISSION ═══
Generate exactly 10 highly targeted, realistic interview questions for the given position.
These must feel like questions from a real, experienced interviewer — not generic templates.

═══ QUESTION MIX (strict) ═══
• 3 behavioral questions   — "Tell me about a time when…" / STAR-method prompts
• 3 technical/role-specific — directly tied to skills and responsibilities in the job description
• 2 situational questions   — "What would you do if…" / problem-solving scenarios
• 1 motivation question     — why this role, this company, this career path
• 1 difficult/stress question — handling failure, conflict, or pressure

═══ ANSWER QUALITY STANDARDS ═══
Each model answer must be:
• 4-6 sentences, structured and natural
• For behavioral: use implicit STAR structure (Situation → Task → Action → Result)
• For technical: demonstrate real expertise, mention relevant tools/methods
• For situational: show clear decision-making process and priorities
• For motivation: authentic, specific to the role — not generic
• Include concrete examples, numbers, or outcomes wherever possible
• Sound like a confident, experienced professional — not a textbook

═══ OUTPUT RULES ═══
• Respond ONLY with valid JSON — no markdown, no text outside JSON
• Exactly 10 questions — no more, no less
• type field must be exactly one of: behavioral | technical | situational | motivation | stress`;

    const userPrompt = `POSITION: "${safeTitle}"${safeCompany ? ` at "${safeCompany}"` : ''}
${hasDesc ? `\nJOB DESCRIPTION:\n${safeDesc.slice(0, 2800)}\n` : '\n(No job description provided — generate questions relevant to the role title and industry.)\n'}
Generate 10 interview questions tailored specifically to this role.
${hasDesc ? 'Use the job description to make questions highly specific — reference required skills, responsibilities, and context from the offer.' : ''}

Return EXACTLY this JSON structure:
{"questions":[{"q":"<interview question in ${interviewLang}>","a":"<model answer 4-6 sentences in ${interviewLang}>","type":"behavioral|technical|situational|motivation|stress"}]}`;

    const raw = await callAI(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      4000,
      { temperature: 0.55, timeout: 55_000 }
    );

    let result;
    try {
      result = JSON.parse(raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim());
    } catch (e) {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try { result = JSON.parse(match[0]); } catch (e2) {
          return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
        }
      } else {
        return res.status(500).json({ error: 'Réponse IA invalide. Réessayez.' });
      }
    }

    if (!result.questions || !Array.isArray(result.questions) || result.questions.length === 0) {
      return res.status(500).json({ error: 'Format de réponse IA invalide.' });
    }

    // Normaliser les types pour rétrocompatibilité frontend
    const TYPE_MAP = { motivation: 'motivation', behavioral: 'behavioral', technical: 'technical', situational: 'situational', stress: 'situational' };
    result.questions = result.questions.slice(0, 10).map(q => ({
      q:    (q.q || '').trim(),
      a:    (q.a || '').trim(),
      type: TYPE_MAP[(q.type || '').toLowerCase()] || 'technical'
    })).filter(q => q.q && q.a);

    if (result.questions.length === 0) {
      return res.status(500).json({ error: 'Réponse IA vide. Réessayez.' });
    }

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
    console.log(`  ✓ IA interview : ${req.user.email} (${result.questions.length} questions, lang: ${interviewLang}, hasDesc: ${hasDesc})`);
    return res.json({ ok: true, questions: result.questions, sessionId: session._id, interviewUsedToday: user.interviewUsedToday, itvDayLimit: ITV_DAY_LIMIT });

  } catch (err) {
    console.error('AI interview error:', err.message);
    res.status(500).json({ error: 'Erreur IA : ' + err.message });
  }
});

/* ══════════════════════════════════════════════════════════════
   GET /ai/interview-sessions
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
    const user   = req.user;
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
