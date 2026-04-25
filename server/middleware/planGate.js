/* ── middleware/planGate.js ── */
'use strict';

const PDF_COOLDOWN_MS = 10 * 60 * 1000;  // 10 min — plan free
const AI_COOLDOWN_MS  =  3 * 60 * 1000;  // 3 min  — plan pro
const AI_DAY_LIMIT    = 15;              // 15 IA/jour — plan pro

/* ══════════════════════════════════════════════
   requirePlan(plans)
   Usage : router.get('/route', requirePlan(['pro','max']), handler)
   → 403 si plan non autorisé
══════════════════════════════════════════════ */
function requirePlan(plans) {
  return function(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Non authentifié.' });
    if (!plans.includes(req.user.plan)) {
      const planLabel = { pro: 'Pro', max: 'Max' };
      const needed    = plans.map(p => planLabel[p] || p).join(' ou ');
      return res.status(403).json({
        error:   `Fonctionnalité réservée au plan ${needed}.`,
        upgrade: true,
        requiredPlan: plans[0]
      });
    }
    next();
  };
}

/* ══════════════════════════════════════════════
   checkPdfCooldown
   → Pour le plan free : 1 PDF toutes les 10 min
   → Pro/Max : pas de restriction
══════════════════════════════════════════════ */
async function checkPdfCooldown(req, res, next) {
  const user = req.user;
  if (!user) return res.status(401).json({ error: 'Non authentifié.' });

  // Pro et Max : pas de cooldown
  if (user.plan !== 'free') return next();

  const now  = Date.now();
  const last = user.lastPdfAt ? new Date(user.lastPdfAt).getTime() : 0;
  const diff = now - last;

  if (diff < PDF_COOLDOWN_MS) {
    const remainSec = Math.ceil((PDF_COOLDOWN_MS - diff) / 1000);
    const remainMin = Math.ceil(remainSec / 60);
    return res.status(429).json({
      error:     `Plan Gratuit : 1 export PDF toutes les 10 minutes. Attendez encore ${remainMin} minute${remainMin > 1 ? 's' : ''}.`,
      cooldown:  true,
      remainSec: remainSec,
      upgrade:   true
    });
  }

  next();
}

/* ══════════════════════════════════════════════
   checkAiAccess
   Règles :
     free  → 1 gratuit (firstAiUsed) puis aiCredits ($2/unité)
     pro   → 15/jour + 3 min entre appels
     max   → illimité
══════════════════════════════════════════════ */
async function checkAiAccess(req, res, next) {
  const user = req.user;
  if (!user) return res.status(401).json({ error: 'Non authentifié.' });

  const now = new Date();

  // ── MAX : aucune restriction ─────────────────────────────
  if (user.plan === 'max') return next();

  // ── PRO : 3 min cooldown + 15/jour ───────────────────────
  if (user.plan === 'pro') {
    // Cooldown 3 min
    if (user.lastAiAt) {
      const diff = now - new Date(user.lastAiAt);
      if (diff < AI_COOLDOWN_MS) {
        const remainSec = Math.ceil((AI_COOLDOWN_MS - diff) / 1000);
        return res.status(429).json({
          error:     `Plan Pro : attendez encore ${remainSec} seconde${remainSec > 1 ? 's' : ''} entre deux générations IA.`,
          cooldown:  true,
          remainSec: remainSec
        });
      }
    }

    // Reset compteur quotidien si nouveau jour
    const resetDay = user.aiDayReset ? new Date(user.aiDayReset) : null;
    const isNewDay = !resetDay ||
      resetDay.toDateString() !== now.toDateString();

    if (isNewDay) {
      user.aiUsedToday = 0;
      user.aiDayReset  = now;
    }

    // Limite 15/jour
    if (user.aiUsedToday >= AI_DAY_LIMIT) {
      return res.status(429).json({
        error:   `Plan Pro : limite de ${AI_DAY_LIMIT} générations IA atteinte pour aujourd'hui. Revenez demain ou passez au plan Max.`,
        dailyLimit: true,
        upgrade: true
      });
    }

    // Passer la main — le handler devra appeler commitAiUsage(user)
    req._proReset = isNewDay;
    return next();
  }

  // ── FREE : 1 gratuit, puis crédits ───────────────────────
  if (!user.firstAiUsed) {
    // Première IA gratuite
    return next();
  }

  if (user.aiCredits > 0) {
    // A des crédits achetés
    return next();
  }

  // Plus de crédits
  return res.status(403).json({
    error:   'Quota gratuit épuisé. Achetez un crédit IA ($2) ou abonnez-vous.',
    upgrade: true,
    noCredits: true
  });
}

/* ══════════════════════════════════════════════
   commitAiUsage(user)
   À appeler APRÈS succès IA pour décrémenter/incrémenter
══════════════════════════════════════════════ */
async function commitAiUsage(user) {
  const now = new Date();
  user.lastAiAt = now;

  if (user.plan === 'free') {
    if (!user.firstAiUsed) {
      user.firstAiUsed = true;
    } else if (user.aiCredits > 0) {
      user.aiCredits -= 1;
    }
    user.cvGenerated = (user.cvGenerated || 0) + 1;
  } else if (user.plan === 'pro') {
    user.aiUsedToday = (user.aiUsedToday || 0) + 1;
    user.cvGenerated = (user.cvGenerated || 0) + 1;
  } else if (user.plan === 'max') {
    user.cvGenerated = (user.cvGenerated || 0) + 1;
  }

  await user.save({ validateBeforeSave: false });
}

module.exports = { requirePlan, checkPdfCooldown, checkAiAccess, commitAiUsage };
