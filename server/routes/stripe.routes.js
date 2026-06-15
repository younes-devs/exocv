/* ── routes/stripe.routes.js ── */
'use strict';

const express         = require('express');
const stripe          = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { verifyToken } = require('../middleware/auth');
const User            = require('../models/User');

const router = express.Router();

/* ══════════════════════════════════════════════════════════════
   Résolution des price IDs depuis les clés .env
   Client envoie la clé symbolique → serveur résout le vrai ID
══════════════════════════════════════════════════════════════ */
const PRICE_MAP = {
  STRIPE_PRICE_AI_CREDIT:    () => process.env.STRIPE_PRICE_AI_CREDIT,    // $2 one-time
  STRIPE_PRICE_PRO_MONTHLY:  () => process.env.STRIPE_PRICE_PRO_MONTHLY,  // $7/mois
  STRIPE_PRICE_PRO_ANNUAL:   () => process.env.STRIPE_PRICE_PRO_ANNUAL,   // ~$4.97/mois ann.
  STRIPE_PRICE_MAX_MONTHLY:  () => process.env.STRIPE_PRICE_MAX_MONTHLY,  // $12/mois
  STRIPE_PRICE_MAX_ANNUAL:   () => process.env.STRIPE_PRICE_MAX_ANNUAL,   // ~$8.52/mois ann.
  // Compatibilité legacy
  STRIPE_PRICE_ONETIME:  () => process.env.STRIPE_PRICE_AI_CREDIT,
  STRIPE_PRICE_MONTHLY:  () => process.env.STRIPE_PRICE_PRO_MONTHLY,
  STRIPE_PRICE_YEARLY:   () => process.env.STRIPE_PRICE_PRO_ANNUAL,
};

function resolvePriceId(key) {
  const fn = PRICE_MAP[key];
  return fn ? fn() : key; // si c'est déjà un vrai ID, le renvoyer tel quel
}

/* Déduire le plan et la période depuis le priceId symbolique */
function inferPlanFromKey(key) {
  if (key === 'STRIPE_PRICE_AI_CREDIT' || key === 'STRIPE_PRICE_ONETIME') {
    return { plan: null, period: null, isCredit: true };
  }
  if (key === 'STRIPE_PRICE_PRO_MONTHLY')  return { plan: 'pro',  period: 'monthly',  isCredit: false };
  if (key === 'STRIPE_PRICE_PRO_ANNUAL')   return { plan: 'pro',  period: 'annual',   isCredit: false };
  if (key === 'STRIPE_PRICE_MAX_MONTHLY')  return { plan: 'max',  period: 'monthly',  isCredit: false };
  if (key === 'STRIPE_PRICE_MAX_ANNUAL')   return { plan: 'max',  period: 'annual',   isCredit: false };
  if (key === 'STRIPE_PRICE_MONTHLY')      return { plan: 'pro',  period: 'monthly',  isCredit: false };
  if (key === 'STRIPE_PRICE_YEARLY')       return { plan: 'pro',  period: 'annual',   isCredit: false };
  return { plan: null, period: null, isCredit: false };
}

/* ══════════════════════════════════════════════════════════════
   POST /stripe/checkout
   Body : { priceId, successUrl?, cancelUrl? }
══════════════════════════════════════════════════════════════ */
/* Valide qu'une URL vient bien du frontend autorisé */
function isSafeReturnUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed  = new URL(url);
    const allowed = process.env.FRONTEND_URL
      ? new URL(process.env.FRONTEND_URL).origin
      : null;
    const localOrigins = ['http://localhost', 'http://127.0.0.1'];
    const origin = parsed.origin;
    if (allowed && origin === allowed) return true;
    if (localOrigins.some(o => origin.startsWith(o))) return true;
    return false;
  } catch { return false; }
}

router.post('/checkout', verifyToken, async (req, res) => {
  try {
    const user = req.user;
    const { priceId, successUrl, cancelUrl } = req.body;

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({ error: 'Stripe non configuré.' });
    }

    const resolvedPriceId = resolvePriceId(priceId);
    if (!resolvedPriceId) {
      return res.status(400).json({ error: 'Plan non configuré.' });
    }

    // Valider les URLs de retour (anti open-redirect)
    const safeSuccess = isSafeReturnUrl(successUrl)
      ? successUrl
      : `${process.env.FRONTEND_URL || ''}/app.html`;
    const safeCancel = isSafeReturnUrl(cancelUrl)
      ? cancelUrl
      : `${process.env.FRONTEND_URL || ''}/pricing.html`;

    const { isCredit } = inferPlanFromKey(priceId);
    const isOneTime = isCredit ||
      resolvedPriceId === process.env.STRIPE_PRICE_AI_CREDIT ||
      resolvedPriceId === process.env.STRIPE_PRICE_ONETIME;

    // Créer ou récupérer le customer Stripe
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email:    user.email,
        metadata: { userId: user._id.toString() }
      });
      customerId = customer.id;
      user.stripeCustomerId = customerId;
      await user.save({ validateBeforeSave: false });
    }

    const session = await stripe.checkout.sessions.create({
      customer:             customerId,
      payment_method_types: ['card'],
      line_items: [{ price: resolvedPriceId, quantity: 1 }],
      mode:        isOneTime ? 'payment' : 'subscription',
      success_url: safeSuccess + '?checkout=ok&session_id={CHECKOUT_SESSION_ID}',
      cancel_url:  safeCancel,
      metadata: {
        userId:   user._id.toString(),
        priceKey: priceId
      }
    });

    return res.json({ ok: true, url: session.url, sessionId: session.id });

  } catch (err) {
    console.error('Stripe checkout error:', err.message);
    res.status(500).json({ error: 'Erreur lors de la création du paiement.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /stripe/webhook
══════════════════════════════════════════════════════════════ */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig    = req.headers['stripe-signature'];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    console.warn('  ⚠ STRIPE_WEBHOOK_SECRET non configuré');
    return res.json({ received: true });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, secret);
  } catch (err) {
    console.error('  ✗ Webhook signature invalide :', err.message);
    return res.status(400).json({ error: 'Signature invalide.' });
  }

  console.log(`  → Stripe event : ${event.type}`);

  try {
    switch (event.type) {

      // ── Abonnement activé / renouvelé ────────────────────────
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub  = event.data.object;
        if (sub.status === 'active' || sub.status === 'trialing') {
          const user = await User.findOne({ stripeCustomerId: sub.customer });
          if (!user) break;

          // Identifier le plan depuis les items
          const priceId = sub.items?.data?.[0]?.price?.id;
          let plan = 'pro'; // fallback legacy
          let period = 'monthly';

          if (priceId) {
            if (priceId === process.env.STRIPE_PRICE_MAX_MONTHLY ||
                priceId === process.env.STRIPE_PRICE_MAX_ANNUAL) {
              plan = 'max';
            } else if (priceId === process.env.STRIPE_PRICE_PRO_MONTHLY ||
                       priceId === process.env.STRIPE_PRICE_PRO_ANNUAL ||
                       priceId === process.env.STRIPE_PRICE_MONTHLY) {
              plan = 'pro';
            }
            if (priceId === process.env.STRIPE_PRICE_PRO_ANNUAL ||
                priceId === process.env.STRIPE_PRICE_MAX_ANNUAL ||
                priceId === process.env.STRIPE_PRICE_YEARLY) {
              period = 'annual';
            }
          }

          user.plan                 = plan;
          user.planPeriod           = period;
          user.stripeSubscriptionId = sub.id;
          user.planExpiresAt        = new Date(sub.current_period_end * 1000);
          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Plan ${plan} (${period}) activé : ${user.email}`);
        }
        break;
      }

      // ── Abonnement annulé / expiré ────────────────────────────
      case 'customer.subscription.deleted': {
        const sub  = event.data.object;
        const user = await User.findOne({ stripeCustomerId: sub.customer });
        if (user) {
          user.plan                 = 'free';
          user.planPeriod           = null;
          user.planExpiresAt        = null;
          user.stripeSubscriptionId = null;
          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Plan repassé à free : ${user.email}`);
        }
        break;
      }

      // ── Paiement one-time réussi (crédit IA $2) ───────────────
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.mode === 'payment') {
          const user = await User.findOne({ stripeCustomerId: session.customer });
          if (user) {
            // Ajouter 1 crédit IA
            user.aiCredits = (user.aiCredits || 0) + 1;
            await user.save({ validateBeforeSave: false });
            console.log(`  ✓ Crédit IA +1 : ${user.email} (total: ${user.aiCredits})`);
          }
        }
        break;
      }

      // ── Paiement abonnement échoué ────────────────────────────
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        console.warn(`  ⚠ Paiement échoué pour : ${invoice.customer}`);
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error('  ✗ Webhook handler error :', err.message);
    return res.status(500).json({ error: 'Erreur traitement webhook.' });
  }

  res.json({ received: true });
});

/* ══════════════════════════════════════════════════════════════
   GET /stripe/portal
══════════════════════════════════════════════════════════════ */
router.get('/portal', verifyToken, async (req, res) => {
  try {
    if (!req.user.stripeCustomerId) {
      return res.status(400).json({ error: 'Aucun abonnement actif.' });
    }
    const session = await stripe.billingPortal.sessions.create({
      customer:   req.user.stripeCustomerId,
      return_url: process.env.FRONTEND_URL + '/dashboard.html'
    });
    return res.json({ ok: true, url: session.url });
  } catch (err) {
    console.error('Stripe portal error:', err.message);
    res.status(500).json({ error: 'Erreur lors de l\'ouverture du portail.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   GET /stripe/status
   → Statut complet du plan utilisateur
══════════════════════════════════════════════════════════════ */
router.get('/status', verifyToken, async (req, res) => {
  const user = req.user;

  // Cooldown export restant, partage entre PDF/JPG/PNG et tous les plans.
  let pdfCooldownSec = 0;
  if (user.lastPdfAt) {
    const diff = Date.now() - new Date(user.lastPdfAt).getTime();
    const remaining = (4 * 60 * 1000) - diff;
    pdfCooldownSec = remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  // Cooldown IA restant (pro)
  let aiCooldownSec = 0;
  if (user.plan === 'pro' && user.lastAiAt) {
    const diff = Date.now() - new Date(user.lastAiAt).getTime();
    const remaining = (3 * 60 * 1000) - diff;
    aiCooldownSec = remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  // Reset compteur quotidien si nouveau jour
  let aiUsedToday = user.aiUsedToday || 0;
  if (user.aiDayReset && new Date(user.aiDayReset).toDateString() !== new Date().toDateString()) {
    aiUsedToday = 0;
  }

  res.json({
    plan:           user.plan,
    planPeriod:     user.planPeriod,
    planExpiresAt:  user.planExpiresAt,
    cvGenerated:    user.cvGenerated,
    aiCredits:      user.aiCredits,
    firstAiUsed:    user.firstAiUsed,
    aiUsedToday:    aiUsedToday,
    aiDayLimit:     15,
    canUseAI:       !user.firstAiUsed || user.aiCredits > 0 || user.plan !== 'free',
    canUseInterview: user.plan === 'max',
    canUseTracking:  user.plan === 'max',
    pdfCooldownSec:  pdfCooldownSec,
    aiCooldownSec:   aiCooldownSec,
    hasStripe:       !!user.stripeCustomerId
  });
});

module.exports = router;
