/* ── routes/lemonsqueezy.routes.js ── */
'use strict';

const express  = require('express');
const crypto   = require('crypto');
const mongoose = require('mongoose');
const { verifyToken } = require('../middleware/auth');
const User     = require('../models/User');

const router = express.Router();

const LS_API = 'https://api.lemonsqueezy.com/v1';

function lsHeaders() {
  return {
    'Accept':        'application/vnd.api+json',
    'Content-Type':  'application/vnd.api+json',
    'Authorization': `Bearer ${process.env.LS_API_KEY}`,
  };
}

/* ════════════════════════════════════════════════════════════════
   Résolution des variant IDs depuis les variables .env
════════════════════════════════════════════════════════════════ */
const VARIANT_MAP = {
  LS_VARIANT_AI_CREDIT:   () => process.env.LS_VARIANT_AI_CREDIT,
  LS_VARIANT_PRO_MONTHLY: () => process.env.LS_VARIANT_PRO_MONTHLY,
  LS_VARIANT_PRO_ANNUAL:  () => process.env.LS_VARIANT_PRO_ANNUAL,
  LS_VARIANT_MAX_MONTHLY: () => process.env.LS_VARIANT_MAX_MONTHLY,
  LS_VARIANT_MAX_ANNUAL:  () => process.env.LS_VARIANT_MAX_ANNUAL,
};

/* Buy links permanents (Apple Pay garanti) — optionnels, fallback sur API checkout */
const BUY_LINK_MAP = {
  LS_VARIANT_AI_CREDIT:   () => process.env.LS_BUY_LINK_AI_CREDIT,
  LS_VARIANT_PRO_MONTHLY: () => process.env.LS_BUY_LINK_PRO_MONTHLY,
  LS_VARIANT_PRO_ANNUAL:  () => process.env.LS_BUY_LINK_PRO_ANNUAL,
  LS_VARIANT_MAX_MONTHLY: () => process.env.LS_BUY_LINK_MAX_MONTHLY,
  LS_VARIANT_MAX_ANNUAL:  () => process.env.LS_BUY_LINK_MAX_ANNUAL,
};

function resolveBuyLink(key, email, userId, priceKey, successUrl) {
  const fn = BUY_LINK_MAP[key];
  const base = fn ? fn() : null;
  if (!base) return null;
  try {
    const url = new URL(base);
    if (email)      url.searchParams.set('checkout[email]',             email);
    if (userId)     url.searchParams.set('checkout[custom][user_id]',   userId);
    if (priceKey)   url.searchParams.set('checkout[custom][price_key]', priceKey);
    if (successUrl) url.searchParams.set('checkout[redirect_url]',      successUrl);
    return url.toString();
  } catch { return null; }
}

const VALID_PLANS = ['free', 'pro', 'max'];

function resolveVariantId(key) {
  const fn = VARIANT_MAP[key];
  return fn ? fn() : null;
}

function inferPlanFromKey(key) {
  if (key === 'LS_VARIANT_AI_CREDIT')   return { plan: null,  period: null,      isCredit: true  };
  if (key === 'LS_VARIANT_PRO_MONTHLY') return { plan: 'pro', period: 'monthly', isCredit: false };
  if (key === 'LS_VARIANT_PRO_ANNUAL')  return { plan: 'pro', period: 'annual',  isCredit: false };
  if (key === 'LS_VARIANT_MAX_MONTHLY') return { plan: 'max', period: 'monthly', isCredit: false };
  if (key === 'LS_VARIANT_MAX_ANNUAL')  return { plan: 'max', period: 'annual',  isCredit: false };
  return { plan: null, period: null, isCredit: false };
}

/* FIX A3 — inférer le plan depuis un variant_id numérique (subscription_updated) */
function inferPlanFromVariantId(variantId) {
  if (!variantId) return null;
  const id = String(variantId);
  if (process.env.LS_VARIANT_PRO_MONTHLY && id === String(process.env.LS_VARIANT_PRO_MONTHLY))
    return { plan: 'pro', period: 'monthly' };
  if (process.env.LS_VARIANT_PRO_ANNUAL  && id === String(process.env.LS_VARIANT_PRO_ANNUAL))
    return { plan: 'pro', period: 'annual'  };
  if (process.env.LS_VARIANT_MAX_MONTHLY && id === String(process.env.LS_VARIANT_MAX_MONTHLY))
    return { plan: 'max', period: 'monthly' };
  if (process.env.LS_VARIANT_MAX_ANNUAL  && id === String(process.env.LS_VARIANT_MAX_ANNUAL))
    return { plan: 'max', period: 'annual'  };
  return null;
}

/* FIX A6 — valider un ObjectId MongoDB avant findById */
function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

/* FIX E2 — valider le plan avant d'écrire en DB */
function safeSetPlan(user, plan, period) {
  if (!VALID_PLANS.includes(plan)) {
    console.error(`  ✗ Plan invalide refusé : "${plan}"`);
    return false;
  }
  user.plan       = plan;
  user.planPeriod = period || null;
  return true;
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

/* ════════════════════════════════════════════════════════════════
   POST /lemonsqueezy/checkout
════════════════════════════════════════════════════════════════ */
router.post('/checkout', verifyToken, async (req, res) => {
  try {
    const user = req.user;
    const { priceId, successUrl, cancelUrl } = req.body;

    if (!process.env.LS_API_KEY || !process.env.LS_STORE_ID) {
      return res.status(503).json({ error: 'Lemon Squeezy non configuré.' });
    }

    const variantId = resolveVariantId(priceId);
    if (!variantId) {
      return res.status(400).json({ error: 'Plan non configuré.' });
    }

    const safeSuccess = isSafeReturnUrl(successUrl)
      ? successUrl + (successUrl.includes('?') ? '&' : '?') + 'checkout=ok'
      : `${process.env.FRONTEND_URL || ''}/ai-cv-builder.html?checkout=ok`;

    const rawCancel = isSafeReturnUrl(cancelUrl) ? cancelUrl : `${process.env.FRONTEND_URL || ''}/pricing.html`;
    const safeCancel = rawCancel + (rawCancel.includes('?') ? '&' : '?') + 'checkout=cancelled';

    // ── Priorité 1 : buy link permanent (Apple Pay garanti sur Safari/iPhone) ──
    const buyLinkUrl = resolveBuyLink(priceId, user.email, user._id.toString(), priceId, safeSuccess);
    if (buyLinkUrl) {
      console.log(`  ✓ LS buy link pour ${user.email} (${priceId}) [Apple Pay compatible]`);
      return res.json({ ok: true, url: buyLinkUrl });
    }

    // ── Fallback : checkout session via API ───────────────────────────────────
    const payload = {
      data: {
        type: 'checkouts',
        attributes: {
          checkout_options: {
            embed:        false,
            logo:         true,
            button_color: '#c8922a',
          },
          checkout_data: {
            email:  user.email,
            custom: {
              user_id:   user._id.toString(),
              price_key: priceId,
            },
          },
          product_options: {
            redirect_url:           safeSuccess,
            receipt_button_text:    'Accéder à ExoCV',
            receipt_thank_you_note: 'Merci pour votre confiance — votre plan est actif.',
            enabled_variants:       [Number(variantId)],
          },
          expires_at: null,
        },
        relationships: {
          store:   { data: { type: 'stores',   id: String(process.env.LS_STORE_ID) } },
          variant: { data: { type: 'variants', id: String(variantId) } },
        },
      },
    };

    const response = await fetch(`${LS_API}/checkouts`, {
      method:  'POST',
      headers: lsHeaders(),
      body:    JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('  ✗ LS checkout error:', JSON.stringify(data));
      return res.status(500).json({ error: 'Erreur lors de la création du paiement.' });
    }

    const checkoutUrl = data?.data?.attributes?.url;
    if (!checkoutUrl) {
      return res.status(500).json({ error: 'URL de paiement introuvable.' });
    }

    console.log(`  ✓ LS checkout créé pour ${user.email} (${priceId}) [session API]`);
    return res.json({ ok: true, url: checkoutUrl });

  } catch (err) {
    console.error('  ✗ LS checkout exception:', err.message);
    res.status(500).json({ error: 'Erreur lors de la création du paiement.' });
  }
});

/* ════════════════════════════════════════════════════════════════
   GET /lemonsqueezy/portal
════════════════════════════════════════════════════════════════ */
router.get('/portal', verifyToken, async (req, res) => {
  try {
    const user = req.user;

    if (!user.lsSubscriptionId && !user.lsCustomerId) {
      return res.status(400).json({ error: 'Aucun abonnement actif.' });
    }

    if (user.lsSubscriptionId) {
      try {
        const response = await fetch(
          `${LS_API}/subscriptions/${user.lsSubscriptionId}`,
          { headers: lsHeaders() }
        );
        if (response.ok) {
          const data = await response.json();
          const portalUrl = data?.data?.attributes?.urls?.customer_portal;
          if (portalUrl) return res.json({ ok: true, url: portalUrl });
        }
      } catch (err) {
        console.warn('  ⚠ LS subscription fetch failed:', err.message);
      }
    }

    return res.json({ ok: true, url: 'https://app.lemonsqueezy.com/my-orders' });

  } catch (err) {
    console.error('  ✗ LS portal error:', err.message);
    res.status(500).json({ error: 'Erreur portail.' });
  }
});

/* ════════════════════════════════════════════════════════════════
   POST /lemonsqueezy/webhook
   Note : express.raw() est déjà enregistré globalement dans server.js
   AVANT express.json() — ne pas le re-déclarer ici (D4).
════════════════════════════════════════════════════════════════ */
router.post('/webhook', async (req, res) => {
  const secret    = process.env.LS_WEBHOOK_SECRET;
  const signature = req.headers['x-signature'];

  // FIX A1 : retourner 500 si secret manquant → LS retentera le webhook
  if (!secret) {
    console.error('  ✗ LS_WEBHOOK_SECRET non configuré — webhook refusé (500)');
    return res.status(500).json({ error: 'Webhook secret manquant côté serveur.' });
  }

  if (!signature) {
    return res.status(400).json({ error: 'Signature manquante.' });
  }

  // FIX A2 : vérification robuste (timingSafeEqual lève si longueurs différentes)
  const expected = crypto
    .createHmac('sha256', secret)
    .update(req.body)
    .digest('hex');
  try {
    const sigBuf = Buffer.from(signature, 'hex');
    const expBuf = Buffer.from(expected,   'hex');
    if (sigBuf.length !== expBuf.length ||
        !crypto.timingSafeEqual(sigBuf, expBuf)) {
      console.error('  ✗ LS webhook signature invalide');
      return res.status(400).json({ error: 'Signature invalide.' });
    }
  } catch {
    return res.status(400).json({ error: 'Signature invalide.' });
  }

  let event;
  try {
    event = JSON.parse(req.body.toString());
  } catch {
    return res.status(400).json({ error: 'Body invalide.' });
  }

  const eventName = event.meta?.event_name;
  const userId    = event.meta?.custom_data?.user_id;
  const priceKey  = event.meta?.custom_data?.price_key;

  console.log(`  → LS event : ${eventName} | user: ${userId || '?'} | key: ${priceKey || '?'}`);

  /* FIX A6 : helper pour trouver l'utilisateur de façon sécurisée */
  async function findUser(sub) {
    // Priorité 1 : par customer_id LS (plus fiable)
    if (sub?.customer_id) {
      const u = await User.findOne({ lsCustomerId: String(sub.customer_id) });
      if (u) return u;
    }
    // Priorité 2 : par userId custom_data (valider ObjectId avant)
    if (userId && isValidObjectId(userId)) {
      return await User.findById(userId).select('+lsProcessedOrderIds');
    }
    return null;
  }

  try {
    switch (eventName) {

      /* ── subscription_created ──────────────────────────────── */
      case 'subscription_created': {
        const sub = event.data?.attributes;
        if (!isValidObjectId(userId)) { console.warn('  ⚠ userId invalide:', userId); break; }

        const user = await User.findById(userId);
        if (!user) { console.warn('  ⚠ User introuvable:', userId); break; }

        const { plan, period } = inferPlanFromKey(priceKey || '');
        if (!plan || !safeSetPlan(user, plan, period || 'monthly')) break;

        user.lsSubscriptionId = String(event.data?.id || '');
        user.lsCustomerId     = sub?.customer_id ? String(sub.customer_id) : user.lsCustomerId;
        user.planExpiresAt    = sub?.renews_at ? new Date(sub.renews_at) : null;
        await user.save({ validateBeforeSave: false });
        console.log(`  ✓ Plan ${plan}/${period} activé : ${user.email}`);
        break;
      }

      /* ── subscription_updated ──────────────────────────────── */
      case 'subscription_updated': {
        const sub  = event.data?.attributes;
        const user = await findUser(sub);
        if (!user) { console.warn('  ⚠ User introuvable pour subscription_updated'); break; }

        const status = sub?.status;
        if (status === 'active') {
          user.planExpiresAt = sub.renews_at ? new Date(sub.renews_at) : null;

          // FIX A3 : réactivation — restaurer le plan si l'user est repassé à free
          if (user.plan === 'free') {
            const variantId = sub?.variant_id || sub?.first_subscription_item?.variant_id;
            const inferred  = inferPlanFromVariantId(variantId);
            if (inferred && safeSetPlan(user, inferred.plan, inferred.period)) {
              console.log(`  ✓ Plan réactivé ${inferred.plan}/${inferred.period} : ${user.email}`);
            }
          }
          // Mettre à jour le subscription ID si absent (après réactivation)
          if (!user.lsSubscriptionId && event.data?.id) {
            user.lsSubscriptionId = String(event.data.id);
          }

          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Abonnement renouvelé : ${user.email} (plan: ${user.plan}, expire: ${user.planExpiresAt})`);

        } else if (status === 'expired' || status === 'cancelled' || status === 'unpaid') {
          if (!safeSetPlan(user, 'free', null)) break;
          user.planExpiresAt    = null;
          user.lsSubscriptionId = null;
          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Plan → free (status ${status}) : ${user.email}`);
        }
        break;
      }

      /* ── subscription_cancelled / subscription_expired ──────── */
      case 'subscription_cancelled':
      case 'subscription_expired': {
        const sub  = event.data?.attributes;
        const user = await findUser(sub);
        if (!user) break;

        if (!safeSetPlan(user, 'free', null)) break;
        user.planExpiresAt    = null;
        user.lsSubscriptionId = null;
        await user.save({ validateBeforeSave: false });
        console.log(`  ✓ Plan → free (${eventName}) : ${user.email}`);
        break;
      }

      /* ── order_created (crédit IA $2, paiement unique) ──────── */
      case 'order_created': {
        const order = event.data?.attributes;
        if (order?.status !== 'paid') break;

        const { isCredit } = inferPlanFromKey(priceKey || '');
        if (!isCredit) break;

        if (!isValidObjectId(userId)) { console.warn('  ⚠ userId invalide pour order_created'); break; }
        const user = await User.findById(userId).select('+lsProcessedOrderIds');
        if (!user) break;

        // FIX A5 : idempotency — ignorer si ordre déjà traité
        const orderId = String(event.data?.id || '');
        if (orderId && (user.lsProcessedOrderIds || []).includes(orderId)) {
          console.log(`  ℹ Ordre LS ${orderId} déjà traité — ignoré (idempotency)`);
          break;
        }

        user.aiCredits    = (user.aiCredits || 0) + 1;
        user.lsCustomerId = order?.customer_id
          ? String(order.customer_id)
          : user.lsCustomerId;

        // Mémoriser l'ordre (garder les 20 derniers)
        if (orderId) {
          const processed = user.lsProcessedOrderIds || [];
          processed.push(orderId);
          if (processed.length > 20) processed.splice(0, processed.length - 20);
          user.lsProcessedOrderIds = processed;
        }

        await user.save({ validateBeforeSave: false });
        console.log(`  ✓ Crédit IA +1 : ${user.email} (total: ${user.aiCredits})`);
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error('  ✗ LS webhook handler error:', err.message);
    return res.status(500).json({ error: 'Erreur traitement webhook.' });
  }

  res.json({ received: true });
});

/* ════════════════════════════════════════════════════════════════
   GET /lemonsqueezy/status
════════════════════════════════════════════════════════════════ */
router.get('/status', verifyToken, async (req, res) => {
  const user = req.user;

  // FIX B3 : cooldown PDF = 10 min, free seulement (aligné avec User.js et planGate)
  let pdfCooldownSec = 0;
  if (user.plan === 'free' && user.lastPdfAt) {
    const diff     = Date.now() - new Date(user.lastPdfAt).getTime();
    const remaining = (10 * 60 * 1000) - diff;
    pdfCooldownSec  = remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  let aiCooldownSec = 0;
  if (user.plan === 'pro' && user.lastAiAt) {
    const diff      = Date.now() - new Date(user.lastAiAt).getTime();
    const remaining = (3 * 60 * 1000) - diff;
    aiCooldownSec   = remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }

  let aiUsedToday = user.aiUsedToday || 0;
  if (user.aiDayReset &&
      new Date(user.aiDayReset).toDateString() !== new Date().toDateString()) {
    aiUsedToday = 0;
  }

  // FIX A7 : canUseAI basé sur la logique réelle (firstAiUsed est maintenant set)
  const freeStillHasAccess = !user.firstAiUsed ||
    user.aiCredits > 0 ||
    (user.lastImproveAt === null && user.lastCoverLetterAt === null && user.lastScoreAt === null);

  res.json({
    plan:            user.plan,
    planPeriod:      user.planPeriod,
    planExpiresAt:   user.planExpiresAt,
    cvGenerated:     user.cvGenerated,
    aiCredits:       user.aiCredits,
    firstAiUsed:     user.firstAiUsed,
    aiUsedToday,
    aiDayLimit:      15,
    canUseAI:        user.plan !== 'free' || freeStillHasAccess,
    canUseInterview: user.plan === 'max',
    canUseTracking:  user.plan === 'max',
    pdfCooldownSec,
    aiCooldownSec,
    hasLS:           !!(user.lsCustomerId || user.lsSubscriptionId),
  });
});

module.exports = router;
