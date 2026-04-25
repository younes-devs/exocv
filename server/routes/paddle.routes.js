/* ── routes/paddle.routes.js ── */
'use strict';

const express         = require('express');
const { Paddle, Environment, EventName } = require('@paddle/paddle-node-sdk');
const { verifyToken } = require('../middleware/auth');
const User            = require('../models/User');

const router = express.Router();

const paddle = new Paddle(process.env.PADDLE_API_KEY, {
  environment: process.env.NODE_ENV === 'production'
    ? Environment.Production
    : Environment.Sandbox,
});

/* ══════════════════════════════════════════════════════════════
   Résolution des price IDs depuis les clés .env
══════════════════════════════════════════════════════════════ */
const PRICE_MAP = {
  PADDLE_PRICE_AI_CREDIT:   () => process.env.PADDLE_PRICE_AI_CREDIT,
  PADDLE_PRICE_PRO_MONTHLY: () => process.env.PADDLE_PRICE_PRO_MONTHLY,
  PADDLE_PRICE_PRO_ANNUAL:  () => process.env.PADDLE_PRICE_PRO_ANNUAL,
  PADDLE_PRICE_MAX_MONTHLY: () => process.env.PADDLE_PRICE_MAX_MONTHLY,
  PADDLE_PRICE_MAX_ANNUAL:  () => process.env.PADDLE_PRICE_MAX_ANNUAL,
};

function resolvePriceId(key) {
  const fn = PRICE_MAP[key];
  return fn ? fn() : key;
}

function inferPlanFromKey(key) {
  if (key === 'PADDLE_PRICE_AI_CREDIT')   return { plan: null, period: null, isCredit: true };
  if (key === 'PADDLE_PRICE_PRO_MONTHLY') return { plan: 'pro', period: 'monthly', isCredit: false };
  if (key === 'PADDLE_PRICE_PRO_ANNUAL')  return { plan: 'pro', period: 'annual',  isCredit: false };
  if (key === 'PADDLE_PRICE_MAX_MONTHLY') return { plan: 'max', period: 'monthly', isCredit: false };
  if (key === 'PADDLE_PRICE_MAX_ANNUAL')  return { plan: 'max', period: 'annual',  isCredit: false };
  return { plan: null, period: null, isCredit: false };
}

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

/* ══════════════════════════════════════════════════════════════
   POST /paddle/checkout
   Body : { priceId, successUrl?, cancelUrl? }
══════════════════════════════════════════════════════════════ */
router.post('/checkout', verifyToken, async (req, res) => {
  try {
    const user = req.user;
    const { priceId, successUrl, cancelUrl } = req.body;

    if (!process.env.PADDLE_API_KEY) {
      return res.status(503).json({ error: 'Paddle non configuré.' });
    }

    const resolvedPriceId = resolvePriceId(priceId);
    if (!resolvedPriceId) {
      return res.status(400).json({ error: 'Plan non configuré.' });
    }

    const safeSuccess = isSafeReturnUrl(successUrl)
      ? successUrl
      : `${process.env.FRONTEND_URL || ''}/app.html`;
    const safeCancel = isSafeReturnUrl(cancelUrl)
      ? cancelUrl
      : `${process.env.FRONTEND_URL || ''}/pricing.html`;

    const transaction = await paddle.transactions.create({
      items: [{ priceId: resolvedPriceId, quantity: 1 }],
      customer: user.paddleCustomerId
        ? { id: user.paddleCustomerId }
        : { email: user.email },
      customData: {
        userId:   user._id.toString(),
        priceKey: priceId,
      },
      checkout: {
        url: safeSuccess + '?checkout=ok',
      },
    });

    // Sauvegarder le paddleCustomerId si nouveau
    if (!user.paddleCustomerId && transaction.customerId) {
      user.paddleCustomerId = transaction.customerId;
      await user.save({ validateBeforeSave: false });
    }

    return res.json({
      ok:  true,
      url: transaction.checkout?.url || `https://buy.paddle.com/checkout/${transaction.id}`,
      transactionId: transaction.id,
    });

  } catch (err) {
    console.error('Paddle checkout error:', err.message);
    res.status(500).json({ error: 'Erreur lors de la création du paiement.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   POST /paddle/webhook
══════════════════════════════════════════════════════════════ */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const signature = req.headers['paddle-signature'];
  const secret    = process.env.PADDLE_WEBHOOK_SECRET;

  if (!secret) {
    console.warn('  ⚠ PADDLE_WEBHOOK_SECRET non configuré');
    return res.json({ received: true });
  }

  let event;
  try {
    event = paddle.webhooks.unmarshal(req.body.toString(), secret, signature);
  } catch (err) {
    console.error('  ✗ Webhook Paddle signature invalide :', err.message);
    return res.status(400).json({ error: 'Signature invalide.' });
  }

  console.log(`  → Paddle event : ${event.eventType}`);

  try {
    switch (event.eventType) {

      // ── Abonnement créé / mis à jour ─────────────────────────
      case EventName.SubscriptionCreated:
      case EventName.SubscriptionUpdated: {
        const sub = event.data;
        if (sub.status === 'active' || sub.status === 'trialing') {
          const user = await User.findOne({ paddleCustomerId: sub.customerId });
          if (!user) break;

          const priceId = sub.items?.[0]?.price?.id;
          let plan = 'pro';
          let period = 'monthly';

          if (priceId) {
            if (priceId === process.env.PADDLE_PRICE_MAX_MONTHLY ||
                priceId === process.env.PADDLE_PRICE_MAX_ANNUAL) {
              plan = 'max';
            }
            if (priceId === process.env.PADDLE_PRICE_PRO_ANNUAL ||
                priceId === process.env.PADDLE_PRICE_MAX_ANNUAL) {
              period = 'annual';
            }
          }

          user.plan                  = plan;
          user.planPeriod            = period;
          user.paddleSubscriptionId  = sub.id;
          user.planExpiresAt         = sub.currentBillingPeriod?.endsAt
            ? new Date(sub.currentBillingPeriod.endsAt)
            : null;
          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Plan ${plan} (${period}) activé : ${user.email}`);
        }
        break;
      }

      // ── Abonnement annulé ─────────────────────────────────────
      case EventName.SubscriptionCanceled: {
        const sub  = event.data;
        const user = await User.findOne({ paddleCustomerId: sub.customerId });
        if (user) {
          user.plan                 = 'free';
          user.planPeriod           = null;
          user.planExpiresAt        = null;
          user.paddleSubscriptionId = null;
          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Plan repassé à free : ${user.email}`);
        }
        break;
      }

      // ── Paiement one-time réussi (crédit IA) ──────────────────
      case EventName.TransactionCompleted: {
        const tx = event.data;
        // One-time uniquement (pas subscription)
        if (!tx.subscriptionId) {
          const user = await User.findOne({ paddleCustomerId: tx.customerId });
          if (user) {
            user.aiCredits = (user.aiCredits || 0) + 1;
            await user.save({ validateBeforeSave: false });
            console.log(`  ✓ Crédit IA +1 : ${user.email} (total: ${user.aiCredits})`);
          }
        }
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
   GET /paddle/portal
══════════════════════════════════════════════════════════════ */
router.get('/portal', verifyToken, async (req, res) => {
  try {
    if (!req.user.paddleCustomerId) {
      return res.status(400).json({ error: 'Aucun abonnement actif.' });
    }
    const portalBase = process.env.NODE_ENV === 'production'
      ? 'https://customer.paddle.com'
      : 'https://sandbox-customer.paddle.com';
    const url = `${portalBase}/?customer_id=${req.user.paddleCustomerId}`;
    return res.json({ ok: true, url });
  } catch (err) {
    console.error('Paddle portal error:', err.message);
    res.status(500).json({ error: 'Erreur lors de l\'ouverture du portail.' });
  }
});

/* ══════════════════════════════════════════════════════════════
   GET /paddle/status
══════════════════════════════════════════════════════════════ */
router.get('/status', verifyToken, async (req, res) => {
  const user = req.user;

  let pdfCooldownSec = 0;
  if (user.plan === 'free' && user.lastPdfAt) {
    const diff = Date.now() - new Date(user.lastPdfAt).getTime();
    const remaining = (10 * 60 * 1000) - diff;
    pdfCooldownSec = remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  let aiCooldownSec = 0;
  if (user.plan === 'pro' && user.lastAiAt) {
    const diff = Date.now() - new Date(user.lastAiAt).getTime();
    const remaining = (3 * 60 * 1000) - diff;
    aiCooldownSec = remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  let aiUsedToday = user.aiUsedToday || 0;
  if (user.aiDayReset && new Date(user.aiDayReset).toDateString() !== new Date().toDateString()) {
    aiUsedToday = 0;
  }

  res.json({
    plan:            user.plan,
    planPeriod:      user.planPeriod,
    planExpiresAt:   user.planExpiresAt,
    cvGenerated:     user.cvGenerated,
    aiCredits:       user.aiCredits,
    firstAiUsed:     user.firstAiUsed,
    aiUsedToday:     aiUsedToday,
    aiDayLimit:      15,
    canUseAI:        !user.firstAiUsed || user.aiCredits > 0 || user.plan !== 'free',
    canUseInterview: user.plan === 'max',
    canUseTracking:  user.plan === 'max',
    pdfCooldownSec:  pdfCooldownSec,
    aiCooldownSec:   aiCooldownSec,
    hasPaddle:       !!user.paddleCustomerId,
  });
});

module.exports = router;
