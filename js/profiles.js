/* ── profiles.js ── */
/* Multi-CV profile manager
   Keys used:
     exocv_profiles          → JSON array of profile metas
     exocv_profile_{id}      → JSON full CV data
     exocv_profile_{id}_photo→ base64 photo
     exocv_active            → id of profile currently loaded
*/
'use strict';

var LEGACY_PROFILES_KEY = 'exocv_profiles';
var LEGACY_ACTIVE_KEY   = 'exocv_active';
var LEGACY_MIGRATION_KEY = 'exocv_profiles_scoped_migrated';
var activeProfileId = null;

function profileStore() {
  return window.ExoCVStorage || {
    scope: function() { return 'guest'; },
    profilesKey: function() { return 'exocv_guest_profiles'; },
    activeKey: function() { return 'exocv_guest_active'; },
    profileKey: function(id) { return 'exocv_guest_profile_' + id; },
    profilePhotoKey: function(id) { return 'exocv_guest_profile_' + id + '_photo'; },
    profileThumbKey: function(id) { return 'exocv_guest_profile_' + id + '_thumb_img'; }
  };
}

/* ══════════════════════════════════════════════
   PROFILE META HELPERS
══════════════════════════════════════════════ */
function getAllProfiles() {
  try {
    var raw = localStorage.getItem(profileStore().profilesKey());
    return raw ? JSON.parse(raw) : [];
  } catch(e) { return []; }
}

function saveAllProfiles(list) {
  localStorage.setItem(profileStore().profilesKey(), JSON.stringify(list));
}

function getProfileData(id) {
  try {
    var raw = localStorage.getItem(profileStore().profileKey(id));
    return raw ? JSON.parse(raw) : null;
  } catch(e) { return null; }
}

function saveProfileData(id, data) {
  try {
    localStorage.setItem(profileStore().profileKey(id), JSON.stringify(data));
  } catch(e) { console.warn('ExoCV profile save error', e); }
}

function normalizeProfileSnapshot(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.data && data.data.fields) data = data.data;
  if (!data.fields && (
    data.firstName || data.lastName || data.jobTitle || data.email || data.summary ||
    data.exps || data.edus || data.skills || data.langs
  )) {
    data = {
      version: 5,
      uiLang: data.uiLang,
      cvLang: data.cvLang,
      tpl: data.tpl,
      usePhoto: data.usePhoto,
      fields: {
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        jobTitle: data.jobTitle || '',
        email: data.email || '',
        phone: data.phone || '',
        city: data.city || '',
        country: data.country || '',
        linkedin: data.linkedin || '',
        website: data.website || '',
        summary: data.summary || ''
      },
      exps: data.exps || data.experiences || [],
      edus: data.edus || data.education || [],
      skills: data.skills || [],
      soft: data.soft || [],
      langs: data.langs || data.languages || [],
      projs: data.projs || data.projects || [],
      certs: data.certs || data.certifications || [],
      hobbies: data.hobbies || [],
      customize: data.customize || null
    };
  }
  return Object.assign({
    version: 5,
    fields: {},
    exps: [],
    edus: [],
    langs: [],
    skills: [],
    soft: [],
    projs: [],
    certs: [],
    hobbies: []
  }, data);
}

function deleteProfileData(id) {
  localStorage.removeItem(profileStore().profileKey(id));
  localStorage.removeItem(profileStore().profilePhotoKey(id));
  localStorage.removeItem(profileStore().profileThumbKey(id));
}

function generateId() {
  return 'cv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

function getActiveId() {
  return localStorage.getItem(profileStore().activeKey()) || null;
}

function setActiveId(id) {
  activeProfileId = id;
  localStorage.setItem(profileStore().activeKey(), id);
}

function consumeOpenProfileIntent() {
  var raw = null;
  try { raw = sessionStorage.getItem('exocv_open_cv_intent'); } catch(e) {}
  if (!raw) return null;

  try {
    var intent = JSON.parse(raw);
    try { sessionStorage.removeItem('exocv_open_cv_intent'); } catch(e2) {}
    var store = profileStore();
    var currentScope = store.scope ? store.scope() : 'guest';
    if (!intent || !intent.id || intent.scope !== currentScope) return null;
    if (intent.ts && Date.now() - intent.ts > 5 * 60 * 1000) return null;

    var data = normalizeProfileSnapshot(intent.data);
    if (data) saveProfileData(intent.id, data);

    var list = getAllProfiles();
    var meta = intent.profile || {};
    var idx = list.findIndex(function(p) { return p && p.id === intent.id; });
    var fallbackPreview = idx >= 0 ? list[idx].preview : 'Nouveau CV';
    var nextMeta = Object.assign({}, idx >= 0 ? list[idx] : {}, {
      id: intent.id,
      name: meta.name || (idx >= 0 ? list[idx].name : 'Mon CV'),
      star: typeof meta.star === 'boolean' ? meta.star : (idx >= 0 ? !!list[idx].star : false),
      tpl: meta.tpl || (data && data.tpl) || (idx >= 0 ? list[idx].tpl : 'classic'),
      preview: meta.preview || (data ? buildPreviewName(data) : fallbackPreview),
      thumb: meta.thumb || (data ? buildThumb(data) : (idx >= 0 ? list[idx].thumb : '?')),
      updatedAt: meta.updatedAt || Date.now()
    });
    if (idx >= 0) list[idx] = nextMeta;
    else list.unshift(nextMeta);
    saveAllProfiles(list);
    setActiveId(intent.id);
    try {
      sessionStorage.setItem('exocv_open_cv_lock', JSON.stringify({
        id: intent.id,
        scope: currentScope,
        ts: Date.now()
      }));
    } catch(e3) {}
    return intent.id;
  } catch(e) {
    try { sessionStorage.removeItem('exocv_open_cv_intent'); } catch(e2) {}
    return null;
  }
}

/* ══════════════════════════════════════════════
   THUMBNAIL — first name + last name initials
══════════════════════════════════════════════ */
function buildThumb(data) {
  if (!data || !data.fields) return '?';
  var fn = (data.fields.firstName || '').trim();
  var ln = (data.fields.lastName  || '').trim();
  if (fn && ln) return (fn[0] + ln[0]).toUpperCase();
  if (fn)       return fn[0].toUpperCase();
  if (ln)       return ln[0].toUpperCase();
  return '?';
}

function buildPreviewName(data) {
  if (!data || !data.fields) return 'Sans titre';
  var fn = data.fields.firstName || '';
  var ln = data.fields.lastName  || '';
  var jt = data.fields.jobTitle  || '';
  var name = [fn, ln].filter(Boolean).join(' ').trim() || 'Sans titre';
  return jt ? name + ' — ' + jt : name;
}

function fmtDate(ts) {
  if (!ts) return '';
  var d = new Date(ts);
  var now = new Date();
  var diff = Math.floor((now - d) / 1000);
  if (diff < 60)     return 'À l\'instant';
  if (diff < 3600)   return Math.floor(diff/60) + ' min';
  if (diff < 86400)  return Math.floor(diff/3600) + 'h';
  if (diff < 604800) return Math.floor(diff/86400) + 'j';
  return d.toLocaleDateString('fr-FR', { day:'2-digit', month:'short' });
}

/* ══════════════════════════════════════════════
   COLLECT CURRENT FORM DATA (full snapshot)
══════════════════════════════════════════════ */
function snapshotCurrent() {
  return {
    version:  5,
    uiLang:   uiLang,
    cvLang:   cvLang,
    tpl:      currentTemplate,
    usePhoto: document.getElementById('togglePhoto').checked,
    fields:   collectFields(),
    exps:     collectExps(),
    edus:     collectEdus(),
    skills:   getTagValues('skillTagsList'),
    soft:     getTagValues('softTagsList'),
    langs:    collectLangs(),
    projs:    collectProjs(),
    certs:    collectCerts(),
    hobbies:  getTagValues('hobbiesTagsList'),
    customize: (typeof getCustomizeState === 'function') ? getCustomizeState() : null
  };
}

/* ══════════════════════════════════════════════
   RESTORE A PROFILE INTO THE FORM
══════════════════════════════════════════════ */
function restoreProfile(id) {
  var data = normalizeProfileSnapshot(getProfileData(id));
  if (!data) return false;

  // Clear all dynamic lists
  document.getElementById('expList').innerHTML     = '';
  document.getElementById('eduList').innerHTML     = '';
  document.getElementById('langList').innerHTML    = '';
  document.getElementById('projectList').innerHTML = '';
  document.getElementById('certList').innerHTML    = '';
  document.getElementById('skillTagsList').innerHTML  = '';
  document.getElementById('softTagsList').innerHTML   = '';
  document.getElementById('hobbiesTagsList').innerHTML = '';
  expCounter = 0; eduCounter = 0; langCounter = 0;
  projCounter = 0; certCounter = 0;

  // Lang — only restore from profile if user never made an explicit choice
  if (data.uiLang && !localStorage.getItem('exocv-ui-lang')) {
    uiLang = data.uiLang;
  }
  document.querySelectorAll('.lang-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.lang === uiLang);
  });
  applyUILang();
  if (data.cvLang) {
    cvLang = data.cvLang;
    document.querySelectorAll('.cv-lang-btn').forEach(function(b) {
      b.classList.toggle('active', b.dataset.cvlang === cvLang);
    });
  }

  // Template
  if (data.tpl) {
    currentTemplate = data.tpl;
    document.querySelectorAll('.template-card').forEach(function(c) {
      c.classList.toggle('active', c.dataset.tpl === data.tpl);
    });
  }

  // Photo
  photoDataUrl = null;
  document.getElementById('togglePhoto').checked = false;
  showPhotoArea(false);
  if (data.usePhoto) {
    var photo = localStorage.getItem(profileStore().profilePhotoKey(id));
    if (photo) {
      photoDataUrl = photo;
      document.getElementById('togglePhoto').checked = true;
      showPhotoArea(true);
      setPhotoPreview(photo);
    }
  }

  // Fields
  if (data.fields) {
    ['firstName','lastName','jobTitle','email','phone','city','country','linkedin','website','summary'].forEach(function(fid) {
      var el = document.getElementById(fid);
      if (el) el.value = data.fields[fid] || '';
    });
    updateSummaryCounter();
  }

  // Experiences
  if (data.exps && data.exps.length) data.exps.forEach(function(e) { createExpCard(e); });
  else createExpCard();

  // Education
  if (data.edus && data.edus.length) data.edus.forEach(function(e) { createEduCard(e); });
  else createEduCard();

  // Tags
  var sl = document.getElementById('skillTagsList');
  if (data.skills && data.skills.length) data.skills.forEach(function(s) { appendTag(s, sl); });
  var sfl = document.getElementById('softTagsList');
  if (data.soft && data.soft.length)   data.soft.forEach(function(s) { appendTag(s, sfl); });

  // Languages
  if (data.langs && data.langs.length) data.langs.forEach(function(l) { createLangRow(l); });
  else createLangRow();

  // Projects
  if (data.projs && data.projs.length) data.projs.forEach(function(p) { createProjectCard(p); });
  else createProjectCard();

  // Certs
  if (data.certs && data.certs.length) data.certs.forEach(function(c) { createCertCard(c); });
  else createCertCard();

  // Hobbies
  var hl = document.getElementById('hobbiesTagsList');
  if (data.hobbies && data.hobbies.length) data.hobbies.forEach(function(h) { appendTag(h, hl); });

  // Customization
  if (data.customize && typeof restoreCustomizeState === 'function') {
    restoreCustomizeState(data.customize);
  } else if (typeof applyTemplateDefaultColor === 'function' && data.tpl) {
    applyTemplateDefaultColor(data.tpl);
  }

  setActiveId(id);
  if (typeof resetCvScoreState === 'function') resetCvScoreState();
  return true;
}

/* ══════════════════════════════════════════════
   SAVE CURRENT FORM → active profile
══════════════════════════════════════════════ */
function saveCurrentProfile() {
  if (!activeProfileId) return;
  var data = snapshotCurrent();
  saveProfileData(activeProfileId, data);
  // Push vers le cloud après 3s d'inactivité (debounce)
  if (typeof CVSync !== 'undefined') {
    clearTimeout(saveCurrentProfile._cloudTimer);
    saveCurrentProfile._cloudTimer = setTimeout(function() {
      CVSync.push();
    }, 3000);
  }

  // Photo
  if (photoDataUrl) {
    try { localStorage.setItem(profileStore().profilePhotoKey(activeProfileId), photoDataUrl); }
    catch(e) {}
  } else {
    localStorage.removeItem(profileStore().profilePhotoKey(activeProfileId));
  }

  // Update meta
  var list = getAllProfiles();
  var meta = list.find(function(p) { return p.id === activeProfileId; });
  if (meta) {
    meta.updatedAt = Date.now();
    meta.preview   = buildPreviewName(data);
    meta.thumb     = buildThumb(data);
    meta.tpl       = currentTemplate;
    saveAllProfiles(list);
  }
  showSaveIndicator();

  // Capturer le preview du CV comme thumbnail (async, fire-and-forget)
  clearTimeout(saveCurrentProfile._thumbTimer);
  saveCurrentProfile._thumbTimer = setTimeout(function() {
    capturePreviewThumb(activeProfileId);
  }, 800);
}

function syncProfilesSoon(delay) {
  if (typeof CVSync === 'undefined') return;
  clearTimeout(syncProfilesSoon._timer);
  syncProfilesSoon._timer = setTimeout(function() {
    CVSync.push();
  }, typeof delay === 'number' ? delay : 500);
}

/* ══════════════════════════════════════════════
   CAPTURE THUMBNAIL DU PREVIEW CV
══════════════════════════════════════════════ */
function capturePreviewThumb(profileId) {
  if (typeof html2canvas === 'undefined') return;
  var preview = document.getElementById('cvPreview');
  if (!preview || !profileId) return;

  // Dimensions cibles : ~240×339px (ratio A4)
  var srcW = preview.scrollWidth  || preview.offsetWidth  || 794;
  var srcH = preview.scrollHeight || preview.offsetHeight || 1122;
  var scale = Math.min(240 / srcW, 339 / srcH, 1);

  html2canvas(preview, {
    scale:       scale,
    useCORS:     true,
    logging:     false,
    allowTaint:  false,
    width:       srcW,
    height:      Math.min(srcH, srcW * 1.415), // A4 max height
    windowWidth: srcW,
    scrollX:     0,
    scrollY:     -window.scrollY
  }).then(function(canvas) {
    try {
      // JPEG à 80% qualité ≈ 15-30KB
      var dataUrl = canvas.toDataURL('image/jpeg', 0.80);
      localStorage.setItem(profileStore().profileThumbKey(profileId), dataUrl);
    } catch(e) {}
  }).catch(function() {});
}

/* ══════════════════════════════════════════════
   CREATE NEW PROFILE
══════════════════════════════════════════════ */
function createNewProfile(name) {
  var id = generateId();
  var list = getAllProfiles();
  list.push({
    id:        id,
    name:      name || ('CV ' + (list.length + 1)),
    star:      false,
    tpl:       'classic',
    updatedAt: Date.now(),
    preview:   'Nouveau CV',
    thumb:     '+'
  });
  saveAllProfiles(list);
  // Save empty data
  saveProfileData(id, { version: 5, tpl: 'classic', fields: {}, exps: [], edus: [], langs: [], skills: [], soft: [], projs: [], certs: [], hobbies: [] });
  return id;
}

/* ══════════════════════════════════════════════
   INIT ON FIRST LOAD
══════════════════════════════════════════════ */
function migrateLegacyProfilesOnce() {
  try {
    if (typeof Auth !== 'undefined' && Auth.isLoggedIn && Auth.isLoggedIn()) return;
    var store = profileStore();
    if (localStorage.getItem(store.profilesKey())) return;
    if (localStorage.getItem(LEGACY_MIGRATION_KEY)) return;

    var raw = localStorage.getItem(LEGACY_PROFILES_KEY);
    if (!raw) return;
    var list = JSON.parse(raw);
    if (!Array.isArray(list) || !list.length) return;

    localStorage.setItem(store.profilesKey(), JSON.stringify(list));
    list.forEach(function(meta) {
      if (!meta || !meta.id) return;
      var data = localStorage.getItem('exocv_profile_' + meta.id);
      var photo = localStorage.getItem('exocv_profile_' + meta.id + '_photo');
      var thumb = localStorage.getItem('exocv_profile_' + meta.id + '_thumb_img');
      if (data) localStorage.setItem(store.profileKey(meta.id), data);
      if (photo) localStorage.setItem(store.profilePhotoKey(meta.id), photo);
      if (thumb) localStorage.setItem(store.profileThumbKey(meta.id), thumb);
    });

    var active = localStorage.getItem(LEGACY_ACTIVE_KEY);
    if (active) localStorage.setItem(store.activeKey(), active);
    localStorage.setItem(LEGACY_MIGRATION_KEY, store.scope ? store.scope() : 'done');
  } catch(e) {}
}

function initProfiles() {
  migrateLegacyProfilesOnce();

  // Migrate old single-CV data (exocv_v4) if exists
  var oldData = null;
  try {
    var raw = localStorage.getItem('exocv_v4');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.version === 4) oldData = parsed;
    }
  } catch(e) {}

  var list = getAllProfiles();
  var savedActiveId = getActiveId();

  if (list.length === 0) {
    // Brand new user or migrating from v4
    var id = generateId();
    var meta = {
      id:        id,
      name:      'Mon CV',
      star:      false,
      updatedAt: Date.now(),
      preview:   'Nouveau CV',
      thumb:     '+'
    };
    list.push(meta);
    saveAllProfiles(list);

    if (oldData) {
      // Migrate old data into new profile
      oldData.version = 5;
      saveProfileData(id, oldData);
      var oldPhoto = localStorage.getItem('exocv_v4_photo');
      if (oldPhoto) {
        try { localStorage.setItem(profileStore().profilePhotoKey(id), oldPhoto); } catch(e) {}
      }
      localStorage.removeItem('exocv_v4');
      localStorage.removeItem('exocv_v4_photo');
    }
    setActiveId(id);
    return id;
  }

  // Return saved active or first
  if (savedActiveId && list.find(function(p) { return p.id === savedActiveId; })) {
    setActiveId(savedActiveId);
    return savedActiveId;
  }
  // Fallback: first profile
  setActiveId(list[0].id);
  return list[0].id;
}

/* ══════════════════════════════════════════════
   MODAL UI
══════════════════════════════════════════════ */
var profileSearchQuery = '';

// Generate a unique gradient color per profile ID
function profileGradient(id) {
  // Hash the id to get consistent colors
  var hash = 0;
  for (var i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) & 0xffffffff;
  }
  var palettes = [
    ['#1a3a5c','#2d6a9f'],  // ocean blue
    ['#2d1b4e','#7c3aed'],  // deep violet
    ['#1a2e1a','#15803d'],  // forest green
    ['#3d1515','#b91c1c'],  // deep red
    ['#1a2840','#0e7490'],  // teal
    ['#2a1f0e','#c8922a'],  // gold brown
    ['#1f1a2e','#6d28d9'],  // purple
    ['#0f2027','#2c5364'],  // midnight
    ['#1a1a2e','#e94560'],  // neon rose
    ['#0d2137','#1a6b8a'],  // steel blue
  ];
  var idx = Math.abs(hash) % palettes.length;
  return 'linear-gradient(135deg, ' + palettes[idx][0] + ' 0%, ' + palettes[idx][1] + ' 100%)';
}

function openProfilesModal() {
  profileSearchQuery = '';
  var inp = document.getElementById('profileSearchInput');
  if (inp) inp.value = '';
  renderProfilesList();
  document.getElementById('modalProfiles').removeAttribute('hidden');
}

function closeProfilesModal() {
  document.getElementById('modalProfiles').setAttribute('hidden', '');
}

function renderProfilesList() {
  var allProfiles = getAllProfiles();
  var query = profileSearchQuery.toLowerCase().trim();

  // Update count
  var _tp = window.ExoCVI18n ? window.ExoCVI18n.t.bind(window.ExoCVI18n) : function(k){return k;};
  var countEl = document.getElementById('profilesCount');
  if (countEl) countEl.textContent = allProfiles.length + ' ' + _tp(allProfiles.length > 1 ? 'app.profiles.saved.pl' : 'app.profiles.saved');

  // Filter
  var list = allProfiles;
  if (query) {
    list = list.filter(function(p) {
      return p.name.toLowerCase().includes(query) ||
             (p.preview || '').toLowerCase().includes(query);
    });
  }

  // Split: starred vs normal, both sorted by updatedAt desc
  var starred = list.filter(function(p) { return p.star; })
    .sort(function(a,b) { return (b.updatedAt||0)-(a.updatedAt||0); });
  var normal  = list.filter(function(p) { return !p.star; })
    .sort(function(a,b) { return (b.updatedAt||0)-(a.updatedAt||0); });

  var container = document.getElementById('profilesList');
  if (!container) return;

  // Afficher skeleton si chargement cloud en cours
  if (container.dataset.loading === 'true') {
    container.innerHTML =
      '<div class="skeleton-card" style="margin:8px 12px"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-line w-80"></div><div class="skeleton skeleton-line w-60"></div></div>'.repeat(2);
    return;
  }
  if (list.length === 0) {
    container.innerHTML =
      '<div class="profiles-empty">' +
        '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>' +
        '<p>' + (query ? _tp('app.profiles.nomatch') + '<br><strong>' + escHtml(query) + '</strong>' : _tp('app.profiles.empty') + '<br>' + _tp('app.profiles.empty.cta')) + '</p>' +
      '</div>';
    return;
  }

  function renderGroup(items, label) {
    if (!items.length) return '';
    var html = '';
    if (label) html += '<div class="profiles-section-label">' + label + '</div>';
    html += items.map(function(p) {
      var isActive = (p.id === activeProfileId);
      var grad     = profileGradient(p.id);
      var tplName  = p.tpl || '';
      return '<div class="pf-card' + (isActive ? ' active' : '') + '" data-id="' + p.id + '">' +
        '<div class="pf-card-head" style="background:' + grad + '">' +
          (isActive ? '<div class="pf-card-active-dot">Actif</div>' : '') +
          '<div class="pf-card-avatar">' + escHtml(p.thumb || '?') + '</div>' +
          '<div class="pf-card-actions">' +
            '<button class="pf-btn pf-star' + (p.star ? ' starred' : '') + '" data-id="' + p.id + '" title="Favori">' +
              '<svg width="11" height="11" viewBox="0 0 24 24" fill="' + (p.star ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
            '</button>' +
            '<button class="pf-btn pf-rename" data-id="' + p.id + '" title="Renommer">' +
              '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
            '</button>' +
            '<button class="pf-btn pf-dup" data-id="' + p.id + '" title="Dupliquer">' +
              '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>' +
            '</button>' +
            '<button class="pf-btn pf-del" data-id="' + p.id + '" title="Supprimer">' +
              '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="pf-card-body">' +
          '<div class="pf-card-name">' + escHtml(p.name) + (p.star ? '<span class="profile-star-icon">★</span>' : '') + '</div>' +
          '<div class="pf-card-preview">' + escHtml(p.preview || 'Nouveau CV') + '</div>' +
        '</div>' +
        '<div class="pf-card-foot">' +
          '<div class="pf-card-date">' +
            '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
            fmtDate(p.updatedAt) +
          '</div>' +
          (tplName ? '<span class="pf-card-tpl">' + escHtml(tplName) + '</span>' : '<span></span>') +
        '</div>' +
        '<div class="pf-card-open">' +
          (!isActive
            ? '<button class="pf-btn pf-load" data-id="' + p.id + '">Ouvrir →</button>'
            : '<button class="pf-btn pf-current" disabled>✓ CV actif</button>') +
        '</div>' +
      '</div>';
    }).join('');
    return html;
  }

  // Render with section labels only if both groups exist
  var html = '';
  if (starred.length && normal.length) {
    html += renderGroup(starred, '⭐ Favoris');
    html += renderGroup(normal, '📅 Récents');
  } else {
    html += renderGroup(starred.concat(normal), '');
  }
  container.innerHTML = html;

  // Wire events
  container.querySelectorAll('.pf-card').forEach(function(item) {
    var id = item.dataset.id;
    item.addEventListener('click', function(e) {
      if (e.target.closest('.pf-card-actions') || e.target.closest('.pf-card-open')) return;
      loadProfileAndClose(id);
    });
  });
  container.querySelectorAll('.pf-load').forEach(function(btn) {
    btn.addEventListener('click', function(e) { e.stopPropagation(); loadProfileAndClose(btn.dataset.id); });
  });
  container.querySelectorAll('.pf-star').forEach(function(btn) {
    btn.addEventListener('click', function(e) { e.stopPropagation(); toggleStar(btn.dataset.id); });
  });
  container.querySelectorAll('.pf-rename').forEach(function(btn) {
    btn.addEventListener('click', function(e) { e.stopPropagation(); renameProfile(btn.dataset.id); });
  });
  container.querySelectorAll('.pf-dup').forEach(function(btn) {
    btn.addEventListener('click', function(e) { e.stopPropagation(); duplicateProfile(btn.dataset.id); });
  });
  container.querySelectorAll('.pf-del').forEach(function(btn) {
    btn.addEventListener('click', function(e) { e.stopPropagation(); deleteProfile(btn.dataset.id); });
  });
}

function loadProfileAndClose(id, options) {
  // Save current first
  if (!options || !options.skipSave) saveCurrentProfile();
  var ok = restoreProfile(id);
  if (ok) {
    closeProfilesModal();
    goToStep(1);
    updateActiveProfileName();
    showToast(t('msgCvLoaded'), 'ok');
  }
}

function toggleStar(id) {
  var list = getAllProfiles();
  var p = list.find(function(x) { return x.id === id; });
  if (p) {
    p.star = !p.star;
    p.updatedAt = Date.now();
    saveAllProfiles(list);
    renderProfilesList();
    syncProfilesSoon();
  }
}

function renameProfile(id) {
  var list = getAllProfiles();
  var p = list.find(function(x) { return x.id === id; });
  if (!p) return;
  var name = window.prompt(t('promptRenameCv'), p.name);
  if (name && name.trim()) {
    p.name = name.trim();
    p.updatedAt = Date.now();
    saveAllProfiles(list);
    if (id === activeProfileId) updateActiveProfileName();
    renderProfilesList();
    syncProfilesSoon();
  }
}

function duplicateProfile(id) {
  var data = getProfileData(id);
  var list = getAllProfiles();
  var orig = list.find(function(x) { return x.id === id; });
  if (!data || !orig) return;

  var newId = generateId();
  var newMeta = {
    id:        newId,
    name:      orig.name + ' (copy)',
    star:      false,
    tpl:       orig.tpl || data.tpl || 'classic',
    updatedAt: Date.now(),
    preview:   orig.preview,
    thumb:     orig.thumb
  };
  list.push(newMeta);
  saveAllProfiles(list);
  saveProfileData(newId, data);

  // Copy photo if exists
  var photo = localStorage.getItem(profileStore().profilePhotoKey(id));
  if (photo) {
    try { localStorage.setItem(profileStore().profilePhotoKey(newId), photo); } catch(e) {}
  }
  renderProfilesList();
  syncProfilesSoon();
  showToast(t('msgCvDuplicated'), 'ok');
}

function deleteProfile(id) {
  var list = getAllProfiles();
  if (list.length <= 1) {
    showToast(t('msgCantDeleteLast'), 'err');
    return;
  }
  var p = list.find(function(x) { return x.id === id; });
  if (!p) return;
  if (!window.confirm(t('msgDeleteConfirm').replace('{n}', p.name))) return;

  list = list.filter(function(x) { return x.id !== id; });
  saveAllProfiles(list);
  deleteProfileData(id);

  // Supprimer aussi du cloud si connecté
  if (typeof CVSync !== 'undefined') {
    CVSync.deleteFromCloud(id);
  }

  // If deleted active, switch to first remaining
  if (id === activeProfileId) {
    loadProfileAndClose(list[0].id, { skipSave: true });
  } else {
    renderProfilesList();
  }
  showToast(t('msgCvDeleted'), 'ok');
}

function createProfileFromModal() {
  // Save current first
  saveCurrentProfile();
  var name = window.prompt(t('promptNewCv'), 'CV ' + (getAllProfiles().length + 1));
  if (!name || !name.trim()) return;
  var id = createNewProfile(name.trim());
  restoreProfile(id);
  syncProfilesSoon();
  closeProfilesModal();
  goToStep(1);
  updateActiveProfileName();
  showToast(t('msgCvCreated'), 'ok');
}

function escHtml(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ══════════════════════════════════════════════
   OVERRIDE scheduleSave to save to active profile
══════════════════════════════════════════════ */
// We override the old doSave to use profile system
function doSave() {
  saveCurrentProfile();
}

function clearAllData() {
  if (!window.confirm(t('confirmClear'))) return;
  var id = activeProfileId || getActiveId();
  if (!id) return;

  var blank = {
    version: 5,
    uiLang: uiLang,
    cvLang: cvLang,
    tpl: currentTemplate || 'classic',
    usePhoto: false,
    fields: {},
    exps: [],
    edus: [],
    langs: [],
    skills: [],
    soft: [],
    projs: [],
    certs: [],
    hobbies: [],
    customize: (typeof getCustomizeState === 'function') ? getCustomizeState() : null
  };

  saveProfileData(id, blank);
  localStorage.removeItem(profileStore().profilePhotoKey(id));
  localStorage.removeItem(profileStore().profileThumbKey(id));

  var list = getAllProfiles();
  var meta = list.find(function(p) { return p && p.id === id; });
  if (meta) {
    meta.updatedAt = Date.now();
    meta.preview = 'Nouveau CV';
    meta.thumb = '+';
    meta.tpl = blank.tpl;
    saveAllProfiles(list);
  }

  restoreProfile(id);
  updateActiveProfileName();
  if (typeof renderCV === 'function') renderCV();
  if (typeof CVSync !== 'undefined') setTimeout(function() { CVSync.push(); }, 300);
  showToast(t('msgSaved'), 'ok');
}
