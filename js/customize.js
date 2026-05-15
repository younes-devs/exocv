/* ── customize.js ── */
'use strict';

/* ══════════════════════════════════════════════
   CONFIG — couleurs & polices
══════════════════════════════════════════════ */
var CV_COLORS = [
  { id: 'noir',    accent: '#1a1a1a', dark: '#1a1a1a', labelKey: 'colorNoir'    },
  { id: 'blanc',   accent: '#ffffff', dark: '#1e2136', labelKey: 'colorBlanc'   },
  { id: 'gold',    accent: '#c8922a', dark: '#0b1628', labelKey: 'colorGold'    },
  { id: 'navy',    accent: '#039dfc', dark: '#1e3a5f', labelKey: 'colorNavy'    },
  { id: 'crimson', accent: '#f03f3f', dark: '#7f1d1d', labelKey: 'colorCrimson' },
  { id: 'emerald', accent: '#00c875', dark: '#064e3b', labelKey: 'colorEmerald' },
  { id: 'violet',  accent: '#9747ff', dark: '#2e1065', labelKey: 'colorViolet'  },
  { id: 'rose',    accent: '#ff4d9e', dark: '#831843', labelKey: 'colorRose'    },
  { id: 'teal',    accent: '#00bcd4', dark: '#0c4a6e', labelKey: 'colorTeal'    },
  { id: 'amber',   accent: '#f5a500', dark: '#78350f', labelKey: 'colorAmber'   },
  { id: 'indigo',  accent: '#5c6fff', dark: '#1e1b4b', labelKey: 'colorIndigo'  },
  { id: 'copper',  accent: '#ff6b35', dark: '#7c2d12', labelKey: 'colorCopper'  },
];

var CV_FONTS = [
  { id: 'epilogue',    family: "'Epilogue', Arial, sans-serif",       labelKey: 'fontEpilogue',     url: '' },
  { id: 'georgia',     family: "Georgia, 'Times New Roman', serif",   labelKey: 'fontGeorgia',      url: '' },
  { id: 'garamond',    family: "'EB Garamond', Georgia, serif",       labelKey: 'fontGaramond',     url: 'https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600;700&display=swap' },
  { id: 'lato',        family: "'Lato', Helvetica, sans-serif",       labelKey: 'fontLato',         url: 'https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&display=swap' },
  { id: 'merriweather',family: "'Merriweather', Georgia, serif",      labelKey: 'fontMerriweather', url: 'https://fonts.googleapis.com/css2?family=Merriweather:wght@300;400;700&display=swap' },
];

/* Current selections — default: noir */
var cvAccentColor = '#1a1a1a';
var cvDarkColor   = '#1a1a1a';
var cvFontFamily  = "'Epilogue', Arial, sans-serif";
var cvColorId     = 'noir';
var cvFontId      = 'epilogue';

/* Default color per template — always applied when switching template */
var CV_TEMPLATE_DEFAULTS = { 'noir': 'blanc', 'modern': 'blanc', 'split': 'blanc' };
var CV_GLOBAL_DEFAULT    = 'noir';

/* Apply a color preset by id */
function applyColorById(colorId) {
  var preset = CV_COLORS.find(function(c) { return c.id === colorId; });
  if (!preset) return;
  cvColorId     = preset.id;
  cvAccentColor = preset.accent;
  cvDarkColor   = preset.dark;
  applyCustomStyles();
  renderColorPalette();
}

/* Apply template default color — always, no condition */
function applyTemplateDefaultColor(templateId) {
  var colorId = CV_TEMPLATE_DEFAULTS[templateId] || CV_GLOBAL_DEFAULT;
  applyColorById(colorId);
}

/* ══════════════════════════════════════════════
   INJECT STYLE INTO CV PAPER
══════════════════════════════════════════════ */
function applyCustomStyles() {
  // Remove old injected style
  var old = document.getElementById('cv-custom-style');
  if (old) old.parentNode.removeChild(old);

  // Create new <style> in document head
  var style = document.createElement('style');
  style.id = 'cv-custom-style';

  // Override all template color references with CSS variables
  style.textContent = [
    /* ─ CSS Custom Props on .cv-paper ─ */
    '.cv-paper { --cv-accent:' + cvAccentColor + '; --cv-dark:' + cvDarkColor + '; }',

    /* ─ Classic ─ */
    '.cv-classic .cv-section-title { border-bottom-color: var(--cv-accent) !important; color: var(--cv-dark) !important; }',
    '.cv-classic .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-classic .cv-tag { background: ' + hexToRgba(cvAccentColor,.08) + ' !important; border-color: ' + hexToRgba(cvAccentColor,.25) + ' !important; color: var(--cv-dark) !important; }',

    /* ─ Modern ─ */
    '.cv-modern-layout .cv-sb-title { color: var(--cv-accent) !important; border-bottom-color: ' + hexToRgba(cvAccentColor,.3) + ' !important; }',
    '.cv-modern-layout .cv-section-title { border-bottom-color: var(--cv-accent) !important; color: var(--cv-dark) !important; }',
    '.cv-modern-layout .cv-entry-title { color: var(--cv-dark) !important; }',

    /* ─ Minimal ─ */
    '.cv-minimal-layout .cv-header { border-bottom-color: var(--cv-dark) !important; }',
    '.cv-minimal-layout .cv-name { color: var(--cv-dark) !important; }',
    '.cv-minimal-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-minimal-layout .cv-tag { border-color: ' + hexToRgba(cvAccentColor,.4) + ' !important; color: var(--cv-dark) !important; }',

    /* ─ Executive ─ */
    '.cv-executive .cv-header { border-bottom-color: var(--cv-dark) !important; }',
    '.cv-executive .cv-header::after { background: var(--cv-accent) !important; }',
    '.cv-executive .cv-name { color: var(--cv-dark) !important; }',
    '.cv-executive .cv-section-title { color: var(--cv-dark) !important; }',
    '.cv-executive .cv-section-title::before { background: var(--cv-accent) !important; }',
    '.cv-executive .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-executive .cv-tag { color: var(--cv-dark) !important; border-color: var(--cv-dark) !important; }',

    /* ─ Tech ─ */
    '.cv-tech-layout .cv-accent-bar { background: linear-gradient(180deg, var(--cv-accent) 0%, var(--cv-dark) 100%) !important; }',
    '.cv-tech-layout .cv-name { color: var(--cv-dark) !important; }',
    '.cv-tech-layout .cv-section-title { color: var(--cv-accent) !important; }',
    '.cv-tech-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-tech-layout .cv-entry-date { color: var(--cv-accent) !important; background: ' + hexToRgba(cvAccentColor,.1) + ' !important; }',
    '.cv-tech-layout .cv-tag { background: none !important; color: #333 !important; }',
    '.cv-tech-layout .cv-tag::after { color: var(--cv-accent) !important; }',
    '.cv-tech-layout .cv-lang-level { color: var(--cv-accent) !important; }',

    /* ─ Timeline ─ */
    '.cv-timeline-layout .cv-section-title { border-bottom-color: var(--cv-accent) !important; color: var(--cv-dark) !important; }',
    '.cv-timeline-layout .cv-entry::before { background: var(--cv-accent) !important; box-shadow: 0 0 0 1.5px var(--cv-accent) !important; }',
    '.cv-timeline-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-timeline-layout .cv-entry-date { background: var(--cv-accent) !important; }',

    /* ─ Elegant ─ */
    '.cv-elegant .cv-photo { border-color: var(--cv-accent) !important; }',
    '.cv-elegant .cv-elegant-rule::before, .cv-elegant .cv-elegant-rule::after { background: var(--cv-accent) !important; }',
    '.cv-elegant .cv-elegant-ornament { color: var(--cv-accent) !important; }',
    '.cv-elegant .cv-section-title { color: var(--cv-accent) !important; border-bottom-color: ' + hexToRgba(cvAccentColor,.3) + ' !important; }',
    '.cv-elegant .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-elegant .cv-lang-level { color: var(--cv-accent) !important; }',

    /* ─ Bold ─ */
    '.cv-bold-layout .cv-header { border-bottom-color: var(--cv-accent) !important; }',
    '.cv-bold-layout .cv-name { color: var(--cv-dark) !important; }',
    '.cv-bold-layout .cv-section-title { color: var(--cv-dark) !important; border-left-color: var(--cv-accent) !important; }',
    '.cv-bold-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-bold-layout .cv-entry-date { color: var(--cv-accent) !important; }',
    '.cv-bold-layout .cv-tags-wrap { gap: 4px 5px !important; }',
    '.cv-bold-layout .cv-tag { background: var(--cv-dark) !important; color: #fff !important; padding: 2px 8px !important; border-radius: 3px !important; font-weight: 500 !important; }',
    '.cv-bold-layout .cv-tag::after { display: none !important; }',
    '.cv-bold-layout .cv-lang-level { color: var(--cv-accent) !important; }',

    /* ─ Compact ─ */
    '.cv-compact-layout .cv-name { color: var(--cv-dark) !important; }',
    '.cv-compact-layout .cv-section-title { color: var(--cv-dark) !important; border-bottom-color: var(--cv-dark) !important; }',
    '.cv-compact-detail .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-compact-layout .cv-tag::after { color: var(--cv-accent) !important; }',
    '.cv-compact-layout .cv-lang-level { color: var(--cv-accent) !important; }',

    /* ─ Split ─ */
    '.cv-split-layout .cv-name { color: var(--cv-dark) !important; }',
    '.cv-split-layout .cv-section-title { color: var(--cv-dark) !important; border-bottom-color: var(--cv-accent) !important; }',
    '.cv-split-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-split-layout .cv-sb-title { color: var(--cv-accent) !important; border-bottom-color: ' + hexToRgba(cvAccentColor,.3) + ' !important; }',
    '.cv-split-layout .cv-lang-level { color: var(--cv-accent) !important; }',

    /* ─ Noir ─ */
    '.cv-noir-layout .cv-header { border-bottom-color: var(--cv-accent) !important; }',
    '.cv-noir-layout .cv-section-title { color: var(--cv-accent) !important; border-bottom-color: ' + hexToRgba(cvAccentColor,.22) + ' !important; }',
    '.cv-noir-layout .cv-entry-date { background: ' + hexToRgba(cvAccentColor,.2) + ' !important; color: var(--cv-accent) !important; }',
    '.cv-noir-layout .cv-entry-org { color: var(--cv-accent) !important; }',
    '.cv-noir-layout .cv-tag { background: ' + hexToRgba(cvAccentColor,.18) + ' !important; color: var(--cv-accent) !important; border-color: ' + hexToRgba(cvAccentColor,.38) + ' !important; }',
    '.cv-noir-layout .cv-lang-level { color: var(--cv-accent) !important; }',
    '.cv-noir-layout .cv-photo { box-shadow: 0 0 0 2px var(--cv-accent), 0 4px 16px rgba(0,0,0,.3) !important; }',

    /* ─ Terra ─ */
    '.cv-terra-layout .cv-terra-rule { background: var(--cv-accent) !important; }',
    '.cv-terra-layout .cv-section-title { border-left-color: var(--cv-accent) !important; color: var(--cv-dark) !important; }',
    '.cv-terra-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-terra-layout .cv-entry-org { color: var(--cv-accent) !important; }',
    '.cv-terra-layout .cv-lang-level { color: var(--cv-accent) !important; }',

    /* ─ Grid ─ */
    '.cv-grid-layout .cv-section-title { color: var(--cv-accent) !important; }',
    '.cv-grid-layout .cv-grid-left .cv-section-title { color: var(--cv-dark) !important; }',
    '.cv-grid-layout .cv-entry-title { color: var(--cv-dark) !important; }',
    '.cv-grid-layout .cv-entry-org { color: var(--cv-accent) !important; }',
    '.cv-grid-layout .cv-lang-level { color: var(--cv-accent) !important; }',
    '.cv-grid-layout .cv-tag { background: ' + hexToRgba(cvAccentColor,.08) + ' !important; color: var(--cv-dark) !important; }',

    /* ─ FONT applied to all cv-paper ─ */
    '.cv-paper, .cv-paper * { font-family: ' + cvFontFamily + ' !important; }',
    /* Keep display/heading font for names */
    '.cv-paper .cv-name { font-family: "Cormorant Garamond", Georgia, serif !important; }',
  ].join('\n');

  document.head.appendChild(style);
}

/* ══════════════════════════════════════════════
   UTILITY — hex to rgba
══════════════════════════════════════════════ */
function hexToRgba(hex, alpha) {
  var r = parseInt(hex.slice(1,3), 16);
  var g = parseInt(hex.slice(3,5), 16);
  var b = parseInt(hex.slice(5,7), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

/* ══════════════════════════════════════════════
   LOAD FONT if needed
══════════════════════════════════════════════ */
function loadFont(fontObj) {
  if (!fontObj.url) return;
  var id = 'font-' + fontObj.id;
  if (document.getElementById(id)) return;
  var link = document.createElement('link');
  link.id = id; link.rel = 'stylesheet'; link.href = fontObj.url;
  document.head.appendChild(link);
}

/* ══════════════════════════════════════════════
   RENDER COLOR PALETTE
══════════════════════════════════════════════ */
function renderColorPalette() {
  var container = document.getElementById('colorPalette');
  if (!container) return;

  var html = CV_COLORS.map(function(c) {
    return '<div class="color-swatch' + (c.id === cvColorId ? ' active' : '') + '" ' +
      'data-color-id="' + c.id + '" ' +
      'style="background:' + c.accent + ';" ' +
      'title="' + t(c.labelKey) + '"></div>';
  }).join('');

  // Custom color picker
  html += '<div class="color-swatch-custom" title="' + t('colorCustom') + '">' +
    '<input type="color" id="customColorInput" value="' + cvAccentColor + '"/>' +
  '</div>';

  container.innerHTML = html;

  // Wire swatches
  container.querySelectorAll('.color-swatch').forEach(function(sw) {
    sw.addEventListener('click', function() {
      var id = sw.dataset.colorId;
      var preset = CV_COLORS.find(function(c) { return c.id === id; });
      if (!preset) return;
      cvColorId     = preset.id;
      cvAccentColor = preset.accent;
      cvDarkColor   = preset.dark;
      container.querySelectorAll('.color-swatch').forEach(function(s) { s.classList.remove('active'); });
      sw.classList.add('active');
      applyCustomStyles();
      renderCV();
      scheduleSave();
    });
  });

  // Custom color input
  var customInput = document.getElementById('customColorInput');
  if (customInput) {
    customInput.addEventListener('input', function() {
      cvColorId     = 'custom';
      cvAccentColor = this.value;
      cvDarkColor   = '#0b1628';
      container.querySelectorAll('.color-swatch').forEach(function(s) { s.classList.remove('active'); });
      applyCustomStyles();
      renderCV();
    });
    customInput.addEventListener('change', function() { scheduleSave(); });
  }
}

/* ══════════════════════════════════════════════
   RENDER FONT PICKER
══════════════════════════════════════════════ */
function renderFontPicker() {
  var container = document.getElementById('fontPicker');
  if (!container) return;

  container.innerHTML = CV_FONTS.map(function(f) {
    return '<button class="font-btn' + (f.id === cvFontId ? ' active' : '') + '" ' +
      'data-font-id="' + f.id + '" ' +
      'style="font-family:' + f.family + '">' +
      t(f.labelKey) +
    '</button>';
  }).join('');

  container.querySelectorAll('.font-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var id  = btn.dataset.fontId;
      var fnt = CV_FONTS.find(function(f) { return f.id === id; });
      if (!fnt) return;
      cvFontId     = fnt.id;
      cvFontFamily = fnt.family;
      loadFont(fnt);
      container.querySelectorAll('.font-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      applyCustomStyles();
      renderCV();
      scheduleSave();
    });
  });
}

/* ══════════════════════════════════════════════
   ADVANCED STYLES — read from exocv_adv_settings
══════════════════════════════════════════════ */
function applyAdvancedStyles() {
  var old = document.getElementById('cv-adv-style');
  if (old) old.parentNode.removeChild(old);
  var raw = localStorage.getItem('exocv_adv_settings');
  if (!raw) return;
  var s = {};
  try { s = JSON.parse(raw); } catch(e) { return; }
  var css = [];
  if (s.density === 'compact') {
    css.push('.cv-section{margin-bottom:10px!important}');
    css.push('.cv-entry{margin-bottom:7px!important;padding-bottom:7px!important}');
  } else if (s.density === 'airy') {
    css.push('.cv-section{margin-bottom:30px!important}');
    css.push('.cv-entry{margin-bottom:20px!important;padding-bottom:20px!important}');
  }
  if (s.photoShape === 'square') {
    css.push('.cv-photo{border-radius:6px!important}');
  } else if (s.photoShape === 'round') {
    css.push('.cv-photo{border-radius:50%!important}');
  }
  if (s.divider === 'thick') {
    css.push('.cv-section-title{border-bottom-width:3px!important}');
  } else if (s.divider === 'none') {
    css.push('.cv-section-title{border-bottom:none!important;padding-bottom:0!important}');
  }
  if (!css.length) return;
  var style = document.createElement('style');
  style.id = 'cv-adv-style';
  style.textContent = css.join('\n');
  document.head.appendChild(style);
}

/* ══════════════════════════════════════════════
   OPEN ADVANCED PAGE
══════════════════════════════════════════════ */
function openAdvancedCustomize() {
  var data = (typeof collectCVData === 'function') ? collectCVData() : {};
  var state = {
    data: data,
    tpl: (typeof currentTemplate !== 'undefined') ? currentTemplate : 'classic',
    cvLang: (typeof cvLang !== 'undefined') ? cvLang : 'fr',
    uiLang: (typeof uiLang !== 'undefined') ? uiLang : 'fr',
    customize: getCustomizeState()
  };
  localStorage.setItem('exocv_adv_state', JSON.stringify(state));
  /* Navigation handled by the <a href> on the button */
}

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
function initCustomize() {
  renderColorPalette();
  renderFontPicker();
  applyCustomStyles();
  applyAdvancedStyles();
}

/* ══════════════════════════════════════════════
   SAVE / RESTORE customization
══════════════════════════════════════════════ */
function getCustomizeState() {
  return {
    colorId:     cvColorId,
    accentColor: cvAccentColor,
    darkColor:   cvDarkColor,
    fontId:      cvFontId,
    fontFamily:  cvFontFamily
  };
}

function restoreCustomizeState(state) {
  if (!state) return;
  if (state.colorId)     cvColorId     = state.colorId;
  if (state.accentColor) cvAccentColor = state.accentColor;
  if (state.darkColor)   cvDarkColor   = state.darkColor;
  if (state.fontId)      cvFontId      = state.fontId;
  if (state.fontFamily)  cvFontFamily  = state.fontFamily;
  // Load font if needed
  var fnt = CV_FONTS.find(function(f) { return f.id === cvFontId; });
  if (fnt) loadFont(fnt);
  applyCustomStyles();
  renderColorPalette();
  renderFontPicker();
}
