/* ── routes/lemonsqueezy.routes.js ── */
'use strict';

const express = require('express');
const crypto  = require('crypto');
const { verifyToken } = require('../middleware/auth');
const User    = require('../models/User');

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
   Clés côté frontend : LS_VARIANT_PRO_MONTHLY, etc.
   Valeurs .env        : l'ID numérique Lemon Squeezy du variant
════════════════════════════════════════════════════════════════ */
const VARIANT_MAP = {
  LS_VARIANT_AI_CREDIT:   () => process.env.LS_VARIANT_AI_CREDIT,
  LS_VARIANT_PRO_MONTHLY: () => process.env.LS_VARIANT_PRO_MONTHLY,
  LS_VARIANT_PRO_ANNUAL:  () => process.env.LS_VARIANT_PRO_ANNUAL,
  LS_VARIANT_MAX_MONTHLY: () => process.env.LS_VARIANT_MAX_MONTHLY,
  LS_VARIANT_MAX_ANNUAL:  () => process.env.LS_VARIANT_MAX_ANNUAL,
};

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
   Body : { priceId, successUrl?, cancelUrl? }
   → Crée une session de paiement Lemon Squeezy
   → Renvoie { url } — le frontend redirige vers cette URL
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

    const safeCancel = isSafeReturnUrl(cancelUrl)
      ? cancelUrl
      : `${process.env.FRONTEND_URL || ''}/pricing.html`;

    const payload = {
      data: {
        type: 'checkouts',
        attributes: {
          checkout_options: {
            embed:              false,
            media:              false,
            logo:               true,
            button_color:       '#c8922a',
          },
          checkout_data: {
            email:  user.email,
            custom: {
              user_id:   user._id.toString(),
              price_key: priceId,
            },
          },
          product_options: {
            redirect_url:            safeSuccess,
            receipt_button_text:     'Accéder à ExoCV',
            receipt_thank_you_note:  'Merci pour votre confiance — votre plan est actif.',
            enabled_variants:        [Number(variantId)],
          },
          expires_at: null,
        },
        relationships: {
          store: {
            data: { type: 'stores', id: String(process.env.LS_STORE_ID) }
          },
          variant: {
            data: { type: 'variants', id: String(variantId) }
          },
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

    console.log(`  ✓ LS checkout créé pour ${user.email} (${priceId})`);
    return res.json({ ok: true, url: checkoutUrl });

  } catch (err) {
    console.error('  ✗ LS checkout exception:', err.message);
    res.status(500).json({ error: 'Erreur lors de la création du paiement.' });
  }
});

/* ════════════════════════════════════════════════════════════════
   GET /lemonsqueezy/portal
   → Récupère l'URL du portail client depuis l'API LS
   → Fallback : https://app.lemonsqueezy.com/my-orders
════════════════════════════════════════════════════════════════ */
router.get('/portal', verifyToken, async (req, res) => {
  try {
    const user = req.user;

    if (!user.lsSubscriptionId && !user.lsCustomerId) {
      return res.status(400).json({ error: 'Aucun abonnement actif.' });
    }

    // Si on a un subscription ID, récupérer le customer_portal URL via l'API
    if (user.lsSubscriptionId) {
      try {
        const response = await fetch(
          `${LS_API}/subscriptions/${user.lsSubscriptionId}`,
          { headers: lsHeaders() }
        );
        if (response.ok) {
          const data = await response.json();
          const portalUrl = data?.data?.attributes?.urls?.customer_portal;
          if (portalUrl) {
            return res.json({ ok: true, url: portalUrl });
          }
        }
      } catch (err) {
        console.warn('  ⚠ LS subscription fetch failed:', err.message);
      }
    }

    // Fallback : portail général LS
    return res.json({ ok: true, url: 'https://app.lemonsqueezy.com/my-orders' });

  } catch (err) {
    console.error('  ✗ LS portal error:', err.message);
    res.status(500).json({ error: 'Erreur portail.' });
  }
});

/* ════════════════════════════════════════════════════════════════
   POST /lemonsqueezy/webhook
   Header : X-Signature  (HMAC-SHA256 du raw body)
   Events gérés :
     subscription_created  → activer pro/max
     subscription_updated  → renouvellement / changement statut
     subscription_cancelled / subscription_expired → passer à free
     order_created         → crédit IA $2 (one-time)
════════════════════════════════════════════════════════════════ */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const secret    = process.env.LS_WEBHOOK_SECRET;
  const signature = req.headers['x-signature'];

  if (!secret) {
    console.warn('  ⚠ LS_WEBHOOK_SECRET non configuré — webhook ignoré');
    return res.json({ received: true });
  }

  // Vérification HMAC-SHA256
  if (!signature) {
    return res.status(400).json({ error: 'Signature manquante.' });
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(req.body)
    .digest('hex');
  try {
    if (!crypto.timingSafeEqual(
      Buffer.from(signature,  'hex'),
      Buffer.from(expected,   'hex')
    )) {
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

  try {
    switch (eventName) {

      /* ── subscription_created ──────────────────────────────── */
      case 'subscription_created': {
        const sub  = event.data?.attributes;
        const user = userId ? await User.findById(userId) : null;
        if (!user) { console.warn('  ⚠ User introuvable:', userId); break; }

        const { plan, period } = inferPlanFromKey(priceKey || '');
        if (!plan) break;

        user.plan             = plan;
        user.planPeriod       = period || 'monthly';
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
        // Chercher l'utilisateur par lsCustomerId OU userId custom_data
        let user = sub?.customer_id
          ? await User.findOne({ lsCustomerId: String(sub.customer_id) })
          : null;
        if (!user && userId) user = await User.findById(userId);
        if (!user) break;

        const status = sub?.status;
        if (status === 'active') {
          user.planExpiresAt = sub.renews_at ? new Date(sub.renews_at) : null;
          await user.save({ validateBeforeSave: false });
          console.log(`  ✓ Abonnement renouvelé : ${user.email} (expire ${user.planExpiresAt})`);
        } else if (status === 'expired' || status === 'cancelled' || status === 'unpaid') {
          user.plan             = 'free';
          user.planPeriod       = null;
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
        let user = sub?.customer_id
          ? await User.findOne({ lsCustomerId: String(sub.customer_id) })
          : null;
        if (!user && userId) user = await User.findById(userId);
        if (!user) break;

        user.plan             = 'free';
        user.planPeriod       = null;
        user.planExpiresAt    = null;
        user.lsSubscriptionId = null;
        await user.save({ validateBeforeSave: false });
        console.log(`  ✓ Plan → free (${eventName}) : ${user.email}`);
        break;
      }

      /* ── order_created  (crédit IA $2, paiement unique) ─────── */
      case 'order_created': {
        const order = event.data?.attributes;
        if (order?.status !== 'paid') break; // ignorer pending, failed

        const { isCredit } = inferPlanFromKey(priceKey || '');
        if (!isCredit) break; // ce webhook ne concerne pas un crédit IA

        const user = userId ? await User.findById(userId) : null;
        if (!user) break;

        user.aiCredits    = (user.aiCredits || 0) + 1;
        user.lsCustomerId = order?.customer_id
          ? String(order.customer_id)
          : user.lsCustomerId;
        await user.save({ validateBeforeSave: false });
        console.log(`  ✓ Crédit IA +1 : ${user.email} (total: ${user.aiCredits})`);
        break;
      }

      default:
        // Événement non géré — OK, on répond 200 quand même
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
   Même structure que /paddle/status pour compatibilité frontend
════════════════════════════════════════════════════════════════ */
router.get('/status', verifyToken, async (req, res) => {
  const user = req.user;

  let pdfCooldownSec = 0;
  if (user.plan === 'free' && user.lastPdfAt) {
    const diff      = Date.now() - new Date(user.lastPdfAt).getTime();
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

  res.json({
    plan:            user.plan,
    planPeriod:      user.planPeriod,
    planExpiresAt:   user.planExpiresAt,
    cvGenerated:     user.cvGenerated,
    aiCredits:       user.aiCredits,
    firstAiUsed:     user.firstAiUsed,
    aiUsedToday,
    aiDayLimit:      15,
    canUseAI:        !user.firstAiUsed || user.aiCredits > 0 || user.plan !== 'free',
    canUseInterview: user.plan === 'max',
    canUseTracking:  user.plan === 'max',
    pdfCooldownSec,
    aiCooldownSec,
    hasLS:           !!(user.lsCustomerId || user.lsSubscriptionId),
  });
});

module.exports = router;
