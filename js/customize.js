/* ── customize.js ── */
'use strict';

/* ══════════════════════════════════════════════
   CONFIG — couleurs & polices
══════════════════════════════════════════════ */
var CV_COLORS = [
  { id: 'noir',    accent: '#1a1a1a', dark: '#1a1a1a', labelKey: 'colorNoir'    },
  { id: 'blanc',   accent: '#ffffff', dark: '#1e2136', labelKey: 'colorBlanc'   },
  { id: 'gold',    accent: '#0071e3', dark: '#0b1628', labelKey: 'colorGold'    },
  { id: 'navy',    accent: '#039dfc', dark: '#1e3a5f', labelKey: 'colorNavy'    },
  { id: 'crimson', accent: '#f03f3f', dark: '#7f1d1d', labelKey: 'colorCrimson' },
  { id: 'emerald', accent: '#00c875', dark: '#064e3b', labelKey: 'colorEmerald' },
  { id: 'violet',  accent: '#409cff', dark: '#0b1628', labelKey: 'colorViolet'  },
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
var CV_TEMPLATE_DEFAULTS = { 'noir': 'blanc', 'modern': 'blanc', 'split': 'blanc', 'studio': 'gold', 'signature': 'gold' };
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

    /* ─ Studio ─ */
    '.cv-studio-rail { background: linear-gradient(180deg, var(--cv-accent) 0%, var(--cv-dark) 100%) !important; }',
    '.cv-studio-layout .cv-jobtitle, .cv-studio-layout .cv-lang-level { color: var(--cv-accent) !important; }',
    '.cv-studio-layout .cv-entry-date { background: var(--cv-accent) !important; }',
    '.cv-studio-summary { border-left-color: var(--cv-accent) !important; background: ' + hexToRgba(cvAccentColor,.08) + ' !important; }',
    '.cv-studio-aside { background: ' + hexToRgba(cvAccentColor,.06) + ' !important; border-color: ' + hexToRgba(cvAccentColor,.16) + ' !important; }',
    '.cv-studio-layout .cv-bullet, .cv-studio-layout .cv-tag, .cv-studio-layout .cv-lang-item { border-color: ' + hexToRgba(cvAccentColor,.18) + ' !important; }',

    /* ─ Signature ─ */
    '.cv-signature-layout .cv-header { background: var(--cv-dark) !important; }',
    '.cv-signature-mark { background: var(--cv-accent) !important; }',
    '.cv-signature-layout .cv-section-title::before { background: var(--cv-accent) !important; }',
    '.cv-signature-layout .cv-entry-date, .cv-signature-layout .cv-lang-level { color: var(--cv-accent) !important; }',
    '.cv-signature-layout .cv-bullet, .cv-signature-layout .cv-tag, .cv-signature-layout .cv-lang-item { border-left-color: ' + hexToRgba(cvAccentColor,.34) + ' !important; }',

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
   ADVANCED STYLES — read from the active profile scoped advanced settings
   Applied on builder AND advanced page after every renderCV()
══════════════════════════════════════════════ */
var _ADV_SEC_DEFS = [
  { key:'summary',    match:/profil|summary|résumé|resume|الملخص|perfil/i },
  { key:'experience', match:/expérience|experience|emploi|poste|career|berufserf|خبرة|experiencia/i },
  { key:'education',  match:/formation|education|ausbildung|تعليم|formación|school|univ|dipl/i },
  { key:'skills',     match:/technique|technical|competencias.?técn|technische.?fähig|تقنية/i },
  { key:'soft',       match:/comportement|soft.?skill|interperson|soziale|شخصية|habilidades/i },
  { key:'languages',  match:/langues|languages|sprachen|اللغات|idiomas/i },
  { key:'projects',   match:/projets|projects|projekte|مشاريع|proyectos/i },
  { key:'certs',      match:/certif|zertif|شهادات/i },
  { key:'hobbies',    match:/intérêt|interests|interessen|اهتمامات|intereses|loisir|hobb/i }
];
var _ADV_ICONS_MAP = {
  summary:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  experience:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg>',
  education:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  skills:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>',
  soft:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',
  languages:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/></svg>',
  projects:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>',
  certs:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>',
  hobbies:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>'
};

function applyAdvancedStyles() {
  var old = document.getElementById('cv-adv-style');
  if (old) old.parentNode.removeChild(old);
  var raw = localStorage.getItem(getAdvancedSettingsKey());
  if (!raw) return;
  var s = {};
  try { s = JSON.parse(raw); } catch(e) { return; }
  var css = [];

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
  else if (s.photoShape === 'round') css.push('.cv-photo{border-radius:50%!important}');
  /* Dividers */
  if (s.divider === 'thick') css.push('.cv-section-title{border-bottom-width:3px!important}');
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
  if (s.sectionIcons) css.push('.cv-sec-icon{display:inline-flex;align-items:center;margin-right:6px;opacity:.75;vertical-align:middle}');
  /* Lang dots base CSS (always injected so dots render correctly) */
  css.push('.cv-lang-dots{display:inline-flex;gap:3px;margin-left:6px;vertical-align:middle}');
  css.push('.cv-ld{width:8px;height:8px;border-radius:50%;background:currentColor;opacity:.2}');
  css.push('.cv-ld-on{background:currentColor;opacity:.85}');
  /* Lang rings base CSS */
  css.push('.cv-lang-ring-wrap{display:inline-flex;align-items:center;margin-left:5px;vertical-align:middle}');
  css.push('.cv-lang-ring{display:block;overflow:visible}');
  css.push('.cv-ring-track{opacity:.18}');
  css.push('.cv-ring-fill{opacity:.92}');
  css.push('.cv-modern-layout .cv-lang-ring-wrap,.cv-split-layout .cv-lang-ring-wrap,.cv-noir-layout .cv-lang-ring-wrap{color:#fff!important}');
  css.push('.cv-classic .cv-lang-ring-wrap,.cv-minimal-layout .cv-lang-ring-wrap,.cv-executive .cv-lang-ring-wrap,.cv-tech-layout .cv-lang-ring-wrap,.cv-timeline-layout .cv-lang-ring-wrap,.cv-elegant .cv-lang-ring-wrap,.cv-bold-layout .cv-lang-ring-wrap,.cv-compact-layout .cv-lang-ring-wrap,.cv-terra-layout .cv-lang-ring-wrap,.cv-grid-layout .cv-lang-ring-wrap{color:#2d2d2d!important}');

  var style = document.createElement('style');
  style.id = 'cv-adv-style';
  style.textContent = css.join('\n');
  document.head.appendChild(style);

  /* ── DOM post-processing ── */
  if (s.langStyle === 'bars')  _advApplyLangBarsDOM();
  if (s.langStyle === 'rings') _advApplyLangRingsDOM();
  if (s.sectionIcons)         _advApplySectionIconsDOM();
  if (s.sectionOrder && s.sectionOrder.length) _advApplySectionOrderDOM(s.sectionOrder);
}

function _advApplyLangBarsDOM() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  var d = (typeof collectCVData === 'function') ? collectCVData() : {};
  var langs = d.langs || [];
  container.querySelectorAll('.cv-lang-item').forEach(function(item, i) {
    var levelEl = item.querySelector('.cv-lang-level');
    if (!levelEl || !langs[i]) return;
    var idx = langs[i].levelIdx !== undefined ? langs[i].levelIdx : 2;
    var filled = [1,2,3,4,5,5][Math.min(idx,5)]; /* 0=lowest…5=native */
    var html = ' <span class="cv-lang-dots">';
    for (var k = 0; k < 5; k++) html += '<span class="cv-ld' + (k < filled ? ' cv-ld-on' : '') + '"></span>';
    levelEl.innerHTML = html + '</span>';
  });
}

function _advApplyLangRingsDOM() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  var d = (typeof collectCVData === 'function') ? collectCVData() : {};
  var langs = d.langs || [];
  var circ  = 43.98;
  container.querySelectorAll('.cv-lang-item').forEach(function(item, i) {
    var levelEl = item.querySelector('.cv-lang-level');
    if (!levelEl || !langs[i]) return;
    var idx    = langs[i].levelIdx !== undefined ? langs[i].levelIdx : 2;
    var filled = [1, 2, 3, 4, 5, 5][Math.min(idx, 5)];
    var dash   = (filled / 5 * circ).toFixed(2);
    levelEl.innerHTML =
      ' <span class="cv-lang-ring-wrap" aria-hidden="true">' +
        '<svg class="cv-lang-ring" width="20" height="20" viewBox="0 0 20 20">' +
          '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.5" class="cv-ring-track"/>' +
          '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.5" ' +
            'stroke-dasharray="' + dash + ' ' + circ + '" stroke-linecap="round" ' +
            'transform="rotate(-90 10 10)" class="cv-ring-fill"/>' +
        '</svg>' +
      '</span>';
  });
}

function _advApplySectionIconsDOM() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  container.querySelectorAll('.cv-section-title').forEach(function(el) {
    if (el.querySelector('.cv-sec-icon')) return;
    var text = el.textContent || '';
    var icon = null;
    for (var key in _ADV_ICONS_MAP) {
      var def = _ADV_SEC_DEFS.find(function(d){ return d.key === key; });
      if (def && def.match.test(text)) { icon = _ADV_ICONS_MAP[key]; break; }
    }
    if (!icon) return;
    var span = document.createElement('span');
    span.className = 'cv-sec-icon';
    span.innerHTML = icon;
    el.insertBefore(span, el.firstChild);
  });
}

function _advApplySectionOrderDOM(order) {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  /* Find all .cv-section elements, group by parent, use largest group */
  var allSections = Array.from(container.querySelectorAll('.cv-section'));
  if (allSections.length < 2) return;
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
  var map = {};
  group.sections.forEach(function(sec) {
    var titleEl = sec.querySelector('.cv-section-title');
    if (!titleEl) return;
    var text = titleEl.textContent || '';
    _ADV_SEC_DEFS.forEach(function(def){ if (def.match.test(text)) map[def.key] = sec; });
  });
  var parent = group.parent;
  var done = {};
  order.forEach(function(key) {
    if (map[key] && !done[key]) { parent.appendChild(map[key]); done[key] = true; }
  });
}

/* ══════════════════════════════════════════════
   OPEN ADVANCED PAGE
══════════════════════════════════════════════ */
function openAdvancedCustomize() {
  if (typeof saveCurrentProfile === 'function') {
    saveCurrentProfile();
  }
  var data = (typeof collectCVData === 'function') ? collectCVData() : {};
  var activeId = getAdvancedActiveProfileId();
  var state = {
    activeId: activeId,
    data: data,
    tpl: (typeof currentTemplate !== 'undefined') ? currentTemplate : 'classic',
    cvLang: (typeof cvLang !== 'undefined') ? cvLang : 'fr',
    uiLang: (typeof uiLang !== 'undefined') ? uiLang : 'fr',
    customize: getCustomizeState(),
    updatedAt: Date.now()
  };
  localStorage.setItem(getAdvancedStateKey(activeId), JSON.stringify(state));
  try {
    var scope = (window.ExoCVStorage && window.ExoCVStorage.scope) ? window.ExoCVStorage.scope() : 'guest';
    sessionStorage.setItem('exocv_open_cv_lock', JSON.stringify({
      id: activeId,
      scope: scope,
      ts: Date.now()
    }));
  } catch(e) {}
  /* Navigation handled by the <a href> on the button */
}

function getAdvancedActiveProfileId() {
  try {
    if ((window.location.pathname || '').indexOf('customize-advanced') >= 0) {
      var scope = (window.ExoCVStorage && window.ExoCVStorage.scope) ? window.ExoCVStorage.scope() : 'guest';
      var lockRaw = sessionStorage.getItem('exocv_open_cv_lock');
      var lock = lockRaw ? JSON.parse(lockRaw) : null;
      if (lock && lock.id && lock.scope === scope && (!lock.ts || Date.now() - lock.ts < 60 * 60 * 1000)) {
        return lock.id;
      }
    }
    if (window.ExoCVStorage && window.ExoCVStorage.activeKey) {
      return localStorage.getItem(window.ExoCVStorage.activeKey()) || '';
    }
  } catch(e) {}
  return '';
}

function getAdvancedScopedKey(name, profileId) {
  var id = profileId || getAdvancedActiveProfileId() || 'draft';
  if (window.ExoCVStorage && window.ExoCVStorage.key) {
    return window.ExoCVStorage.key(name + '_' + id);
  }
  return 'exocv_guest_' + name + '_' + id;
}

function getAdvancedStateKey(profileId) {
  return getAdvancedScopedKey('adv_state', profileId);
}

function getAdvancedSettingsKey(profileId) {
  return getAdvancedScopedKey('adv_settings', profileId);
}

function getAdvancedReturnKey(profileId) {
  return getAdvancedScopedKey('adv_return', profileId);
}

function getAdvancedMigrationKey(profileId) {
  return getAdvancedScopedKey('adv_so_v3', profileId);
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
  var advancedSettings = null;
  try {
    var advRaw = localStorage.getItem(getAdvancedSettingsKey());
    advancedSettings = advRaw ? JSON.parse(advRaw) : null;
  } catch(e) {}
  return {
    colorId:      cvColorId,
    accentColor:  cvAccentColor,
    darkColor:    cvDarkColor,
    fontId:       cvFontId,
    fontFamily:   cvFontFamily,
    advancedSettings: advancedSettings,
    sectionTitles: (typeof customSectionTitles !== 'undefined')
                    ? JSON.parse(JSON.stringify(customSectionTitles))
                    : {}
  };
}

function restoreCustomizeState(state) {
  if (!state) return;
  if (state.colorId)     cvColorId     = state.colorId;
  if (state.accentColor) cvAccentColor = state.accentColor;
  if (state.darkColor)   cvDarkColor   = state.darkColor;
  if (state.fontId)      cvFontId      = state.fontId;
  if (state.fontFamily)  cvFontFamily  = state.fontFamily;
  if (state.advancedSettings) {
    try { localStorage.setItem(getAdvancedSettingsKey(), JSON.stringify(state.advancedSettings)); } catch(e) {}
  }
  if (state.sectionTitles && typeof customSectionTitles !== 'undefined') {
    customSectionTitles = state.sectionTitles;
  }
  // Load font if needed
  var fnt = CV_FONTS.find(function(f) { return f.id === cvFontId; });
  if (fnt) loadFont(fnt);
  applyCustomStyles();
  if (typeof applyAdvancedStyles === 'function') applyAdvancedStyles();
  renderColorPalette();
  renderFontPicker();
}
