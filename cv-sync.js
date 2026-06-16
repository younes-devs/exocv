/* ── cv-sync.js — Synchronisation cloud des CV ──
   À charger APRÈS auth.js et AVANT profiles.js
   Ajoute la sync automatique localStorage ↔ MongoDB
   sans changer l'UX existante.
───────────────────────────────────────────────── */
'use strict';

var CVSync = (function() {

  var API_BASE = (typeof EXOCV_API !== 'undefined')
    ? EXOCV_API
    : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:3000' : window.location.origin);

  var SYNC_INTERVAL_MS = 2 * 60 * 1000;   // sync auto toutes les 2 min si actif
  var syncTimer        = null;
  var isSyncing        = false;
  var isRestoring      = false;
  var SESSION_INTENT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

  /* ── Helpers ────────────────────────────────── */
  function isConnected() {
    return typeof Auth !== 'undefined' && Auth.isLoggedIn() && Auth.isVerified();
  }

  function store() {
    return window.ExoCVStorage || {
      profilesKey: function() { return 'exocv_guest_profiles'; },
      activeKey: function() { return 'exocv_guest_active'; },
      scope: function() { return 'guest'; },
      key: function(name) { return 'exocv_guest_' + name; },
      profileKey: function(id) { return 'exocv_guest_profile_' + id; },
      profilePhotoKey: function(id) { return 'exocv_guest_profile_' + id + '_photo'; },
      profileThumbKey: function(id) { return 'exocv_guest_profile_' + id + '_thumb_img'; }
    };
  }

  function lastSyncKey() {
    return store().key ? store().key('last_sync') : 'exocv_guest_last_sync';
  }

  function cloudLoadedScopeKey() {
    return 'exocv_cloud_loaded_scope';
  }

  function clearLocalProfilesForCurrentScope() {
    try {
      var raw = localStorage.getItem(store().profilesKey());
      var list = raw ? JSON.parse(raw) : [];
      list.forEach(function(meta) {
        if (!meta || !meta.id) return;
        localStorage.removeItem(store().profileKey(meta.id));
        localStorage.removeItem(store().profilePhotoKey(meta.id));
        if (store().profileThumbKey) localStorage.removeItem(store().profileThumbKey(meta.id));
      });
      localStorage.removeItem(store().profilesKey());
      localStorage.removeItem(store().activeKey());
    } catch(e) {}
  }

  function headers() {
    return {
      'Content-Type':    'application/json',
      'Authorization':   'Bearer ' + Auth.getToken(),
      'X-Requested-With': 'XMLHttpRequest'
    };
  }

  function readSessionProfileIntent() {
    var scope = store().scope ? store().scope() : 'guest';
    var keys = ['exocv_open_cv_lock', 'exocv_adv_return_intent'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = sessionStorage.getItem(keys[i]);
        var intent = raw ? JSON.parse(raw) : null;
        if (
          intent && intent.id && intent.scope === scope &&
          (!intent.ts || Date.now() - intent.ts < SESSION_INTENT_MAX_AGE_MS)
        ) {
          return intent;
        }
      } catch(e) {}
    }
    return null;
  }

  function showSyncBadge(state) {
    var el = document.getElementById('cloudSyncBadge');
    if (!el) return;
    el.className = 'cloud-sync-badge ' + state;
    el.title = {
      syncing: 'Synchronisation en cours...',
      synced:  'CV sauvegardé dans le cloud',
      error:   'Erreur de synchronisation',
      offline: 'Mode hors ligne'
    }[state] || '';
  }

  /* ── Collecter toutes les données locales ────── */
  function collectLocalData() {
    var profiles = [];
    var data     = {};
    var photos   = {};

    try {
      var raw = localStorage.getItem(store().profilesKey());
      if (!raw) return null;
      profiles = JSON.parse(raw);
    } catch(e) { return null; }

    profiles.forEach(function(meta) {
      try {
        var d = localStorage.getItem(store().profileKey(meta.id));
        if (d) data[meta.id] = JSON.parse(d);
        var p = localStorage.getItem(store().profilePhotoKey(meta.id));
        if (p) photos[meta.id] = p;
      } catch(e) {}
    });

    return { profiles: profiles, data: data, photos: photos };
  }

  function syncWithKeepalive() {
    if (isRestoring) return;
    var local = collectLocalData();
    if (!local || !local.profiles.length || !isConnected()) return;
    try {
      fetch(API_BASE + '/cv/sync', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(local),
        keepalive: true
      }).catch(function() {});
    } catch(e) {}
  }

  /* ── Sync vers cloud (push) ──────────────────── */
  async function pushToCloud() {
    if (!isConnected() || isSyncing || isRestoring) return false;

    var local = collectLocalData();
    if (!local || !local.profiles.length) return false;

    isSyncing = true;
    showSyncBadge('syncing');

    try {
      var res  = await fetch(API_BASE + '/cv/sync', {
        method:  'POST',
        headers: headers(),
        body:    JSON.stringify(local)
      });
      var data = await res.json();

      if (data.ok) {
        localStorage.setItem(lastSyncKey(), Date.now().toString());
        showSyncBadge('synced');
        setTimeout(function() { showSyncBadge(''); }, 3000);
        return true;
      } else {
        showSyncBadge('error');
        return false;
      }
    } catch(e) {
      showSyncBadge('offline');
      return false;
    } finally {
      isSyncing = false;
    }
  }

  /* ── Restauration depuis cloud (pull) ───────── */
  async function pullFromCloud(options) {
    if (!isConnected()) return false;
    options = options || {};

    try {
      var res  = await fetch(API_BASE + '/cv/restore/all', { headers: headers() });
      var data = await res.json();

      if (!data.ok || !Array.isArray(data.profiles)) return false;

      var cloudProfiles = data.profiles;
      if (options.replaceLocal) clearLocalProfilesForCurrentScope();

      // Profils locaux actuels
      var localRaw  = localStorage.getItem(store().profilesKey());
      var localList = localRaw ? JSON.parse(localRaw) : [];

      var merged    = [...localList];
      var mergedIds = new Set(localList.map(function(p) { return p.id; }));

      var restored = 0;
      var changedIds = [];

      cloudProfiles.forEach(function(cp) {
        var localId = cp.localId;

        if (!mergedIds.has(localId)) {
          // CV existe dans le cloud mais pas en local → restaurer
          merged.push({
            id:        localId,
            name:      cp.name,
            star:      cp.star,
            tpl:       cp.tpl,
            preview:   cp.preview,
            thumb:     cp.thumb,
            updatedAt: new Date(cp.updatedAt).getTime()
          });
          mergedIds.add(localId);

          // Restaurer les données
          if (cp.data) {
            try {
              localStorage.setItem(store().profileKey(localId), JSON.stringify(cp.data));
            } catch(e) {}
          }
          if (cp.photo) {
            try {
              localStorage.setItem(store().profilePhotoKey(localId), cp.photo);
            } catch(e) {}
          }
          restored++;
          changedIds.push(localId);
        } else {
          // CV existe des deux côtés → prendre le plus récent
          var localMeta = localList.find(function(p) { return p.id === localId; });
          var cloudTime = new Date(cp.updatedAt).getTime();
          var localTime = localMeta ? (localMeta.updatedAt || 0) : 0;

          if (cloudTime > localTime) {
            // Cloud plus récent → écraser le local
            var idx = merged.findIndex(function(p) { return p.id === localId; });
            if (idx > -1) {
              merged[idx].name      = cp.name;
              merged[idx].star      = cp.star;
              merged[idx].tpl       = cp.tpl || merged[idx].tpl || 'classic';
              merged[idx].updatedAt = cloudTime;
              merged[idx].preview   = cp.preview;
              merged[idx].thumb     = cp.thumb;
            }
            if (cp.data) {
              try { localStorage.setItem(store().profileKey(localId), JSON.stringify(cp.data)); } catch(e) {}
            }
            if (cp.photo) {
              try { localStorage.setItem(store().profilePhotoKey(localId), cp.photo); } catch(e) {}
            }
            changedIds.push(localId);
          }
        }
      });
      pullFromCloud._changedIds = changedIds;

      // Sauvegarder la liste fusionnée
      localStorage.setItem(store().profilesKey(), JSON.stringify(merged));
      if (merged.length) {
        var currentActive = localStorage.getItem(store().activeKey());
        var activeExists = currentActive && merged.some(function(p) { return p.id === currentActive; });
        if (!activeExists) {
          merged.sort(function(a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
          localStorage.setItem(store().activeKey(), merged[0].id);
        }
      } else {
        localStorage.removeItem(store().activeKey());
      }

      return restored;
    } catch(e) {
      console.warn('CVSync pull error:', e);
      return false;
    }
  }
  async function hydrateFullProfile(localId) {
    if (!isConnected() || !localId) return false;
    try {
      var res = await fetch(API_BASE + '/cv/' + encodeURIComponent(localId), { headers: headers() });
      var data = await res.json();
      if (!res.ok || !data.ok || !data.profile) return false;
      var cp = data.profile;
      var cloudTime = cp.updatedAt ? new Date(cp.updatedAt).getTime() : Date.now();
      var raw = localStorage.getItem(store().profilesKey());
      var list = raw ? JSON.parse(raw) : [];
      var idx = list.findIndex(function(p) { return p && p.id === localId; });
      var localMeta = idx >= 0 ? list[idx] : null;
      var localTime = localMeta ? (localMeta.updatedAt || 0) : 0;
      var localDataRaw = localStorage.getItem(store().profileKey(localId));

      if (localDataRaw && localTime > cloudTime) {
        return false;
      }

      if (cp.data) {
        try { localStorage.setItem(store().profileKey(localId), JSON.stringify(cp.data)); } catch(e) {}
      }
      if (cp.photo) {
        try { localStorage.setItem(store().profilePhotoKey(localId), cp.photo); } catch(e) {}
      }
      var meta = {
        id: localId,
        name: cp.name || 'Mon CV',
        star: !!cp.star,
        tpl: cp.tpl || 'classic',
        preview: cp.preview || 'Nouveau CV',
        thumb: cp.thumb || '?',
        updatedAt: cloudTime
      };
      if (idx >= 0) list[idx] = Object.assign({}, list[idx], meta);
      else list.unshift(meta);
      localStorage.setItem(store().profilesKey(), JSON.stringify(list));
      return true;
    } catch(e) {
      console.warn('CVSync full hydrate error:', e);
      return false;
    }
  }


  /* ── Supprimer un CV du cloud ────────────────── */
  async function deleteFromCloud(localId) {
    if (!isConnected()) return;
    try {
      await fetch(API_BASE + '/cv/' + encodeURIComponent(localId), {
        method:  'DELETE',
        headers: headers()
      });
    } catch(e) {}
  }

  /* ── Démarrer la sync auto ───────────────────── */
  function startAutoSync() {
    if (syncTimer) clearInterval(syncTimer);
    if (!isConnected()) return;

    // Sync immédiate au chargement
    setTimeout(pushToCloud, 2000);

    // Sync périodique
    syncTimer = setInterval(function() {
      if (document.visibilityState !== 'hidden') {
        pushToCloud();
      }
    }, SYNC_INTERVAL_MS);

    // Sync avant fermeture de la page. fetch keepalive garde les headers
    // Authorization, contrairement a sendBeacon.
    window.addEventListener('pagehide', syncWithKeepalive);
    window.addEventListener('beforeunload', syncWithKeepalive);
  }

  /* ── Init ───────────────────────────────────── */
  async function init() {
    if (!isConnected()) {
      showSyncBadge('offline');
      return;
    }

    // Injecter le badge de sync dans le DOM
    injectSyncBadge();

    // Capturer l'état local AVANT le pull pour détecter un appareil vierge
    var preActiveId = localStorage.getItem(store().activeKey());
    var isNewDevice = false;
    var explicitOpenId = null;
    var sessionIntent = readSessionProfileIntent();
    if (sessionIntent) {
      explicitOpenId = sessionIntent.id;
      preActiveId = sessionIntent.id;
    }
    try {
      var preListRaw = localStorage.getItem(store().profilesKey());
      var preList    = preListRaw ? JSON.parse(preListRaw) : [];

      if (preList.length === 0) {
        isNewDevice = true;
      } else if (preList.length === 1 && preActiveId) {
        // 1 seul profil — vérifier s'il est vide (auto-créé au démarrage)
        try {
          var preDataRaw = localStorage.getItem(store().profileKey(preActiveId));
          var preData    = preDataRaw ? JSON.parse(preDataRaw) : null;
          if (preData) {
            var f = preData.fields || {};
            var noFields = !f.firstName && !f.lastName && !f.jobTitle && !f.email;
            var noExp    = !preData.exps || preData.exps.length === 0;
            isNewDevice  = noFields && noExp;
          } else {
            isNewDevice = true; // données manquantes = profil vierge
          }
        } catch(e) { isNewDevice = true; }
      }
    } catch(e) {}

    // Pull d'abord (récupérer les CV du cloud sur cet appareil)
    var currentScope = store().scope ? store().scope() : 'guest';
    var replaceLocal = !explicitOpenId && localStorage.getItem(cloudLoadedScopeKey()) !== currentScope;
    if (replaceLocal && !explicitOpenId) isNewDevice = true;
    var restored = false;
    isRestoring = true;
    try {
      restored = await pullFromCloud({ replaceLocal: replaceLocal });
      if (restored !== false) {
        localStorage.setItem(cloudLoadedScopeKey(), currentScope);
      }
    } finally {
      isRestoring = false;
    }
    if (restored === false) {
      showSyncBadge('error');
      startAutoSync();
      return;
    }

    var changedIds = pullFromCloud._changedIds || [];

    if (restored > 0 && typeof renderProfilesList === 'function') {
      renderProfilesList();
      showToast && showToast('☁ ' + restored + ' CV récupéré' + (restored > 1 ? 's' : '') + ' depuis le cloud', 'ok');


      if (!explicitOpenId && isNewDevice && typeof loadProfileAndClose === 'function') {
        try {
          var allProfiles = JSON.parse(localStorage.getItem(store().profilesKey()) || '[]');
          // Exclure le profil vierge auto-créé, trier par date décroissante
          var candidates = allProfiles
            .filter(function(p) { return p.id !== preActiveId; })
            .sort(function(a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });

          if (candidates.length > 0) {
            var target = candidates[0];
            setTimeout(async function() {
              if (typeof loadProfileAndClose === 'function') {
                await hydrateFullProfile(target.id);
                loadProfileAndClose(target.id);
                showToast && showToast(
                  '✓ CV "' + (target.name || target.preview || 'votre CV') + '" restauré',
                  'ok', 4000
                );
              }
            }, 200);
          }
        } catch(e) { console.warn('CVSync auto-load error:', e); }
      }
    }

    if (explicitOpenId && typeof restoreProfile === 'function') {
      try {
        isRestoring = true;
        localStorage.setItem(store().activeKey(), explicitOpenId);
        await hydrateFullProfile(explicitOpenId);
        if (restoreProfile(explicitOpenId)) {
          if (typeof updateActiveProfileName === 'function') updateActiveProfileName();
          if (typeof renderCV === 'function') renderCV();
          try { sessionStorage.removeItem('exocv_open_cv_lock'); } catch(e2) {}
          try { sessionStorage.removeItem('exocv_adv_return_intent'); } catch(e3) {}
        }
      } catch(e) { console.warn('CVSync explicit-open restore error:', e); }
      finally { isRestoring = false; }
    } else {
      var currentActiveAfterPull = localStorage.getItem(store().activeKey());
      if (currentActiveAfterPull && changedIds.indexOf(currentActiveAfterPull) >= 0 && typeof restoreProfile === 'function') {
        try {
          if (restoreProfile(currentActiveAfterPull)) {
            if (typeof updateActiveProfileName === 'function') updateActiveProfileName();
            if (typeof renderCV === 'function') renderCV();
          }
        } catch(e) { console.warn('CVSync active restore error:', e); }
      }
    }

    if (replaceLocal && restored === 0 && typeof createNewProfile === 'function' && typeof restoreProfile === 'function') {
      try {
        var hasProfiles = JSON.parse(localStorage.getItem(store().profilesKey()) || '[]').length > 0;
        if (!hasProfiles) {
          var blankId = createNewProfile('Mon CV');
          restoreProfile(blankId);
          if (typeof updateActiveProfileName === 'function') updateActiveProfileName();
          if (typeof renderProfilesList === 'function') renderProfilesList();
        }
      } catch(e) {}
    }

    // Démarrer la sync auto
    startAutoSync();
  }

  /* ── Injecter badge dans l'UI ────────────────── */
  function injectSyncBadge() {
    if (document.getElementById('cloudSyncBadge')) return;

    var badge = document.createElement('div');
    badge.id  = 'cloudSyncBadge';
    badge.className = 'cloud-sync-badge';
    badge.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
    document.body.appendChild(badge);

    // CSS
    var style = document.createElement('style');
    style.textContent = `
      .cloud-sync-badge {
        position: fixed; bottom: 90px; right: 32px; z-index: 8000;
        width: 28px; height: 28px; border-radius: 50%;
        background: var(--ink-3, #1c2237); border: 1px solid var(--border, rgba(255,255,255,.1));
        display: flex; align-items: center; justify-content: center;
        color: var(--muted, #8892b0); cursor: default;
        transition: all .3s; opacity: .6;
        font-family: 'Epilogue', sans-serif; font-size: .65rem;
      }
      .cloud-sync-badge:hover { opacity: 1; }
      .cloud-sync-badge.syncing { color: #9b6dff; border-color: rgba(108,63,197,.4); opacity: 1; animation: syncSpin 1s linear infinite; }
      .cloud-sync-badge.synced  { color: #5cb85c; border-color: rgba(92,184,92,.3); opacity: 1; }
      .cloud-sync-badge.error   { color: #e05c5c; border-color: rgba(224,92,92,.3); opacity: 1; }
      .cloud-sync-badge.offline { color: var(--muted, #8892b0); opacity: .4; }
      @keyframes syncSpin {
        to { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
  }

  /* ── API publique ────────────────────────────── */
  return {
    init:            init,
    push:            pushToCloud,
    pull:            pullFromCloud,
    deleteFromCloud: deleteFromCloud,
    startAutoSync:   startAutoSync
  };

})();

/* ── Démarrer après le chargement ────────────── */
document.addEventListener('DOMContentLoaded', function() {
  // Attendre que les profils soient initialisés (profiles.js)
  setTimeout(function() {
    CVSync.init();
  }, 500);
});
