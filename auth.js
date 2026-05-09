/* ── auth.js — ExoCV Auth Manager ── */
'use strict';

var AUTH_TOKEN_KEY  = 'exocv_jwt';
var AUTH_USER_KEY   = 'exocv_user';
var AUTH_RETURN_KEY = 'exocv_return';
// ── CONFIG ────────────────────────────────────────────────────
// Utilise EXOCV_API (js/config.js) si disponible, sinon fallback localhost
var API_BASE = (typeof EXOCV_API !== 'undefined')
  ? EXOCV_API
  : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:3000'
      : window.location.origin);

// ══ TOKEN MANAGEMENT ══════════════════════════════════════════
var Auth = {

  getToken: function() {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  },

  getUser: function() {
    try {
      var raw = localStorage.getItem(AUTH_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch(e) { return null; }
  },

  isLoggedIn: function() {
    var token = Auth.getToken();
    if (!token) return false;
    // Decode payload to check expiry
    try {
      var payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        Auth.logout(false);
        return false;
      }
      return true;
    } catch(e) { return false; }
  },

  isVerified: function() {
    var user = Auth.getUser();
    return user && user.verified === true;
  },

  saveSession: function(token, user) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  },

  logout: function(redirect) {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    if (redirect !== false) {
      window.location.href = 'login.html';
    }
  },

  // ── API CALLS ────────────────────────────────────────────────
  register: async function(email, password, firstName, lastName) {
    var res = await fetch(API_BASE + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email, password, firstName, lastName })
    });
    return res.json();
  },

  login: async function(email, password, stayLogged) {
    var res = await fetch(API_BASE + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: email, password: password, stayLogged: !!stayLogged })
    });
    return res.json();
  },

  verifyEmail: async function(token) {
    var res = await fetch(API_BASE + '/auth/verify/' + token);
    return res.json();
  },

  resendVerification: async function(email) {
    var res = await fetch(API_BASE + '/auth/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email })
    });
    return res.json();
  },

  getMe: async function() {
    var res = await fetch(API_BASE + '/auth/me', {
      headers: { 'Authorization': 'Bearer ' + Auth.getToken() }
    });
    return res.json();
  },

  // ── REDIRECT HELPERS ─────────────────────────────────────────
  requireAuth: function() {
    // Call this on protected pages — redirects to auth if not logged in
    if (!Auth.isLoggedIn()) {
      var here = window.location.href;
      localStorage.setItem(AUTH_RETURN_KEY, here);
      window.location.href = 'login.html?return=' + encodeURIComponent(here);
      return false;
    }
    return true;
  },

  getReturnUrl: function() {
    var url = localStorage.getItem(AUTH_RETURN_KEY);
    localStorage.removeItem(AUTH_RETURN_KEY);
    if (!url) return 'index.html';
    // Sécurité : rejeter toute URL d'un autre domaine (open-redirect protection)
    try {
      var parsed = new URL(url, window.location.origin);
      if (parsed.origin !== window.location.origin) return 'index.html';
      return parsed.href; // URL complète avec hash inclus
    } catch(e) {
      return url; // URL relative → ok telle quelle
    }
  }
};