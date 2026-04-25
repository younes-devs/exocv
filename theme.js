/* ══════════════════════════════════════════════
   ExoCV — Theme Manager  (Light / Dark)
   Usage: ExoCVTheme.toggle()
   Persiste dans localStorage('exocv-theme')
══════════════════════════════════════════════ */
(function () {
  'use strict';
  var KEY = 'exocv-theme';

  function get() {
    return localStorage.getItem(KEY) || 'light';
  }

  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(KEY, theme);
    var label = theme === 'dark' ? 'Mode clair' : 'Mode sombre';
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.title = label;
      btn.setAttribute('aria-label', label);
    });
  }

  function toggle() {
    apply(get() === 'dark' ? 'light' : 'dark');
  }

  /* Apply immediately to avoid FOUC */
  apply(get());

  /* Expose public API */
  window.ExoCVTheme = { toggle: toggle, get: get, apply: apply };

  /* ── Inject shared toggle-button CSS ── */
  var s = document.createElement('style');
  s.textContent = [
    /* Base button */
    '.theme-toggle{',
      'display:inline-flex;align-items:center;justify-content:center;',
      'width:34px;height:34px;border-radius:8px;background:transparent;',
      'border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.42);',
      'cursor:pointer;transition:all .2s;flex-shrink:0;',
    '}',
    '.theme-toggle:hover{',
      'border-color:rgba(200,146,42,.45);color:#c8922a;background:rgba(200,146,42,.09);',
    '}',
    /* Light mode overrides for the button itself */
    'html[data-theme="light"] .theme-toggle{',
      'border-color:rgba(0,0,0,.1);color:rgba(0,0,0,.38);',
    '}',
    'html[data-theme="light"] .theme-toggle:hover{',
      'border-color:rgba(176,114,25,.4);color:#b07219;background:rgba(176,114,25,.08);',
    '}',
    /* Icon visibility: dark mode → show sun; light mode → show moon */
    '.theme-toggle .icon-sun{display:flex;}',
    '.theme-toggle .icon-moon{display:none;}',
    'html[data-theme="light"] .theme-toggle .icon-sun{display:none;}',
    'html[data-theme="light"] .theme-toggle .icon-moon{display:flex;}',
    /* Sidebar variant */
    '.sb-theme-row{',
      'display:flex;align-items:center;justify-content:space-between;',
      'padding:0 4px;margin-bottom:8px;',
    '}',
    '.sb-theme-label{font-size:.68rem;font-weight:600;letter-spacing:.07em;text-transform:uppercase;}',
  ].join('');
  document.head.appendChild(s);
})();
