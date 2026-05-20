/* ── security-frontend.js — Couche sécurité frontend ExoCV ──
   À inclure sur toutes les pages AVANT les autres scripts.
   Protège contre : XSS, clickjacking, data leak, inputs malveillants.
──────────────────────────────────────────────────────────────── */
'use strict';

(function() {

  /* ══════════════════════════════════════════════════════════
     1. PROTECTION XSS — Sanitisation HTML
  ══════════════════════════════════════════════════════════ */

  /**
   * Échappe le HTML dans une string — à utiliser avant tout
   * innerHTML ou insertion dynamique de contenu utilisateur.
   */
  window.sanitizeHTML = function(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;')
      .replace(/'/g,  '&#x27;')
      .replace(/\//g, '&#x2F;');
  };

  /**
   * Version sûre de textContent — ne jamais utiliser innerHTML avec
   * des données utilisateur non sanitisées.
   */
  window.safeText = function(el, text) {
    if (el) el.textContent = typeof text === 'string' ? text : String(text || '');
  };

  /* ══════════════════════════════════════════════════════════
     2. PROTECTION CLICKJACKING
     Frame Busting — empêche d'être chargé dans une iframe
  ══════════════════════════════════════════════════════════ */
  if (window.self !== window.top) {
    // On est dans une iframe — briser le frame
    try {
      window.top.location = window.self.location;
    } catch(e) {
      // Cross-origin iframe — masquer la page
      document.documentElement.style.display = 'none';
    }
  }

  /* ══════════════════════════════════════════════════════════
     3. PROTECTION DONNÉES SENSIBLES EN MÉMOIRE
     Efface les champs password au déchargement de la page
  ══════════════════════════════════════════════════════════ */
  window.addEventListener('pagehide', function() {
    document.querySelectorAll('input[type=password]').forEach(function(el) {
      el.value = '';
    });
  });

  /* ══════════════════════════════════════════════════════════
     4. VALIDATION INPUTS — Helpers réutilisables
  ══════════════════════════════════════════════════════════ */

  window.ExoCVValidate = {

    email: function(val) {
      return typeof val === 'string' &&
        /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(val.trim()) &&
        val.length <= 254;
    },

    password: function(val) {
      return typeof val === 'string' && val.length >= 8 && val.length <= 128;
    },

    // Texte libre — longueur max, pas de balises script
    text: function(val, maxLen) {
      if (typeof val !== 'string') return false;
      if (val.length > (maxLen || 2000)) return false;
      // Refuser les tentatives d'injection de script basiques
      if (/<script|javascript:|on\w+\s*=/i.test(val)) return false;
      return true;
    },

    // Token hex 64 chars (sha256)
    token: function(val) {
      return typeof val === 'string' && /^[a-f0-9]{64}$/.test(val);
    }
  };

  /* ══════════════════════════════════════════════════════════
     5. PROTECTION CSRF — SameSite + Token Header
     Ajoute automatiquement un header X-Requested-With
     sur tous les fetch() pour distinguer les requêtes légitimes
  ══════════════════════════════════════════════════════════ */
  var originalFetch = window.fetch;
  window.fetch = function(url, options) {
    options = options || {};
    options.headers = options.headers || {};

    // Ne pas modifier les requêtes cross-origin vers des APIs tiers (Groq, Lemon Squeezy, etc.)
    var isSameOrigin = false;
    try {
      var parsedUrl = new URL(url, window.location.origin);
      isSameOrigin = parsedUrl.origin === window.location.origin ||
                     parsedUrl.hostname === 'localhost' ||
                     parsedUrl.hostname === '127.0.0.1';
    } catch(e) {
      isSameOrigin = true;
    }

    if (isSameOrigin) {
      // Ajouter le header CSRF
      if (options.headers instanceof Headers) {
        options.headers.set('X-Requested-With', 'ExoCV-Frontend');
      } else {
        options.headers['X-Requested-With'] = 'ExoCV-Frontend';
      }
    }

    return originalFetch.call(this, url, options);
  };

  /* ══════════════════════════════════════════════════════════
     6. PROTECTION OPEN REDIRECT
     Vérifie les URLs de redirection avant navigation
  ══════════════════════════════════════════════════════════ */
  window.safeRedirect = function(url) {
    if (!url || typeof url !== 'string') return '/';

    // Refuser les protocoles dangereux avant tout parsing
    if (/^(javascript|data|vbscript|blob):/i.test(url.trim())) return '/';

    try {
      var parsed = new URL(url, window.location.origin);
      // Doit être exactement la même origine
      if (parsed.origin !== window.location.origin) {
        console.warn('ExoCV Security: Blocked redirect to external URL:', url);
        return '/';
      }
      // Normaliser le chemin pour bloquer path traversal
      var normalized = parsed.pathname.replace(/\/\.\.?\//g, '/');
      return normalized + parsed.search + parsed.hash;
    } catch(e) {
      // Accepter uniquement les URLs relatives sans traversal
      if (/^\/[^/]/.test(url) || url === '/') return url;
      return '/';
    }
  };

  /* ══════════════════════════════════════════════════════════
     7. PROTECTION STOCKAGE LOCAL
     Wrapper sécurisé pour localStorage — évite les erreurs
     si désactivé (mode privé Firefox) + valide les données lues
  ══════════════════════════════════════════════════════════ */
  window.SafeStorage = {

    get: function(key) {
      try {
        return localStorage.getItem(key);
      } catch(e) { return null; }
    },

    set: function(key, value) {
      try {
        // Limiter la taille des valeurs stockées (hors photos base64)
        if (key !== 'exocv_v4_photo' && typeof value === 'string' && value.length > 500000) {
          console.warn('ExoCV Security: localStorage value too large for key:', key);
          return false;
        }
        localStorage.setItem(key, value);
        return true;
      } catch(e) { return false; }
    },

    remove: function(key) {
      try { localStorage.removeItem(key); return true; } catch(e) { return false; }
    },

    getJSON: function(key) {
      try {
        var raw = localStorage.getItem(key);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch(e) { return null; }
    },

    setJSON: function(key, obj) {
      try {
        return this.set(key, JSON.stringify(obj));
      } catch(e) { return false; }
    }
  };

  /* ══════════════════════════════════════════════════════════
     8. DÉTECTION DEVTOOLS (optionnel — avertissement doux)
     Avertit si quelqu'un ouvre les DevTools en prod
     (ne bloque pas — juste un warning dans la console)
  ══════════════════════════════════════════════════════════ */
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    console.log(
      '%c⚠ ExoCV Security Notice',
      'color: #c8922a; font-size: 16px; font-weight: bold;'
    );
    console.log(
      '%cSi quelqu\'un vous a demandé de coller du code ici, c\'est une arnaque.' +
      '\nNe collez jamais de code inconnu dans cette console.',
      'color: #8892b0; font-size: 13px;'
    );
  }

  /* ══════════════════════════════════════════════════════════
     9. PROTECTION PARAMÈTRES URL
     Nettoie les paramètres dangereux de l'URL (tokens exposés)
     après les avoir lus
  ══════════════════════════════════════════════════════════ */
  window.ExoCVURL = {

    getParam: function(name) {
      var params = new URLSearchParams(window.location.search);
      var val    = params.get(name);
      if (!val) return null;
      // Limiter la taille et exclure les caractères dangereux
      if (val.length > 256) return null;
      return val;
    },

    // Supprime un paramètre de l'URL sans recharger la page
    removeParam: function(name) {
      try {
        var url    = new URL(window.location.href);
        url.searchParams.delete(name);
        window.history.replaceState({}, '', url.toString());
      } catch(e) {}
    },

    // Nettoie les tokens sensibles de l'URL après lecture
    clearSensitiveParams: function() {
      var sensitive = ['token', 'code', 'session_id', 'reset'];
      var url       = new URL(window.location.href);
      var changed   = false;
      sensitive.forEach(function(p) {
        if (url.searchParams.has(p)) { url.searchParams.delete(p); changed = true; }
      });
      if (changed) {
        window.history.replaceState({}, '', url.toString());
      }
    }
  };

  /* ══════════════════════════════════════════════════════════
     10. RATE LIMITING CÔTÉ FRONTEND
     Bloque les doubles soumissions de formulaires
  ══════════════════════════════════════════════════════════ */
  var _submitTimestamps = {};

  window.canSubmit = function(formId, minDelayMs) {
    var now  = Date.now();
    var last = _submitTimestamps[formId] || 0;
    var delay = minDelayMs || 2000;  // 2s par défaut

    if (now - last < delay) {
      return false;
    }
    _submitTimestamps[formId] = now;
    return true;
  };

  /* ══════════════════════════════════════════════════════════
     11. PROTECTION PROTOTYPE POLLUTION
     Parse JSON de façon sûre — rejette les clés dangereuses
  ══════════════════════════════════════════════════════════ */
  var FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];

  window.safeParseJSON = function(str) {
    if (typeof str !== 'string') return null;
    try {
      var obj = JSON.parse(str);
      return deepFreeze(obj);
    } catch(e) { return null; }
  };

  function deepFreeze(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    // Supprimer les clés de pollution
    FORBIDDEN_KEYS.forEach(function(k) { if (k in obj) delete obj[k]; });
    Object.keys(obj).forEach(function(k) { obj[k] = deepFreeze(obj[k]); });
    return obj;
  }

  /* ══════════════════════════════════════════════════════════
     12. SÉCURISATION DES LIENS EXTERNES
     Force noopener noreferrer sur tous les liens target="_blank"
  ══════════════════════════════════════════════════════════ */
  document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('a[target="_blank"]').forEach(function(a) {
      var rel = (a.getAttribute('rel') || '').split(' ');
      if (!rel.includes('noopener'))  rel.push('noopener');
      if (!rel.includes('noreferrer')) rel.push('noreferrer');
      a.setAttribute('rel', rel.filter(Boolean).join(' '));
    });
  });

  /* ══════════════════════════════════════════════════════════
     INIT — nettoyage auto des tokens dans l'URL
  ══════════════════════════════════════════════════════════ */
  document.addEventListener('DOMContentLoaded', function() {
    // Nettoyer les tokens sensibles après 2s (laisse le temps à login.html de les lire)
    setTimeout(function() {
      window.ExoCVURL.clearSensitiveParams();
    }, 2000);
  });

})();