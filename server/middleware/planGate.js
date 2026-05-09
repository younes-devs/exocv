/* ── middleware/planGate.js ── */
'use strict';

const PDF_COOLDOWN_MS     =  4 * 60 * 1000;        // 4 min  — tous les plans
const AI_FREE_COOLDOWN_MS = 24 * 60 * 60 * 1000;   // 24h    — free, par action
const AI_PRO_COOLDOWN_MS  =  3 * 60 * 1000;        // 3 min  — pro
const AI_MAX_COOLDOWN_MS  =  5 * 60 * 1000;        // 5 min  — max
const AI_DAY_LIMIT        = 15;                     // 15 IA/jour — pro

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
   checkExportCooldown
   → Plans free + pro : 1 export toutes les 4 min
     (PDF, JPG ou PNG — cooldown partagé via lastPdfAt)
   → Plan max : aucune restriction
══════════════════════════════════════════════ */
async function checkExportCooldown(req, res, next) {
  const user = req.user;
  if (!user) return res.status(401).json({ error: 'Non authentifié.' });

  // Max : pas de cooldown export
  if (user.plan === 'max') return next();

  const now      = Date.now();
  const last     = user.lastPdfAt ? new Date(user.lastPdfAt).getTime() : 0;
  const diff     = now - last;

  if (diff < PDF_COOLDOWN_MS) {
    const remainSec = Math.ceil((PDF_COOLDOWN_MS - diff) / 1000);
    return res.status(429).json({
      error:     `Attendez encore ${remainSec} seconde${remainSec > 1 ? 's' : ''} avant le prochain export.`,
      cooldown:  true,
      remainSec: remainSec
    });
  }

  next();
}

// Alias pour rétrocompatibilité
const checkPdfCooldown = checkExportCooldown;

/* ══════════════════════════════════════════════
   checkAiAccess(action)
   action : 'improve' | 'coverLetter' | 'score'
   Règles :
     free  → 1 fois toutes les 24h par action
     pro   → 15/jour + 3 min entre appels
     max   → 5 min entre appels
══════════════════════════════════════════════ */
function checkAiAccess(action) {
  return async function(req, res, next) {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Non authentifié.' });

    const now = new Date();

    // ── MAX : 5 min cooldown ─────────────────────────────────
    if (user.plan === 'max') {
      if (user.lastAiAt) {
        const diff = now - new Date(user.lastAiAt);
        if (diff < AI_MAX_COOLDOWN_MS) {
          const remainSec = Math.ceil((AI_MAX_COOLDOWN_MS - diff) / 1000);
          return res.status(429).json({
            error:     `Plan Max : attendez encore ${remainSec} seconde${remainSec > 1 ? 's' : ''} entre deux générations IA.`,
            cooldown:  true,
            remainSec: remainSec
          });
        }
      }
      return next();
    }

    // ── PRO : 3 min cooldown + 15/jour ───────────────────────
    if (user.plan === 'pro') {
      if (user.lastAiAt) {
        const diff = now - new Date(user.lastAiAt);
        if (diff < AI_PRO_COOLDOWN_MS) {
          const remainSec = Math.ceil((AI_PRO_COOLDOWN_MS - diff) / 1000);
          return res.status(429).json({
            error:     `Plan Pro : attendez encore ${remainSec} seconde${remainSec > 1 ? 's' : ''} entre deux générations IA.`,
            cooldown:  true,
            remainSec: remainSec
          });
        }
      }

      const resetDay = user.aiDayReset ? new Date(user.aiDayReset) : null;
      const isNewDay = !resetDay || resetDay.toDateString() !== now.toDateString();
      if (isNewDay) { user.aiUsedToday = 0; user.aiDayReset = now; }

      if (user.aiUsedToday >= AI_DAY_LIMIT) {
        return res.status(429).json({
          error:      `Plan Pro : limite de ${AI_DAY_LIMIT} générations IA atteinte pour aujourd'hui. Revenez demain ou passez au plan Max.`,
          dailyLimit: true,
          upgrade:    true
        });
      }

      req._proReset = isNewDay;
      return next();
    }

    // ── FREE : 1 gratuit toutes les 24h, puis crédits ($2/unité) ──
    const actionKey = action === 'coverLetter' ? 'lastCoverLetterAt'
                    : action === 'score'        ? 'lastScoreAt'
                    :                             'lastImproveAt';

    const lastUsed  = user[actionKey] ? new Date(user[actionKey]).getTime() : 0;
    const diff      = now - lastUsed;
    const in24h     = diff < AI_FREE_COOLDOWN_MS;

    // Gratuit disponible (24h écoulées)
    if (!in24h) return next();

    // Dans les 24h mais a des crédits
    if (user.aiCredits > 0) return next();

    // Dans les 24h, plus de crédits
    const remainMs  = AI_FREE_COOLDOWN_MS - diff;
    const remainH   = Math.floor(remainMs / (60 * 60 * 1000));
    const remainMin = Math.ceil((remainMs % (60 * 60 * 1000)) / (60 * 1000));
    const label = remainH > 0
      ? `${remainH}h${remainMin > 0 ? remainMin + 'min' : ''}`
      : `${remainMin} minute${remainMin > 1 ? 's' : ''}`;

    return res.status(429).json({
      error:     `Plan Gratuit : quota journalier atteint. Revenez dans ${label} ou achetez un crédit IA ($2).`,
      cooldown:  true,
      remainSec: Math.ceil(remainMs / 1000),
      upgrade:   true,
      noCredits: true
    });
  };
}

/* ══════════════════════════════════════════════
   commitAiUsage(user, action)
   À appeler APRÈS succès IA pour enregistrer la date
   action : 'improve' | 'coverLetter' | 'score'
══════════════════════════════════════════════ */
async function commitAiUsage(user, action) {
  const now = new Date();
  user.lastAiAt = now;

  if (user.plan === 'free') {
    const actionKey = action === 'coverLetter' ? 'lastCoverLetterAt'
                    : action === 'score'        ? 'lastScoreAt'
                    :                             'lastImproveAt';

    const lastUsed = user[actionKey] ? new Date(user[actionKey]).getTime() : 0;
    const in24h    = (now - lastUsed) < AI_FREE_COOLDOWN_MS;

    if (in24h && user.aiCredits > 0) {
      // Consomme un crédit (utilisation dans les 24h)
      user.aiCredits -= 1;
    } else {
      // Utilisation gratuite — on remet le compteur 24h
      user[actionKey] = now;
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

module.exports = { requirePlan, checkPdfCooldown, checkExportCooldown, checkAiAccess, commitAiUsage };
