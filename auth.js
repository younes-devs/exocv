/* ── auth.js — ExoCV Auth Manager ── */
'use strict';

var AUTH_TOKEN_KEY  = 'exocv_jwt';
var AUTH_USER_KEY   = 'exocv_user';
var AUTH_RETURN_KEY = 'exocv_return';
var AUTH_SCOPE_KEY  = 'exocv_auth_scope';
// ── CONFIG ────────────────────────────────────────────────────
// Utilise EXOCV_API (js/config.js) si disponible, sinon fallback localhost
var API_BASE = (typeof EXOCV_API !== 'undefined')
  ? EXOCV_API
  : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:3000'
      : window.location.origin);

function migrateGuestProfilesToUser(user) {
  try {
    var userScope = Auth.getStorageScope(user);
    if (!userScope || userScope === 'guest') return;

    function key(scope, name) { return 'exocv_' + scope + '_' + name; }
    function readJson(k, fallback) {
      try {
        var raw = localStorage.getItem(k);
        return raw ? JSON.parse(raw) : fallback;
      } catch(e) {
        return fallback;
      }
    }
    function writeJson(k, value) {
      localStorage.setItem(k, JSON.stringify(value));
    }
    function makeId() {
      return 'cv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    }

    var guestList = readJson(key('guest', 'profiles'), []);
    if (!Array.isArray(guestList) || !guestList.length) return;

    var userProfilesKey = key(userScope, 'profiles');
    var userList = readJson(userProfilesKey, []);
    if (!Array.isArray(userList)) userList = [];

    var existingIds = {};
    userList.forEach(function(p) {
      if (p && p.id) existingIds[p.id] = true;
    });

    var guestActive = localStorage.getItem(key('guest', 'active')) || '';
    var activeAfterMigration = '';
    var changed = false;
    var returnUrl = localStorage.getItem(AUTH_RETURN_KEY) || '';
    var forceGuestActive = /ai-cv-builder\.html.*#step7/.test(returnUrl);

    guestList.forEach(function(meta) {
      if (!meta || !meta.id) return;

      var migratedProfile = userList.find(function(p) {
        return p && (p.id === meta.id || p.sourceGuestId === meta.id);
      });
      if (migratedProfile) {
        return;
      }

      var targetId = existingIds[meta.id] ? makeId() : meta.id;
      existingIds[targetId] = true;

      var copiedMeta = Object.assign({}, meta, {
        id: targetId,
        sourceGuestId: meta.id,
        updatedAt: Date.now()
      });
      userList.unshift(copiedMeta);

      var guestData = localStorage.getItem(key('guest', 'profile_' + meta.id));
      if (guestData) localStorage.setItem(key(userScope, 'profile_' + targetId), guestData);

      var guestPhoto = localStorage.getItem(key('guest', 'profile_' + meta.id + '_photo'));
      if (guestPhoto) localStorage.setItem(key(userScope, 'profile_' + targetId + '_photo'), guestPhoto);

      var guestThumb = localStorage.getItem(key('guest', 'profile_' + meta.id + '_thumb_img'));
      if (guestThumb) localStorage.setItem(key(userScope, 'profile_' + targetId + '_thumb_img'), guestThumb);

      if (meta.id === guestActive) activeAfterMigration = targetId;
      changed = true;
    });

    if (!changed) return;
    writeJson(userProfilesKey, userList);
    if (activeAfterMigration && (forceGuestActive || !localStorage.getItem(key(userScope, 'active')))) {
      localStorage.setItem(key(userScope, 'active'), activeAfterMigration);
      try {
        sessionStorage.setItem('exocv_open_cv_lock', JSON.stringify({
          id: activeAfterMigration,
          scope: userScope,
          ts: Date.now()
        }));
      } catch(e) {}
    }
  } catch(e) {}
}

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

  getStorageScope: function(user) {
    user = user || Auth.getUser();
    var raw = user && (user.id || user._id || user.email || user.username);
    if (!raw) return 'guest';
    return 'u_' + String(raw).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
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
    localStorage.setItem(AUTH_SCOPE_KEY, Auth.getStorageScope(user));
    migrateGuestProfilesToUser(user);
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

var ExoCVStorage = window.ExoCVStorage || (function() {
  function scope() {
    try {
      return (typeof Auth !== 'undefined' && Auth.getStorageScope)
        ? Auth.getStorageScope()
        : 'guest';
    } catch(e) {
      return 'guest';
    }
  }
  function key(name) {
    return 'exocv_' + scope() + '_' + name;
  }
  function migrateLegacyProfilesOnce() {
    try {
      if (typeof Auth !== 'undefined' && Auth.isLoggedIn && Auth.isLoggedIn()) return;
      var migrationKey = 'exocv_profiles_scoped_migrated';
      if (localStorage.getItem(migrationKey)) return;
      if (localStorage.getItem(key('profiles'))) return;

      var raw = localStorage.getItem('exocv_profiles');
      if (!raw) return;
      var list = JSON.parse(raw);
      if (!Array.isArray(list) || !list.length) return;

      localStorage.setItem(key('profiles'), JSON.stringify(list));
      list.forEach(function(meta) {
        if (!meta || !meta.id) return;
        var data = localStorage.getItem('exocv_profile_' + meta.id);
        var photo = localStorage.getItem('exocv_profile_' + meta.id + '_photo');
        var thumb = localStorage.getItem('exocv_profile_' + meta.id + '_thumb_img');
        if (data) localStorage.setItem(key('profile_' + meta.id), data);
        if (photo) localStorage.setItem(key('profile_' + meta.id + '_photo'), photo);
        if (thumb) localStorage.setItem(key('profile_' + meta.id + '_thumb_img'), thumb);
      });

      var active = localStorage.getItem('exocv_active');
      if (active) localStorage.setItem(key('active'), active);
      localStorage.setItem(migrationKey, scope());
    } catch(e) {}
  }
  return {
    scope: scope,
    key: key,
    migrateLegacyProfilesOnce: migrateLegacyProfilesOnce,
    profilesKey: function() { return key('profiles'); },
    activeKey: function() { return key('active'); },
    profileKey: function(id) { return key('profile_' + id); },
    profilePhotoKey: function(id) { return key('profile_' + id + '_photo'); },
    profileThumbKey: function(id) { return key('profile_' + id + '_thumb_img'); }
  };
})();
window.ExoCVStorage = ExoCVStorage;
try {
  if (Auth.isLoggedIn()) migrateGuestProfilesToUser(Auth.getUser());
} catch(e) {}
