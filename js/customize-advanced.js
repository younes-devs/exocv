/* ── customize-advanced.js ── */
'use strict';

/* ══════════════════════════════════════════════
   STATE
══════════════════════════════════════════════ */
var _advCVData   = null;
var _advTemplate = 'classic';
var _advSettings = { density: 'normal', photoShape: 'round', divider: 'thin' };

/* ══════════════════════════════════════════════
   OVERRIDES (must be defined before cv-render.js runs,
   but since scripts load in order and we redefine here,
   our version takes precedence at call time)
══════════════════════════════════════════════ */
function collectCVData()  { return _advCVData || {}; }
function scheduleSave()   { /* no-op on advanced page */ }
function doSave()         { /* no-op on advanced page */ }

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
    case 'classic':
    default:          html = renderClassic(d);   break;
  }
  container.innerHTML = html;
  applyCustomStyles();
  advApplySettings();
  fitPreview();
}

/* Override renderCV so color/font pickers trigger advRender */
function renderCV() { advRender(); }

/* ══════════════════════════════════════════════
   APPLY ADVANCED CSS
══════════════════════════════════════════════ */
function advApplySettings() {
  var old = document.getElementById('cv-adv-style');
  if (old) old.parentNode.removeChild(old);
  var css = [];
  var s = _advSettings;
  if (s.density === 'compact') {
    css.push('.cv-section{margin-bottom:10px!important}');
    css.push('.cv-entry{margin-bottom:7px!important;padding-bottom:7px!important}');
  } else if (s.density === 'airy') {
    css.push('.cv-section{margin-bottom:30px!important}');
    css.push('.cv-entry{margin-bottom:20px!important;padding-bottom:20px!important}');
  }
  if (s.photoShape === 'square') css.push('.cv-photo{border-radius:6px!important}');
  else                            css.push('.cv-photo{border-radius:50%!important}');
  if (s.divider === 'thick')      css.push('.cv-section-title{border-bottom-width:3px!important}');
  else if (s.divider === 'none')  css.push('.cv-section-title{border-bottom:none!important;padding-bottom:0!important}');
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
  localStorage.setItem('exocv_adv_settings', JSON.stringify(_advSettings));
  /* Also persist updated customize state so builder picks it up */
  var raw = localStorage.getItem('exocv_adv_state');
  if (raw) {
    try {
      var state = JSON.parse(raw);
      state.customize = getCustomizeState();
      localStorage.setItem('exocv_adv_state', JSON.stringify(state));
    } catch(e) {}
  }
}

/* ══════════════════════════════════════════════
   OPTION BUTTONS
══════════════════════════════════════════════ */
function wireOptions(containerId, settingKey) {
  var container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll('.adv-opt-btn').forEach(function(btn) {
    /* Restore active state from settings */
    if (btn.dataset.value === _advSettings[settingKey]) {
      container.querySelectorAll('.adv-opt-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
    }
    btn.addEventListener('click', function() {
      container.querySelectorAll('.adv-opt-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      _advSettings[settingKey] = btn.dataset.value;
      advSave();
      advApplySettings();
    });
  });
}

/* ══════════════════════════════════════════════
   I18N
══════════════════════════════════════════════ */
function advApplyLang() {
  var lang = uiLang || 'fr';
  var map = {
    'adv-i18n-title':         'advTitle',
    'adv-i18n-subtitle':      'advSubtitle',
    'adv-i18n-layout':        'advLayout',
    'adv-i18n-density':       'advDensity',
    'adv-i18n-densityCompact':'advDensityCompact',
    'adv-i18n-densityNormal': 'advDensityNormal',
    'adv-i18n-densityAiry':   'advDensityAiry',
    'adv-i18n-photo':         'advPhoto',
    'adv-i18n-photoRound':    'advPhotoRound',
    'adv-i18n-photoSquare':   'advPhotoSquare',
    'adv-i18n-divider':       'advDivider',
    'adv-i18n-dividerThin':   'advDividerThin',
    'adv-i18n-dividerThick':  'advDividerThick',
    'adv-i18n-dividerNone':   'advDividerNone',
    'adv-i18n-color':         'advColor',
    'adv-i18n-font':          'advFont',
    'adv-i18n-preview':       'advPreview',
    'adv-i18n-back':          'advBack'
  };
  Object.keys(map).forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.textContent = t(map[id]);
  });
  /* RTL for Arabic */
  document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
}

/* ══════════════════════════════════════════════
   BACK TO BUILDER
══════════════════════════════════════════════ */
function advGoBack() {
  advSave();
  localStorage.setItem('exocv_adv_return', '1');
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

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function() {

  /* ── Auth guard — same as step 6 ── */
  if (!advIsAuthed()) {
    advShowLock();
    return; /* stop init — ne pas charger le preview */
  }
  /* ── Load state ── */
  var raw = localStorage.getItem('exocv_adv_state');
  if (raw) {
    try {
      var state = JSON.parse(raw);
      _advCVData   = state.data   || null;
      _advTemplate = state.tpl    || 'classic';
      cvLang       = state.cvLang || 'fr';
      /* Restore uiLang */
      if (state.uiLang && LANG[state.uiLang]) {
        uiLang = state.uiLang;
        localStorage.setItem('exocv-ui-lang', uiLang);
      }
      /* Restore color/font */
      if (state.customize && typeof restoreCustomizeState === 'function') {
        restoreCustomizeState(state.customize);
      }
    } catch(e) {}
  }

  /* ── Load advanced settings ── */
  var advRaw = localStorage.getItem('exocv_adv_settings');
  if (advRaw) {
    try { _advSettings = Object.assign(_advSettings, JSON.parse(advRaw)); } catch(e) {}
  }

  /* ── Apply lang ── */
  advApplyLang();

  /* ── Wire option groups ── */
  wireOptions('densityOptions', 'density');
  wireOptions('photoOptions',   'photoShape');
  wireOptions('dividerOptions', 'divider');

  /* ── Init color & font pickers (reuse customize.js) ── */
  renderColorPalette();
  renderFontPicker();

  /* ── Initial render ── */
  advRender();

  /* ── Mobile zoom buttons (reuse cv-render.js logic) ── */
  if (typeof initPreviewZoomBtns === 'function') initPreviewZoomBtns();

  /* ── Mobile scroll buttons ── */
  function wireScrollBtn(id, dx, dy) {
    var btn = document.getElementById(id);
    if (!btn) return;
    /* Single tap */
    btn.addEventListener('click', function() {
      var stage = document.getElementById('previewStage');
      if (stage) stage.scrollBy({ left: dx, top: dy, behavior: 'smooth' });
    });
    /* Hold to scroll continuously */
    var _holdTimer = null;
    var _holdInterval = null;
    btn.addEventListener('pointerdown', function() {
      _holdTimer = setTimeout(function() {
        _holdInterval = setInterval(function() {
          var stage = document.getElementById('previewStage');
          if (stage) stage.scrollBy({ left: dx, top: dy, behavior: 'auto' });
        }, 80);
      }, 350);
    });
    function stopHold() { clearTimeout(_holdTimer); clearInterval(_holdInterval); }
    btn.addEventListener('pointerup',     stopHold);
    btn.addEventListener('pointerleave',  stopHold);
    btn.addEventListener('pointercancel', stopHold);
  }
  wireScrollBtn('advScrollUp',    0,   -100);
  wireScrollBtn('advScrollDown',  0,    100);
  wireScrollBtn('advScrollLeft', -100,    0);
  wireScrollBtn('advScrollRight', 100,    0);

  /* ── Window resize ── */
  window.addEventListener('resize', function() { fitPreview(); });
});
