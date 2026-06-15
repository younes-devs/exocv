/* ── customize-advanced.js ── */
'use strict';

/* ══════════════════════════════════════════════
   STATE
══════════════════════════════════════════════ */
var _advCVData   = null;
var _advTemplate = 'classic';
var _advSettings = {
  density:      'normal',
  photoShape:   'round',
  divider:      'thin',
  fontSize:     'normal',   /* 'small' | 'normal' | 'large' */
  langStyle:    'text',     /* 'text'  | 'bars'  */
  sectionIcons: true,
  sectionOrder: null,       /* null = default, or array of keys */
  dateFormat:   'short'     /* 'short' | 'long' | 'numeric' | 'year' */
};

/* ══════════════════════════════════════════════
   SECTION DEFINITIONS
══════════════════════════════════════════════ */
var ADV_SECTION_DEFS = [
  { key:'summary',    label:'Résumé / Profil',         match:/profil|summary|résumé|resume|الملخص|perfil|profess.*profil/i },
  { key:'experience', label:'Expérience',              match:/expérience|experience|berufserf|خبرة|experiencia|emploi|poste|career/i },
  { key:'education',  label:'Formation',               match:/formation|education|ausbildung|تعليم|formación|school|univ|dipl/i },
  { key:'skills',     label:'Compétences techniques',  match:/technique|technical|competencias.?técn|technische.?fähig|تقنية/i },
  { key:'soft',       label:'Soft Skills',             match:/comportement|soft.?skill|interperson|soziale|شخصية|habilidades/i },
  { key:'languages',  label:'Langues',                 match:/langues|languages|sprachen|اللغات|idiomas/i },
  { key:'projects',   label:'Projets',                 match:/projets|projects|projekte|مشاريع|proyectos/i },
  { key:'certs',      label:'Certifications',          match:/certif|zertif|شهادات/i },
  { key:'hobbies',    label:'Loisirs',                 match:/intérêt|interests|interessen|اهتمامات|intereses|loisir|hobb/i }
];

var ADV_DEFAULT_ORDER = ['summary','experience','education','skills','soft','languages','projects','certs','hobbies'];

/* Map section key → i18n key used in cv-render (tc()) */
var ADV_TITLE_MAP = [
  { sectionKey:'summary',    i18nKey:'cvSum'      },
  { sectionKey:'experience', i18nKey:'cvExp'      },
  { sectionKey:'education',  i18nKey:'cvEdu'      },
  { sectionKey:'skills',     i18nKey:'cvSkills'   },
  { sectionKey:'soft',       i18nKey:'cvSoft'     },
  { sectionKey:'languages',  i18nKey:'cvLangs'    },
  { sectionKey:'projects',   i18nKey:'cvProjects' },
  { sectionKey:'certs',      i18nKey:'cvCerts'    },
  { sectionKey:'hobbies',    i18nKey:'cvHobbies'  }
];

/* ══════════════════════════════════════════════
   SECTION ICONS MAP
══════════════════════════════════════════════ */
var ADV_ICONS = {
  summary:    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  experience: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg>',
  education:  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  skills:     '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>',
  soft:       '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',
  languages:  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/></svg>',
  projects:   '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>',
  certs:      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>',
  hobbies:    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>'
};

/* ══════════════════════════════════════════════
   OVERRIDES
══════════════════════════════════════════════ */
function collectCVData()  { return _advCVData || {}; }
function scheduleSave()   { /* no-op */ }
function doSave()         { /* no-op */ }

/* ── fmtDate override — applies dateFormat setting ──
   NOTE: uses a var assignment (not a function declaration) to avoid hoisting.
   A function declaration would be hoisted before the script runs, making
   _origFmtDate capture itself and causing infinite recursion. */
var _SHORT_MONTHS = {
  fr: ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'],
  en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  ar: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
  es: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'],
  de: ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez']
};
var _LONG_MONTHS = {
  fr: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
  en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  ar: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
  es: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],
  de: ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
};
/* Assign via window to override the global without a hoisted function declaration */
window.fmtDate = function fmtDate(s) {
  if (!s) return '';
  if (!/^\d{4}-\d{2}$/.test(s)) return s; /* pass through non-YYYY-MM strings */
  var parts = s.split('-');
  var y = parts[0], m = parseInt(parts[1], 10) - 1;
  var fmt = (_advSettings && _advSettings.dateFormat) || 'short';
  switch (fmt) {
    case 'short':   return (_SHORT_MONTHS[cvLang] || _SHORT_MONTHS.fr)[m] + ' ' + y;
    case 'long':    return (_LONG_MONTHS[cvLang]  || _LONG_MONTHS.fr)[m]  + ' ' + y;
    case 'numeric': return (m + 1).toString().padStart(2, '0') + '/' + y;
    case 'year':    return y;
  }
  return (_SHORT_MONTHS[cvLang] || _SHORT_MONTHS.fr)[m] + ' ' + y;
};

/* ══════════════════════════════════════════════
   RENDER PREVIEW
══════════════════════════════════════════════ */
function advRender() {
  if (!_advCVData) return;
  currentTemplate = _advTemplate;
  var d   = _advCVData;
  var tpl = _advTemplate;
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  var html = '';
  switch (tpl) {
    case 'modern':    html = renderModern(d);    break;
    case 'minimal':   html = renderMinimal(d);   break;
    case 'executive': html = renderExecutive(d); break;
    case 'tech':      html = renderTech(d);      break;
    case 'timeline':  html = renderTimeline(d);  break;
    case 'elegant':   html = renderElegant(d);   break;
    case 'bold':      html = renderBold(d);      break;
    case 'compact':   html = renderCompact(d);   break;
    case 'split':     html = renderSplit(d);     break;
    case 'noir':      html = renderNoir(d);      break;
    case 'terra':     html = renderTerra(d);     break;
    case 'grid':      html = renderGrid(d);      break;
    case 'studio':    html = renderStudio(d);    break;
    case 'signature': html = renderSignature(d); break;
    case 'classic':
    default:          html = renderClassic(d);   break;
  }
  container.innerHTML = html;
  applyCustomStyles();
  advApplySettings();
  /* Post-process DOM features */
  _advPostProcess();
  fitPreview();
  /* Notify mobile tab that preview changed */
  advMarkPreviewDirty();
}

/* Override renderCV so color/font pickers trigger advRender */
function renderCV() { advRender(); }

/* ══════════════════════════════════════════════
   POST-PROCESS (lang bars/rings, icons, section order)
══════════════════════════════════════════════ */
function _advPostProcess() {
  if (_advSettings.langStyle === 'bars')  _applyLangBars();
  if (_advSettings.langStyle === 'rings') _applyLangRings();
  if (_advSettings.sectionIcons)         _applySectionIcons();
  if (_advSettings.sectionOrder)         _applySectionOrder();
}

/* ── Language dots (●●●○○) ── */
function _levelToDots(idx) {
  /* levels array in i18n.js goes lowest→highest (0=Notions … 5=Langue maternelle)
     so dots go 1→2→3→4→5→5 */
  var filled = [1, 2, 3, 4, 5, 5][Math.min(idx || 0, 5)];
  var html = ' <span class="cv-lang-dots">';
  for (var i = 0; i < 5; i++) {
    html += '<span class="cv-ld' + (i < filled ? ' cv-ld-on' : '') + '"></span>';
  }
  return html + '</span>';
}

function _applyLangBars() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  var langs = (_advCVData && _advCVData.langs) ? _advCVData.langs : [];
  container.querySelectorAll('.cv-lang-item').forEach(function(item, i) {
    var levelEl = item.querySelector('.cv-lang-level');
    if (!levelEl || !langs[i]) return;
    levelEl.innerHTML = _levelToDots(langs[i].levelIdx);
  });
}

/* ── Language rings (SVG arc) ── */
function _levelToRing(idx) {
  /* circumference of r=7 circle ≈ 44 px */
  var filled = [1, 2, 3, 4, 5, 5][Math.min(idx || 0, 5)];
  var circ   = 43.98;
  var dash   = (filled / 5 * circ).toFixed(2);
  return ' <span class="cv-lang-ring-wrap" aria-hidden="true">' +
    '<svg class="cv-lang-ring" width="20" height="20" viewBox="0 0 20 20">' +
      '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.5" class="cv-ring-track"/>' +
      '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.5" ' +
        'stroke-dasharray="' + dash + ' ' + circ + '" stroke-linecap="round" ' +
        'transform="rotate(-90 10 10)" class="cv-ring-fill"/>' +
    '</svg>' +
  '</span>';
}

function _applyLangRings() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  var langs = (_advCVData && _advCVData.langs) ? _advCVData.langs : [];
  container.querySelectorAll('.cv-lang-item').forEach(function(item, i) {
    var levelEl = item.querySelector('.cv-lang-level');
    if (!levelEl || !langs[i]) return;
    levelEl.innerHTML = _levelToRing(langs[i].levelIdx);
  });
}

/* ── Section icons ── */
function _getSectionIcon(titleText) {
  var t = titleText || '';
  for (var key in ADV_ICONS) {
    var def = ADV_SECTION_DEFS.find(function(d){ return d.key === key; });
    if (def && def.match.test(t)) return ADV_ICONS[key];
  }
  return null;
}

function _applySectionIcons() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  container.querySelectorAll('.cv-section-title').forEach(function(el) {
    if (el.querySelector('.cv-sec-icon')) return;
    var icon = _getSectionIcon(el.textContent);
    if (!icon) return;
    var span = document.createElement('span');
    span.className = 'cv-sec-icon';
    span.innerHTML = icon;
    el.insertBefore(span, el.firstChild);
  });
}

/* ── Section order ── */
function _getSectionKeyForEl(sectionEl) {
  var titleEl = sectionEl.querySelector('.cv-section-title');
  if (!titleEl) return null;
  var text = titleEl.textContent || '';
  for (var i = 0; i < ADV_SECTION_DEFS.length; i++) {
    if (ADV_SECTION_DEFS[i].match.test(text)) return ADV_SECTION_DEFS[i].key;
  }
  return null;
}

/* Templates with a fixed sidebar — sections in sidebar are .cv-sb-section,
   not .cv-section, so only the main column is reorderable */
var ADV_SIDEBAR_TPLS = ['modern', 'split', 'studio', 'signature'];

function _isSidebarTemplate() {
  return ADV_SIDEBAR_TPLS.indexOf(_advTemplate) >= 0;
}

function _applySectionOrder() {
  var order = _advSettings.sectionOrder;
  /* null means user never dragged → leave template's natural order intact */
  if (!order || !order.length) return;
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;

  /* Collect ALL .cv-section elements, then group by their direct parent.
     This works for every template regardless of wrapper class names. */
  var allSections = Array.from(container.querySelectorAll('.cv-section'));
  if (allSections.length < 2) return;

  /* Group by parent node — find the parent with the most sections */
  var groups = [];
  allSections.forEach(function(sec) {
    var p = sec.parentNode;
    var g = groups.filter(function(x){ return x.parent === p; })[0];
    if (g) g.sections.push(sec);
    else groups.push({ parent: p, sections: [sec] });
  });
  groups.sort(function(a, b){ return b.sections.length - a.sections.length; });
  var group = groups[0];
  if (!group || group.sections.length < 2) return;

  /* Build key→element map */
  var map = {};
  group.sections.forEach(function(sec) {
    var k = _getSectionKeyForEl(sec);
    if (k) map[k] = sec;
  });

  /* Safety check: if fewer than 2 keys in the order match actual sections,
     the saved order is stale/irrelevant — leave the CV unchanged */
  var matches = order.filter(function(k){ return !!map[k]; }).length;
  if (matches < 2) return;

  /* Append in desired order */
  var parent = group.parent;
  var appended = {};
  order.forEach(function(key) {
    if (map[key] && !appended[key]) {
      parent.appendChild(map[key]);
      appended[key] = true;
    }
  });
  /* Sections not in order list go last */
  group.sections.forEach(function(sec) {
    var k = _getSectionKeyForEl(sec);
    if (!k || !appended[k]) parent.appendChild(sec);
  });
}

/* ══════════════════════════════════════════════
   APPLY ADVANCED CSS
══════════════════════════════════════════════ */
function advApplySettings() {
  var old = document.getElementById('cv-adv-style');
  if (old) old.parentNode.removeChild(old);
  var css = [];
  var s = _advSettings;

  /* Density */
  if (s.density === 'compact') {
    css.push('.cv-section{margin-bottom:10px!important}');
    css.push('.cv-entry{margin-bottom:7px!important;padding-bottom:7px!important}');
  } else if (s.density === 'airy') {
    css.push('.cv-section{margin-bottom:30px!important}');
    css.push('.cv-entry{margin-bottom:20px!important;padding-bottom:20px!important}');
  }

  /* Photo shape */
  if (s.photoShape === 'square') css.push('.cv-photo{border-radius:6px!important}');
  else                            css.push('.cv-photo{border-radius:50%!important}');

  /* Dividers */
  if (s.divider === 'thick')     css.push('.cv-section-title{border-bottom-width:3px!important}');
  else if (s.divider === 'none') css.push('.cv-section-title{border-bottom:none!important;padding-bottom:0!important}');

  /* Font size */
  if (s.fontSize === 'small') {
    css.push('#cvPreviewScaler .cv-name{font-size:1.55rem!important}');
    css.push('#cvPreviewScaler .cv-job-title{font-size:.8rem!important}');
    css.push('#cvPreviewScaler .cv-section-title{font-size:.62rem!important}');
    css.push('#cvPreviewScaler .cv-entry-title{font-size:.83rem!important}');
    css.push('#cvPreviewScaler .cv-entry-body,#cvPreviewScaler .cv-summary,#cvPreviewScaler .cv-entry-meta{font-size:.74rem!important}');
  } else if (s.fontSize === 'large') {
    css.push('#cvPreviewScaler .cv-name{font-size:2.3rem!important}');
    css.push('#cvPreviewScaler .cv-job-title{font-size:1rem!important}');
    css.push('#cvPreviewScaler .cv-section-title{font-size:.83rem!important}');
    css.push('#cvPreviewScaler .cv-entry-title{font-size:1.05rem!important}');
    css.push('#cvPreviewScaler .cv-entry-body,#cvPreviewScaler .cv-summary,#cvPreviewScaler .cv-entry-meta{font-size:.9rem!important}');
  }

  /* Section icon spacing */
  if (s.sectionIcons) {
    css.push('.cv-sec-icon{display:inline-flex;align-items:center;margin-right:6px;opacity:.75;vertical-align:middle}');
  }

  /* Language dots — inherit text color of the template automatically */
  css.push('.cv-lang-dots{display:inline-flex;gap:3px;margin-left:6px;vertical-align:middle}');
  css.push('.cv-ld{width:8px;height:8px;border-radius:50%;background:currentColor;opacity:.2}');
  css.push('.cv-ld-on{background:currentColor;opacity:.85}');

  /* Language rings — SVG arc, color set per-template for max contrast */
  css.push('.cv-lang-ring-wrap{display:inline-flex;align-items:center;margin-left:5px;vertical-align:middle}');
  css.push('.cv-lang-ring{display:block;overflow:visible}');
  css.push('.cv-ring-track{opacity:.18}');
  css.push('.cv-ring-fill{opacity:.92}');
  /* Dark-background templates → white rings */
  css.push('.cv-modern-layout .cv-lang-ring-wrap,.cv-split-layout .cv-lang-ring-wrap,.cv-noir-layout .cv-lang-ring-wrap{color:#fff!important}');
  /* Light-background templates → neutral dark rings (override any gold/accent color) */
  css.push('.cv-classic .cv-lang-ring-wrap,.cv-minimal-layout .cv-lang-ring-wrap,.cv-executive .cv-lang-ring-wrap,.cv-tech-layout .cv-lang-ring-wrap,.cv-timeline-layout .cv-lang-ring-wrap,.cv-elegant .cv-lang-ring-wrap,.cv-bold-layout .cv-lang-ring-wrap,.cv-compact-layout .cv-lang-ring-wrap,.cv-terra-layout .cv-lang-ring-wrap,.cv-grid-layout .cv-lang-ring-wrap,.cv-studio-layout .cv-lang-ring-wrap,.cv-signature-layout .cv-lang-ring-wrap{color:#2d2d2d!important}');

  if (!css.length) return;
  var style = document.createElement('style');
  style.id = 'cv-adv-style';
  style.textContent = css.join('\n');
  document.head.appendChild(style);
}

/* ══════════════════════════════════════════════
   SAVE SETTINGS
══════════════════════════════════════════════ */
function advSave() {
  var activeIdForKeys = (typeof getAdvancedActiveProfileId === 'function') ? getAdvancedActiveProfileId() : '';
  var customizeState = (typeof getCustomizeState === 'function') ? getCustomizeState() : null;
  localStorage.setItem(getAdvancedSettingsKey(activeIdForKeys), JSON.stringify(_advSettings));

  var state = {
    activeId: activeIdForKeys,
    data: _advCVData || null,
    tpl: _advTemplate,
    cvLang: (typeof cvLang !== 'undefined') ? cvLang : 'fr',
    uiLang: (typeof uiLang !== 'undefined') ? uiLang : 'fr',
    customize: customizeState,
    updatedAt: Date.now()
  };
  localStorage.setItem(getAdvancedStateKey(activeIdForKeys), JSON.stringify(state));

  /* Also persist to active profile so the builder loads fresh values on return */
  try {
    var activeId = activeIdForKeys;
    if (!activeId || !window.ExoCVStorage || !window.ExoCVStorage.profileKey) {
      advScheduleCloudSync();
      return;
    }
    var key = window.ExoCVStorage.profileKey(activeId);
    var profRaw = localStorage.getItem(key);
    var prof = profRaw ? JSON.parse(profRaw) : null;
    if (!prof || typeof prof !== 'object') {
      var d = _advCVData || {};
      prof = {
        version: 5,
        uiLang: (typeof uiLang !== 'undefined') ? uiLang : 'fr',
        cvLang: (typeof cvLang !== 'undefined') ? cvLang : 'fr',
        tpl: _advTemplate || 'classic',
        usePhoto: !!d.photo,
        fields: {
          firstName: d.firstName || '',
          lastName: d.lastName || '',
          jobTitle: d.jobTitle || '',
          email: d.email || '',
          phone: d.phone || '',
          city: d.city || '',
          country: d.country || '',
          linkedin: d.linkedin || '',
          website: d.website || '',
          summary: d.summary || ''
        },
        exps: d.exps || [],
        edus: d.edus || [],
        skills: d.skills || [],
        soft: d.soft || [],
        langs: d.langs || [],
        projs: d.projs || [],
        certs: d.certs || [],
        hobbies: d.hobbies || []
      };
    }
    prof.tpl = _advTemplate;
    prof.uiLang = (typeof uiLang !== 'undefined') ? uiLang : prof.uiLang;
    prof.cvLang = (typeof cvLang !== 'undefined') ? cvLang : prof.cvLang;
    if (customizeState) prof.customize = customizeState;
    localStorage.setItem(key, JSON.stringify(prof));

    if (activeId && window.ExoCVStorage && window.ExoCVStorage.profilesKey) {
      var listRaw = localStorage.getItem(window.ExoCVStorage.profilesKey());
      var list = listRaw ? JSON.parse(listRaw) : [];
      var meta = list.find(function(p) { return p && p.id === activeId; });
      if (meta) {
        meta.tpl = _advTemplate;
        meta.updatedAt = Date.now();
        localStorage.setItem(window.ExoCVStorage.profilesKey(), JSON.stringify(list));
      }
    }
  } catch(e) {}
  advScheduleCloudSync();
}

function advSyncToMain() {
  advSave();
}

function advCollectLocalProfilesForSync() {
  if (!window.ExoCVStorage || !window.ExoCVStorage.profilesKey) return null;
  var profiles = [];
  var data = {};
  var photos = {};
  try {
    profiles = JSON.parse(localStorage.getItem(window.ExoCVStorage.profilesKey()) || '[]');
    if (!Array.isArray(profiles) || !profiles.length) return null;
    profiles.forEach(function(meta) {
      if (!meta || !meta.id) return;
      var raw = localStorage.getItem(window.ExoCVStorage.profileKey(meta.id));
      if (raw) data[meta.id] = JSON.parse(raw);
      var photo = localStorage.getItem(window.ExoCVStorage.profilePhotoKey(meta.id));
      if (photo) photos[meta.id] = photo;
    });
    return { profiles: profiles, data: data, photos: photos };
  } catch(e) {
    return null;
  }
}

function advPushCloudSync(keepalive) {
  if (!advIsAuthed() || typeof Auth === 'undefined' || !Auth.getToken()) return;
  var payload = advCollectLocalProfilesForSync();
  if (!payload) return;
  try {
    fetch((typeof EXOCV_API !== 'undefined' ? EXOCV_API : '') + '/cv/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + Auth.getToken(),
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(payload),
      keepalive: !!keepalive
    }).catch(function() {});
  } catch(e) {}
}

function advScheduleCloudSync() {
  clearTimeout(advScheduleCloudSync._timer);
  advScheduleCloudSync._timer = setTimeout(function() {
    advPushCloudSync(false);
  }, 5000);
}

/* ══════════════════════════════════════════════
   OPTION BUTTONS (generic)
══════════════════════════════════════════════ */
function wireOptions(containerId, settingKey) {
  var container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll('.adv-opt-btn').forEach(function(btn) {
    if (btn.dataset.value === String(_advSettings[settingKey])) {
      container.querySelectorAll('.adv-opt-btn').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
    }
    btn.addEventListener('click', function() {
      container.querySelectorAll('.adv-opt-btn').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      _advSettings[settingKey] = btn.dataset.value;
      advSave();
      advRender();
    });
  });
}

/* ══════════════════════════════════════════════
   TEMPLATE GRID
══════════════════════════════════════════════ */
var ADV_TEMPLATES = [
  { id:'classic',   label:'Classic'   },
  { id:'modern',    label:'Modern'    },
  { id:'studio',    label:'Studio'    },
  { id:'minimal',   label:'Minimal'   },
  { id:'executive', label:'Executive' },
  { id:'tech',      label:'Tech'      },
  { id:'timeline',  label:'Timeline'  },
  { id:'elegant',   label:'Elegant'   },
  { id:'signature', label:'Signature' },
  { id:'bold',      label:'Bold'      },
  { id:'compact',   label:'Compact'   },
  { id:'split',     label:'Split'     },
  { id:'noir',      label:'Noir'      },
  { id:'terra',     label:'Terra'     },
  { id:'grid',      label:'Grid'      }
];

function renderTemplateGrid() {
  var container = document.getElementById('templateGrid');
  if (!container) return;
  var html = '';
  ADV_TEMPLATES.forEach(function(tpl) {
    var active = (_advTemplate === tpl.id) ? ' active' : '';
    html += '<button class="adv-tpl-btn' + active + '" data-tpl="' + tpl.id + '" title="' + tpl.label + '">' +
              '<div class="adv-tpl-thumb adv-tpl-' + tpl.id + '"></div>' +
              '<span class="adv-tpl-label">' + tpl.label + '</span>' +
            '</button>';
  });
  container.innerHTML = html;
  container.querySelectorAll('.adv-tpl-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      container.querySelectorAll('.adv-tpl-btn').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      _advTemplate = btn.dataset.tpl;
      /* Apply template default color — same logic as builder */
      if (typeof applyTemplateDefaultColor === 'function') applyTemplateDefaultColor(_advTemplate);
      advSave();
      advRender();
      renderSectionOrderList(); /* update note + locked items for new template */
    });
  });
}

/* ══════════════════════════════════════════════
   SECTION ICONS TOGGLE
══════════════════════════════════════════════ */
function wireSectionIconsToggle() {
  var cb = document.getElementById('sectionIconsCheck');
  if (!cb) return;
  cb.checked = !!_advSettings.sectionIcons;
  cb.addEventListener('change', function() {
    _advSettings.sectionIcons = cb.checked;
    advSave();
    advRender();
  });
}

/* ══════════════════════════════════════════════
   SECTION ORDER — DRAG & DROP
══════════════════════════════════════════════ */
function _getActiveSections() {
  var d = _advCVData || {};
  var active = [];
  if (d.summary && d.summary.trim()) active.push('summary');
  if (d.exps   && d.exps.length)     active.push('experience');
  if (d.edus   && d.edus.length)     active.push('education');
  if (d.skills && d.skills.length)   active.push('skills');
  if (d.soft   && d.soft.length)     active.push('soft');
  if (d.langs  && d.langs.length)    active.push('languages');
  if (d.projs  && d.projs.length)    active.push('projects');
  if (d.certs  && d.certs.length)    active.push('certs');
  if (d.hobbies && d.hobbies.length) active.push('hobbies');
  return active;
}

/* Sections that live in the sidebar for multi-column templates (not reorderable) */
var ADV_SIDEBAR_KEYS = ['skills', 'soft', 'languages', 'hobbies'];

function renderSectionOrderList() {
  var listEl   = document.getElementById('sectionOrderList');
  var noteEl   = document.getElementById('sectionOrderNote');
  if (!listEl) return;

  var isSidebar = _isSidebarTemplate();

  /* Show/hide the sidebar note */
  if (noteEl) {
    noteEl.style.display = isSidebar ? 'flex' : 'none';
  }

  var active = _getActiveSections();

  /* For sidebar templates, sidebar sections are fixed — exclude from drag list */
  var draggable = isSidebar
    ? active.filter(function(k){ return ADV_SIDEBAR_KEYS.indexOf(k) < 0; })
    : active;

  if (!draggable.length) {
    listEl.innerHTML = '<li class="adv-section-empty">Aucune section détectée</li>';
    /* Sidebar sections shown as locked below */
    if (isSidebar) _renderSidebarLockedItems(listEl, active);
    return;
  }

  /* Merge saved order with draggable sections */
  var saved   = _advSettings.sectionOrder || ADV_DEFAULT_ORDER;
  var ordered = saved.filter(function(k){ return draggable.indexOf(k) >= 0; });
  draggable.forEach(function(k){ if (ordered.indexOf(k) < 0) ordered.push(k); });

  listEl.innerHTML = '';
  ordered.forEach(function(key) {
    var def = ADV_SECTION_DEFS.find(function(d){ return d.key === key; });
    if (!def) return;
    var li = document.createElement('li');
    li.className = 'adv-section-item';
    li.setAttribute('draggable', 'true');
    li.dataset.key = key;
    li.innerHTML =
      '<span class="adv-section-drag" aria-hidden="true">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="5" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="19" r="1" fill="currentColor"/><circle cx="15" cy="5" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="19" r="1" fill="currentColor"/></svg>' +
      '</span>' +
      (ADV_ICONS[key] ? '<span class="adv-section-icon-mini">' + ADV_ICONS[key] + '</span>' : '') +
      '<span class="adv-section-name">' + def.label + '</span>';
    listEl.appendChild(li);
  });

  /* For sidebar templates, show locked items below with a lock icon */
  if (isSidebar) _renderSidebarLockedItems(listEl, active);

  _wireSectionDragDrop(listEl);
}

function _renderSidebarLockedItems(listEl, active) {
  var sidebarActive = active.filter(function(k){ return ADV_SIDEBAR_KEYS.indexOf(k) >= 0; });
  if (!sidebarActive.length) return;
  sidebarActive.forEach(function(key) {
    var def = ADV_SECTION_DEFS.find(function(d){ return d.key === key; });
    if (!def) return;
    var li = document.createElement('li');
    li.className = 'adv-section-item adv-section-locked';
    li.innerHTML =
      '<span class="adv-section-drag" aria-hidden="true">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
      '</span>' +
      (ADV_ICONS[key] ? '<span class="adv-section-icon-mini">' + ADV_ICONS[key] + '</span>' : '') +
      '<span class="adv-section-name">' + def.label + '</span>' +
      '<span class="adv-section-sidebar-tag">barre latérale</span>';
    listEl.appendChild(li);
  });
}

function _wireSectionDragDrop(list) {
  var dragging = null;
  var moved    = false; /* true only if item was actually repositioned */

  list.querySelectorAll('.adv-section-item').forEach(function(item) {
    /* Desktop drag */
    item.addEventListener('dragstart', function(e) {
      dragging = item;
      moved    = false;
      item.classList.add('adv-section-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    item.addEventListener('dragend', function() {
      if (dragging) dragging.classList.remove('adv-section-dragging');
      var wasMoved = moved;
      dragging = null;
      moved    = false;
      if (wasMoved) _saveSectionOrder(list); /* only save if position actually changed */
    });
    item.addEventListener('dragover', function(e) {
      e.preventDefault();
      if (!dragging || dragging === item) return;
      var rect = item.getBoundingClientRect();
      var before = e.clientY < rect.top + rect.height / 2;
      var ref    = before ? item : item.nextSibling;
      if (dragging.nextSibling !== ref && dragging !== item) {
        list.insertBefore(dragging, ref);
        moved = true;
      }
    });

    /* Mobile touch drag */
    item.addEventListener('touchstart', function(e) {
      dragging = item;
      moved    = false;
      item.classList.add('adv-section-dragging');
    }, { passive: true });
    item.addEventListener('touchmove', function(e) {
      e.preventDefault();
      if (!dragging) return;
      var touch  = e.touches[0];
      var el     = document.elementFromPoint(touch.clientX, touch.clientY);
      var target = el && el.closest('.adv-section-item');
      if (target && target !== dragging) {
        var rect   = target.getBoundingClientRect();
        var before = touch.clientY < rect.top + rect.height / 2;
        var ref    = before ? target : target.nextSibling;
        if (dragging.nextSibling !== ref) {
          list.insertBefore(dragging, ref);
          moved = true;
        }
      }
    }, { passive: false });
    item.addEventListener('touchend', function() {
      if (dragging) dragging.classList.remove('adv-section-dragging');
      var wasMoved = moved;
      dragging = null;
      moved    = false;
      if (wasMoved) _saveSectionOrder(list); /* only save if position actually changed */
    });
  });
}

function _saveSectionOrder(list) {
  var order = [];
  list.querySelectorAll('.adv-section-item').forEach(function(item) {
    order.push(item.dataset.key);
  });
  _advSettings.sectionOrder = order;
  advSave();
  _applySectionOrder();
}

/* ══════════════════════════════════════════════
   RESET
══════════════════════════════════════════════ */
function advReset() {
  if (!window.confirm('Remettre tous les réglages par défaut ?')) return;
  _advSettings = {
    density: 'normal', photoShape: 'round', divider: 'thin',
    fontSize: 'normal', langStyle: 'text', sectionIcons: true, sectionOrder: null, dateFormat: 'short'
  };
  localStorage.removeItem(getAdvancedSettingsKey());
  /* Re-wire all controls */
  wireOptions('densityOptions',  'density');
  wireOptions('photoOptions',    'photoShape');
  wireOptions('dividerOptions',  'divider');
  wireOptions('fontSizeOptions', 'fontSize');
  wireOptions('langStyleOptions', 'langStyle');
  wireOptions('dateFormatOptions','dateFormat');
  wireSectionIconsToggle();
  renderTemplateGrid();
  renderSectionOrderList();
  if (typeof renderColorPalette === 'function') renderColorPalette();
  if (typeof renderFontPicker   === 'function') renderFontPicker();
  advRender();
}

/* ══════════════════════════════════════════════
   SECTION TITLES
══════════════════════════════════════════════ */
function buildSectionTitleInputs() {
  var container = document.getElementById('advSectionTitlesList');
  if (!container) return;

  container.innerHTML = ADV_TITLE_MAP.map(function(item) {
    var defaultTitle = (LANG[cvLang] || LANG.fr)[item.i18nKey] || item.i18nKey;
    var currentVal   = (customSectionTitles[item.i18nKey] || '');
    return '<div class="adv-title-row">' +
      '<span class="adv-title-label">' + defaultTitle + '</span>' +
      '<div class="adv-title-input-wrap">' +
        '<input class="adv-title-input" type="text"' +
          ' data-i18n-key="' + item.i18nKey + '"' +
          ' value="' + currentVal.replace(/"/g, '&quot;') + '"' +
          ' placeholder="' + defaultTitle.replace(/"/g, '&quot;') + '">' +
        (currentVal ? '<button class="adv-title-clear" data-i18n-key="' + item.i18nKey + '" type="button" aria-label="Effacer">×</button>' : '') +
      '</div>' +
    '</div>';
  }).join('');

  /* Listeners */
  container.querySelectorAll('.adv-title-input').forEach(function(input) {
    input.addEventListener('input', function() {
      var key = input.dataset.i18nKey;
      var val = input.value;
      customSectionTitles[key] = val;

      /* show/hide clear button */
      var wrap = input.parentElement;
      var btn  = wrap.querySelector('.adv-title-clear');
      if (val && !btn) {
        btn = document.createElement('button');
        btn.className = 'adv-title-clear';
        btn.dataset.i18nKey = key;
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Effacer');
        btn.textContent = '×';
        wrap.appendChild(btn);
        btn.addEventListener('click', function() { clearTitleInput(key, input, btn); });
      } else if (!val && btn) {
        btn.remove();
      }
      advRender();
      advSyncToMain();
    });
  });

  container.querySelectorAll('.adv-title-clear').forEach(function(btn) {
    var key   = btn.dataset.i18nKey;
    var input = container.querySelector('.adv-title-input[data-i18n-key="' + key + '"]');
    btn.addEventListener('click', function() { clearTitleInput(key, input, btn); });
  });
}

function clearTitleInput(key, input, btn) {
  customSectionTitles[key] = '';
  if (input) input.value = '';
  if (btn)   btn.remove();
  advRender();
  advSyncToMain();
}

/* ══════════════════════════════════════════════
   I18N
══════════════════════════════════════════════ */
function advApplyLang() {
  var lang = uiLang || 'fr';
  var map = {
    'adv-i18n-title':          'advTitle',
    'adv-i18n-layout':         'advLayout',
    'adv-i18n-density':        'advDensity',
    'adv-i18n-densityCompact': 'advDensityCompact',
    'adv-i18n-densityNormal':  'advDensityNormal',
    'adv-i18n-densityAiry':    'advDensityAiry',
    'adv-i18n-photo':          'advPhoto',
    'adv-i18n-photoRound':     'advPhotoRound',
    'adv-i18n-photoSquare':    'advPhotoSquare',
    'adv-i18n-divider':        'advDivider',
    'adv-i18n-dividerThin':    'advDividerThin',
    'adv-i18n-dividerThick':   'advDividerThick',
    'adv-i18n-dividerNone':    'advDividerNone',
    'adv-i18n-color':          'advColor',
    'adv-i18n-font':           'advFont',
    'adv-i18n-preview':        'advPreview',
    'adv-i18n-back':           'advBack',
    'adv-i18n-fontSize':       'advFontSize',
    'adv-i18n-dateFormat':     'advDateFormat',
    'adv-i18n-langStyle':      'advLangStyle',
    'adv-i18n-langText':       'advLangText',
    'adv-i18n-langBars':       'advLangBars',
    'adv-i18n-langRings':      'advLangRings',
    'adv-i18n-sectionIcons':   'advSectionIcons',
    'adv-i18n-iconsToggle':    'advIconsToggle',
    'adv-i18n-sectionOrder':   'advSectionOrder',
    'adv-i18n-dragHint':       'advDragHint',
    'adv-i18n-sidebarNote':    'advSidebarNote',
    'adv-i18n-template':          'advTemplate',
    'adv-i18n-reset':             'advReset',
    'adv-i18n-moreOptions':       'advMoreOptions',
    'adv-i18n-tabSettings':       'advTabSettings',
    'adv-i18n-tabPreview':        'advTabPreview',
    'adv-i18n-sectionTitles':     'advSectionTitles',
    'adv-i18n-sectionTitlesHint': 'advSectionTitlesHint'
  };
  Object.keys(map).forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.textContent = t(map[id]);
  });
  document.documentElement.dir  = (lang === 'ar') ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  /* rebuild section title inputs so placeholders update with language */
  buildSectionTitleInputs();
}

/* ══════════════════════════════════════════════
   MOBILE TABS
══════════════════════════════════════════════ */
function advSwitchTab(tab) {
  var layout  = document.getElementById('advLayout');
  var tabSettings = document.getElementById('advTabSettings');
  var tabPreview  = document.getElementById('advTabPreview');
  var dot     = document.getElementById('advTabDot');
  if (!layout) return;

  layout.dataset.tab = tab;
  if (tabSettings) tabSettings.classList.toggle('active', tab === 'settings');
  if (tabPreview)  tabPreview.classList.toggle('active',  tab === 'preview');

  /* Clear dot when user looks at preview */
  if (tab === 'preview') {
    if (dot) dot.classList.remove('visible');
    setTimeout(function(){ if (typeof fitPreview === 'function') fitPreview(); }, 60);
  }
}

function advMarkPreviewDirty() {
  /* Only show dot if currently on settings tab (mobile only) */
  var layout = document.getElementById('advLayout');
  if (!layout || layout.dataset.tab !== 'settings') return;
  var dot = document.getElementById('advTabDot');
  if (dot) dot.classList.add('visible');
}

/* ══════════════════════════════════════════════
   BACK TO BUILDER
══════════════════════════════════════════════ */
function advGoBack() {
  advSave();
  var activeId = getAdvancedActiveProfileId();
  var scope = (window.ExoCVStorage && window.ExoCVStorage.scope) ? window.ExoCVStorage.scope() : 'guest';
  var intent = {
    id: activeId,
    scope: scope,
    ts: Date.now()
  };
  localStorage.setItem(getAdvancedReturnKey(activeId), '1');
  try {
    sessionStorage.setItem('exocv_adv_return_intent', JSON.stringify(intent));
    sessionStorage.setItem('exocv_open_cv_lock', JSON.stringify(intent));
  } catch(e) {}
  window.location.href = 'ai-cv-builder.html';
}

/* ══════════════════════════════════════════════
   AUTH LOCK
══════════════════════════════════════════════ */
function advShowLock() {
  var lockEl    = document.getElementById('advLock');
  var contentEl = document.getElementById('advContent');
  if (lockEl)    lockEl.style.display = 'block';
  if (contentEl) contentEl.style.display = 'none';
}

function advUnlock() {
  var returnUrl = window.location.href;
  localStorage.setItem('exocv_return', returnUrl);
  window.location.href = 'login.html?return=' + encodeURIComponent(returnUrl);
}

function advIsAuthed() {
  return typeof Auth !== 'undefined' && Auth.isLoggedIn() && Auth.isVerified();
}

function advProfileSnapshot() {
  try {
    var activeId = getAdvancedActiveProfileId();
    if (!activeId || !window.ExoCVStorage || !window.ExoCVStorage.profileKey) return null;
    var raw = localStorage.getItem(window.ExoCVStorage.profileKey(activeId));
    if (!raw) return null;
    var data = JSON.parse(raw);
    var photo = window.ExoCVStorage.profilePhotoKey
      ? localStorage.getItem(window.ExoCVStorage.profilePhotoKey(activeId))
      : null;
    return {
      activeId: activeId,
      data: Object.assign({}, data.fields || {}, {
        exps: data.exps || [],
        edus: data.edus || [],
        skills: data.skills || [],
        soft: data.soft || [],
        langs: data.langs || [],
        projs: data.projs || [],
        certs: data.certs || [],
        hobbies: data.hobbies || [],
        photo: data.usePhoto ? photo : null
      }),
      tpl: data.tpl || 'classic',
      cvLang: data.cvLang || 'fr',
      uiLang: data.uiLang || (typeof uiLang !== 'undefined' ? uiLang : 'fr'),
      customize: data.customize || null
    };
  } catch(e) {
    return null;
  }
}

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function() {

  /* ── Auth guard ── */
  if (!advIsAuthed()) { advShowLock(); return; }

  /* Load CV state: the active profile is authoritative; adv_state is fallback only. */
  var activeIdForKeys = getAdvancedActiveProfileId();
  var profileState = advProfileSnapshot();
  if (profileState) {
    _advCVData = profileState.data || null;
    _advTemplate = profileState.tpl || 'classic';
    cvLang = profileState.cvLang || 'fr';
    if (profileState.uiLang && LANG[profileState.uiLang]) uiLang = profileState.uiLang;
    if (profileState.customize && typeof restoreCustomizeState === 'function') {
      restoreCustomizeState(profileState.customize);
    }
    localStorage.setItem(getAdvancedStateKey(activeIdForKeys), JSON.stringify(Object.assign({}, profileState, {
      updatedAt: Date.now()
    })));
  } else {
    var raw = localStorage.getItem(getAdvancedStateKey(activeIdForKeys));
    if (raw) {
      try {
        var state = JSON.parse(raw);
        if (state && (!state.activeId || state.activeId === activeIdForKeys)) {
          _advCVData   = state.data   || null;
          _advTemplate = state.tpl    || 'classic';
          cvLang       = state.cvLang || 'fr';
          if (state.uiLang && LANG[state.uiLang]) {
            uiLang = state.uiLang;
            localStorage.setItem('exocv-ui-lang', uiLang);
          }
          if (state.customize && typeof restoreCustomizeState === 'function') {
            restoreCustomizeState(state.customize);
          }
        }
      } catch(e) {}
    }
  }

  /* ── Override template + photo from active profile (always freshest) ── */
  /* The builder saves to the active scoped profile on every change — this ensures
     template, customize and photo selected in the builder are always
     reflected here, even via browser back/refresh */
  try {
    var activeId = getAdvancedActiveProfileId();
    if (!activeId || !window.ExoCVStorage || !window.ExoCVStorage.profileKey) return;
    var profileKey = window.ExoCVStorage.profileKey(activeId);
    var photoKey = window.ExoCVStorage.profilePhotoKey
      ? window.ExoCVStorage.profilePhotoKey(activeId)
      : '';

    var cvRaw = localStorage.getItem(profileKey);
    if (cvRaw) {
      var cvData = JSON.parse(cvRaw);
      if (cvData && cvData.tpl) _advTemplate = cvData.tpl;
      if (cvData && cvData.customize && typeof restoreCustomizeState === 'function') {
        restoreCustomizeState(cvData.customize);
      }
    }

    /* Inject photo into _advCVData if user enabled photo in builder */
    var storedPhoto = localStorage.getItem(photoKey);
    if (cvRaw && _advCVData) {
      var cvProf = JSON.parse(cvRaw);
      if (cvProf && cvProf.usePhoto && storedPhoto) {
        _advCVData.photo = storedPhoto;
      } else if (cvProf && !cvProf.usePhoto) {
        _advCVData.photo = null;
      }
    }
  } catch(e) {}

  /* ── One-time migration: clear sectionOrder saved by buggy old code ──
     Before fix, order was saved on every tap/click (not just real drags).
     We clear it once so the CV renders in its natural order. */
  if (!localStorage.getItem(getAdvancedMigrationKey())) {
    try {
      var _migRaw = localStorage.getItem(getAdvancedSettingsKey());
      if (_migRaw) {
        var _migS = JSON.parse(_migRaw);
        delete _migS.sectionOrder;
        localStorage.setItem(getAdvancedSettingsKey(), JSON.stringify(_migS));
      }
    } catch(e) {}
    localStorage.setItem(getAdvancedMigrationKey(), '1');
  }

  /* ── Load advanced settings ── */
  var advRaw = localStorage.getItem(getAdvancedSettingsKey());
  if (advRaw) {
    try { _advSettings = Object.assign(_advSettings, JSON.parse(advRaw)); } catch(e) {}
  }

  /* ── Apply lang ── */
  advApplyLang();

  /* ── Wire all controls ── */
  wireOptions('densityOptions',   'density');
  wireOptions('photoOptions',     'photoShape');
  wireOptions('dividerOptions',   'divider');
  wireOptions('fontSizeOptions',  'fontSize');
  wireOptions('langStyleOptions',  'langStyle');
  wireOptions('dateFormatOptions', 'dateFormat');
  wireSectionIconsToggle();
  renderTemplateGrid();
  renderColorPalette();
  renderFontPicker();

  /* ── Initial render ── */
  advRender();

  /* ── Section order list (after render so active sections are known) ── */
  renderSectionOrderList();

  /* ── Section title inputs ── */
  buildSectionTitleInputs();

  /* ── Mobile tabs — init default state ── */
  var _layout = document.getElementById('advLayout');
  if (_layout && !_layout.dataset.tab) _layout.dataset.tab = 'settings';

  /* ── Mobile zoom buttons ── */
  if (typeof initPreviewZoomBtns === 'function') initPreviewZoomBtns();

  /* ── Mobile scroll buttons ── */
  function wireScrollBtn(id, dx, dy) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', function() {
      var stage = document.getElementById('previewStage');
      if (stage) stage.scrollBy({ left: dx, top: dy, behavior: 'smooth' });
    });
    var _holdTimer = null, _holdInterval = null;
    btn.addEventListener('pointerdown', function() {
      _holdTimer = setTimeout(function() {
        _holdInterval = setInterval(function() {
          var stage = document.getElementById('previewStage');
          if (stage) stage.scrollBy({ left: dx, top: dy, behavior: 'auto' });
        }, 80);
      }, 350);
    });
    function stopHold(){ clearTimeout(_holdTimer); clearInterval(_holdInterval); }
    btn.addEventListener('pointerup',     stopHold);
    btn.addEventListener('pointerleave',  stopHold);
    btn.addEventListener('pointercancel', stopHold);
  }
  wireScrollBtn('advScrollUp',    0,   -100);
  wireScrollBtn('advScrollDown',  0,    100);
  wireScrollBtn('advScrollLeft', -100,    0);
  wireScrollBtn('advScrollRight', 100,    0);

  /* ── Scroll fade / hint pill ── */
  (function() {
    var aside = document.getElementById('advControlsAside');
    var fade  = document.getElementById('advControlsFade');
    var hint  = document.getElementById('advScrollHint');
    if (!aside || !fade || !hint) return;

    function updateFade() {
      var atBottom = aside.scrollHeight - aside.scrollTop - aside.clientHeight < 24;
      if (atBottom) {
        fade.classList.add('hidden');
        hint.classList.add('hidden');
      } else {
        fade.classList.remove('hidden');
        hint.classList.remove('hidden');
      }
    }

    aside.addEventListener('scroll', updateFade, { passive: true });
    hint.addEventListener('click', function() {
      aside.scrollBy({ top: 220, behavior: 'smooth' });
    });

    /* Run once after first render so initial state is correct */
    setTimeout(updateFade, 120);
  })();

  /* ── Window resize ── */
  window.addEventListener('resize', function() { fitPreview(); });
  window.addEventListener('pagehide', function() {
    advSave();
    advPushCloudSync(true);
  });
});
