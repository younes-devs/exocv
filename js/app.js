/* ── app.js ── */
'use strict';

var currentStep = 1;
var TOTAL_STEPS = 7;

function builderScopedKey(name) {
  if (window.ExoCVStorage && window.ExoCVStorage.key) {
    return window.ExoCVStorage.key(name);
  }
  return 'exocv_guest_' + name;
}

function builderStepKey() {
  return builderScopedKey('current_step');
}

function syncBuilderSeoVisibility(step) {
  document.body.classList.toggle('builder-seo-visible', step === 7);
}

// ══ NAVIGATION ════════════════════════════════════════════════
function goToStep(n) {
  if (n < 1 || n > TOTAL_STEPS) return;

  // Validate before moving forward from step 1
  if (n > 1 && currentStep === 1) {
    if (!validateStep1()) return;
  }

  // Hide all steps
  document.querySelectorAll('.step').forEach(function(s) {
    s.classList.remove('active');
  });

  // Show target
  var target = document.getElementById('step' + n);
  if (target) target.classList.add('active');

  // Update nav dots
  document.querySelectorAll('.step-item').forEach(function(item) {
    var s = parseInt(item.dataset.step, 10);
    item.classList.remove('active', 'done');
    if (s === n)      item.classList.add('active');
    else if (s < n)   item.classList.add('done');
  });

  // Progress bar
  document.getElementById('progressFill').style.width = (n / TOTAL_STEPS * 100) + '%';

  currentStep = n;
  syncBuilderSeoVisibility(n);
  localStorage.setItem(builderStepKey(), n);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Synchroniser la bottom nav mobile
  updateMobileNav(n);

  if (n === 6) {
    showStep6Unlocked();
  }

  if (n === 7) {
    if (!Auth.isLoggedIn() || !Auth.isVerified()) {
      showStep7Lock();
      return;
    }
    showStep7Unlocked();
    renderCV();
    // Sécurité : re-calculer l'échelle après l'animation d'entrée (.42s)
    // car offsetWidth peut être incorrect si le layout n'est pas encore peint
    setTimeout(function() {
      if (typeof fitPreview === 'function') fitPreview();
    }, 480);
  }
}

// ══ AUTH GUARD — FINAL STEPS ══════════════════════════════════
function goToStep6WithAuth() {
  goToStep(6);
}

function goToStep7WithAuth() {
  goToStep(7);
}

function placeStep7Lock() {
  var lockEl = document.getElementById('step7Lock');
  var step7 = document.getElementById('step7');
  var finalEl = document.getElementById('step7Content');
  if (lockEl && step7 && finalEl && lockEl.parentNode !== step7) {
    step7.insertBefore(lockEl, finalEl);
  }
}

function showStep7Lock() {
  var lockEl   = document.getElementById('step7Lock');
  var finalEl   = document.getElementById('step7Content');
  placeStep7Lock();
  if (lockEl)    lockEl.style.display = 'flex';
  if (finalEl)   finalEl.style.display = 'none';
  // Update progress dot — show step 7 as active but locked
  document.querySelectorAll('.step-item').forEach(function(item) {
    var s = parseInt(item.dataset.step, 10);
    item.classList.remove('active', 'done');
    if (s === 7)     item.classList.add('active');
    else if (s < 7)  item.classList.add('done');
  });
  updateMobileNav(7);
}

/* ── iOS Safari : forcer le reset du zoom auto ───────────────
   Safari zoome la page quand l'utilisateur tape dans un input
   (font-size < 16px). Ce zoom UI-level persiste après blur.
   Technique : mettre maximum-scale=1 force Safari à revenir
   à 1× ; on retire la contrainte après 300ms pour permettre
   le pinch-zoom de l'utilisateur.
   La règle @supports CSS (font-size:16px) PRÉVIENT le zoom ;
   cette fonction le RÉINITIALISE si l'utilisateur a une version
   ancienne de Safari ou si le zoom s'est quand même déclenché.
─────────────────────────────────────────────────────────────── */
function _resetSafariZoom() {
  var meta = document.querySelector('meta[name=viewport]');
  if (!meta) return;
  var orig = meta.getAttribute('content');
  if (!orig) return;
  meta.setAttribute('content',
    'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1');
  setTimeout(function() {
    meta.setAttribute('content', orig);
  }, 300);
}

function showStep6Unlocked() {
  var contentEl = document.getElementById('step6Content');
  if (contentEl) contentEl.style.display = 'block';
  // Mettre à jour la sidebar auth (email, premium status)
  initHeaderAuth();
}

function showStep7Unlocked() {
  // Reset tout zoom Safari résiduel AVANT d'afficher le preview
  _resetSafariZoom();

  var lockEl  = document.getElementById('step7Lock');
  var finalEl = document.getElementById('step7Content');
  placeStep7Lock();
  if (lockEl)  lockEl.style.display = 'none';
  if (finalEl) finalEl.style.display = 'block';
  initHeaderAuth();
  setTimeout(function() {
    if (typeof fitPreview === 'function') fitPreview();
  }, 50);
}

function updateStep6UserBadge() {
  // L'email est maintenant affiché dans la sidebar — rien à faire ici
}

function unlockStep7() {
  // Store return URL with #step7 hash so DOMContentLoaded can detect it
  var base = window.location.origin + window.location.pathname;
  var returnUrl = base + '#step7';
  localStorage.setItem('exocv_return', returnUrl);
  window.location.href = 'login.html?return=' + encodeURIComponent(returnUrl);
}

function unlockStep6() {
  unlockStep7();
}

function logoutFromStep6() {
  if (!window.confirm(t('msgLogoutConfirm'))) return;
  Auth.logout(false);
  goToStep(7);
  showToast(t('msgLoggedOut'), 'ok');
}

// ══ VALIDATION ════════════════════════════════════════════════
function validateStep1() {
  var valid = true;
  clearValidation();

  var checks = [
    { id: 'firstName', key: 'errRequired' },
    { id: 'lastName',  key: 'errRequired' },
    { id: 'jobTitle',  key: 'errRequired' },
    { id: 'email',     key: 'errEmail', fn: function(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); } }
  ];

  checks.forEach(function(check) {
    var el = document.getElementById(check.id);
    if (!el) return;
    var val = el.value.trim();
    var ok = check.fn ? (val && check.fn(val)) : !!val;
    if (!ok) {
      el.classList.add('invalid');
      var msg = document.createElement('span');
      msg.className = 'error-msg';
      msg.textContent = t(check.key);
      el.parentNode.appendChild(msg);
      el.addEventListener('input', function() {
        el.classList.remove('invalid');
        var m = el.parentNode.querySelector('.error-msg');
        if (m) m.parentNode.removeChild(m);
      }, { once: true });
      valid = false;
    }
  });

  if (!valid) {
    showToast(t('errFormInvalid'), 'err');
    var btn = document.getElementById('next1');
    if (btn) { btn.style.animation = 'shake .4s ease'; setTimeout(function() { btn.style.animation = ''; }, 400); }
  }
  return valid;
}

function clearValidation() {
  document.querySelectorAll('.invalid').forEach(function(el) { el.classList.remove('invalid'); });
  document.querySelectorAll('.error-msg').forEach(function(el) { if (el.parentNode) el.parentNode.removeChild(el); });
}

// ══ SHARE ══════════════════════════════════════════════════════
function openShareModal() {
  var d = collectCVData();
  var payload = {
    fn: d.firstName, ln: d.lastName, jt: d.jobTitle,
    tpl: currentTemplate, cvl: cvLang
  };
  var url = location.origin + location.pathname + '?cv=' + btoa(encodeURIComponent(JSON.stringify(payload)));
  document.getElementById('shareUrlInput').value = url;

  var copyBtn = document.getElementById('btnCopyLink');
  if (copyBtn) { copyBtn.textContent = t('shareCopy'); copyBtn.classList.remove('copied'); }

  document.getElementById('modalShare').removeAttribute('hidden');
}

function closeShareModal() {
  document.getElementById('modalShare').setAttribute('hidden', '');
}

function copyShareLink() {
  var input = document.getElementById('shareUrlInput');
  var btn   = document.getElementById('btnCopyLink');
  var url   = input.value;

  function onCopied() {
    if (btn) { btn.textContent = '✓ Copié !'; btn.classList.add('copied'); }
    showToast(t('msgLinkCopied'), 'ok');
    setTimeout(function() {
      if (btn) { btn.textContent = t('shareCopy'); btn.classList.remove('copied'); }
    }, 2000);
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(onCopied).catch(function() {
      input.select(); document.execCommand('copy'); onCopied();
    });
  } else {
    input.select(); document.execCommand('copy'); onCopied();
  }
}

function shareVia(platform) {
  var url  = encodeURIComponent(document.getElementById('shareUrlInput').value);
  var d    = collectCVData();
  var name = [d.firstName, d.lastName].filter(Boolean).join(' ') || 'Mon CV';
  var txt  = encodeURIComponent('Mon CV professionnel : ' + name);

  var links = {
    wa:    'https://wa.me/?text=' + txt + '%20' + url,
    li:    'https://www.linkedin.com/sharing/share-offsite/?url=' + url,
    email: 'mailto:?subject=' + encodeURIComponent('CV de ' + name) + '&body=' + txt + '%20' + decodeURIComponent(url)
  };

  if (links[platform]) window.open(links[platform], '_blank');
  closeShareModal();
}

// ══ UPDATE PROFILE NAME IN HEADER ═════════════════════════════
function updateActiveProfileName() {
  var el = document.getElementById('activeProfileName');
  if (!el) return;
  var list = getAllProfiles();
  var active = list.find(function(p) { return p.id === activeProfileId; });
  el.textContent = active ? active.name : 'Mon CV';
}

// ══ REFRESH DYNAMIC CARDS ON LANG CHANGE ══════════════════════
// Collects all current data, clears lists, recreates cards in new language
function refreshDynamicCards() {
  // ── Experiences ──
  var exps = collectExps();
  document.getElementById('expList').innerHTML = '';
  expCounter = 0;
  if (exps.length) { exps.forEach(function(e) { createExpCard(e); }); }
  else { createExpCard(); }

  // ── Education ──
  var edus = collectEdus();
  document.getElementById('eduList').innerHTML = '';
  eduCounter = 0;
  if (edus.length) { edus.forEach(function(e) { createEduCard(e); }); }
  else { createEduCard(); }

  // ── Languages ──
  var langs = collectLangs();
  document.getElementById('langList').innerHTML = '';
  langCounter = 0;
  if (langs.length) { langs.forEach(function(l) { createLangRow(l); }); }
  else { createLangRow(); }

  // ── Projects ──
  var projs = collectProjs();
  document.getElementById('projectList').innerHTML = '';
  projCounter = 0;
  if (projs.length) { projs.forEach(function(p) { createProjectCard(p); }); }
  else { createProjectCard(); }

  // ── Certifications ──
  var certs = collectCerts();
  document.getElementById('certList').innerHTML = '';
  certCounter = 0;
  if (certs.length) { certs.forEach(function(c) { createCertCard(c); }); }
  else { createCertCard(); }
}

// ══ WIRE ALL EVENTS ═══════════════════════════════════════════
function wireEvents() {

  // ── Navigation buttons ──
  document.getElementById('next1').addEventListener('click', function() { goToStep(2); });
  document.getElementById('next2').addEventListener('click', function() { goToStep(3); });
  document.getElementById('next3').addEventListener('click', function() { goToStep(4); });
  document.getElementById('next4').addEventListener('click', function() { goToStep(5); });
  document.getElementById('next5').addEventListener('click', function() { goToStep6WithAuth(); });
  document.getElementById('next6').addEventListener('click', function() { goToStep7WithAuth(); });
  document.getElementById('prev2').addEventListener('click', function() { goToStep(1); });
  document.getElementById('prev3').addEventListener('click', function() { goToStep(2); });
  document.getElementById('prev4').addEventListener('click', function() { goToStep(3); });
  document.getElementById('prev5').addEventListener('click', function() { goToStep(4); });
  document.getElementById('prev6').addEventListener('click', function() { goToStep(5); });
  document.getElementById('prev7').addEventListener('click', function() { goToStep(6); });

  // ── Step nav dots — navigation libre dans toutes les directions ──
  document.querySelectorAll('.step-item').forEach(function(item) {
    item.addEventListener('click', function() {
      var s = parseInt(item.dataset.step, 10);
      if (s === currentStep) return;  // déjà là

      // Validation step 1 si on quitte step 1 vers une étape supérieure
      if (currentStep === 1 && s > 1) {
        if (!validateStep1()) return;
      }

      // Step 6 stays open; step 7 handles the auth lock.
      if (s === 6) {
        goToStep6WithAuth();
        return;
      }
      if (s === 7) {
        goToStep7WithAuth();
        return;
      }

      goToStep(s);
    });
    // Curseur pointer pour toutes les étapes
    item.style.cursor = 'pointer';
  });

  // ── Language ──
  document.querySelectorAll('.lang-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      uiLang = btn.dataset.lang;
      localStorage.setItem('exocv-ui-lang', uiLang);
      document.querySelectorAll('.lang-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      applyUILang();
      refreshDynamicCards();
      // Re-render customization panel labels
      if (typeof renderColorPalette === 'function') { renderColorPalette(); renderFontPicker(); }
      if (uiLang === 'ar') { document.body.classList.add('rtl'); document.documentElement.dir = 'rtl'; }
      else                  { document.body.classList.remove('rtl'); document.documentElement.dir = 'ltr'; }
      // Notifier le widget support du changement de langue
      window.dispatchEvent(new CustomEvent('exocv-lang-change', { detail: { lang: uiLang } }));
      scheduleSave();
    });
  });

  // ── CV language ──
  document.querySelectorAll('.cv-lang-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      cvLang = btn.dataset.cvlang;
      document.querySelectorAll('.cv-lang-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      if (currentStep === 7) renderCV();
      scheduleSave();
    });
  });

  // ── Photo toggle ──
  document.getElementById('togglePhoto').addEventListener('change', function() {
    showPhotoArea(this.checked);
    if (!this.checked) { photoDataUrl = null; }
    scheduleSave();
  });

  document.getElementById('btnUploadPhoto').addEventListener('click', function() {
    document.getElementById('photoFileInput').click();
  });

  document.getElementById('photoAvatar').addEventListener('click', function() {
    if (document.getElementById('togglePhoto').checked) {
      document.getElementById('photoFileInput').click();
    }
  });

  document.getElementById('photoFileInput').addEventListener('change', function() {
    var file = this.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast(t('msgPhotoTooBig'), 'err'); return; }
    var reader = new FileReader();
    reader.onload = function(e) {
      photoDataUrl = e.target.result;
      setPhotoPreview(photoDataUrl);
      showToast(t('msgPhotoAdded'), 'ok');
      scheduleSave();
    };
    reader.readAsDataURL(file);
  });

  // ── Summary counter ──
  document.getElementById('summary').addEventListener('input', function() {
    updateSummaryCounter();
    scheduleSave();
  });

  // ── Add cards ──
  document.getElementById('btnAddExp').addEventListener('click', function() { createExpCard(); });
  document.getElementById('btnAddEdu').addEventListener('click', function() { createEduCard(); });
  document.getElementById('btnAddLang').addEventListener('click', function() { createLangRow(); });
  document.getElementById('btnAddProject').addEventListener('click', function() { createProjectCard(); });
  document.getElementById('btnAddCert').addEventListener('click', function() { createCertCard(); });

  // ── Tags inputs ──
  initTagsInput('skillTagsInput', 'skillTagsList', 'skillTagsField');
  initTagsInput('softTagsInput',  'softTagsList',  'softTagsField');
  initTagsInput('hobbiesTagsInput', 'hobbiesTagsList', 'hobbiesTagsField');

  // ── Template picker ──
  document.querySelectorAll('.template-card').forEach(function(card) {
    card.addEventListener('click', function() {
      currentTemplate = card.dataset.tpl;
      document.querySelectorAll('.template-card').forEach(function(c) { c.classList.remove('active'); });
      card.classList.add('active');
      /* Auto-apply template default color only if user hasn't manually chosen one */
      if (typeof applyTemplateDefaultColor === 'function') applyTemplateDefaultColor(currentTemplate);
      renderCV();
      scheduleSave();
    });
  });

  // ── Mobile "Plus de modèles" toggle (Step 6) ──
  (function() {
    var toggle = document.getElementById('tplMobileToggle');
    if (!toggle) return;
    var label = document.getElementById('i18n-tplShowMore');
    function getLabels() {
      var L = (typeof LANG !== 'undefined' && LANG[uiLang]) ? LANG[uiLang] : {};
      return {
        more: L.tplShowMore || 'Plus de modèles',
        less: L.tplShowLess || 'Voir moins'
      };
    }
    toggle.addEventListener('click', function() {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      var labels = getLabels();
      if (label) label.textContent = expanded ? labels.more : labels.less;
    });
  })();

  // ── Template filter (Step 6) ──
  (function() {
    var PROFILE_TPLS = {
      student:    ['classic','minimal','timeline','modern','tech'],
      junior:     ['classic','studio','modern','minimal','tech','timeline','bold'],
      senior:     ['executive','compact','classic','elegant','split','signature'],
      techdev:    ['tech','minimal','grid','studio','modern','compact'],
      creative:   ['signature','elegant','noir','terra','bold','grid','timeline'],
      commercial: ['bold','signature','split','modern','studio','classic','terra','compact'],
      career:     ['classic','minimal','executive','timeline','compact']
    };

    var filterBtn    = document.getElementById('tplFilterBtn');
    var filterPanel  = document.getElementById('tplFilterPanel');
    var filterDot    = document.getElementById('tplFilterDot');
    var filterClear  = document.getElementById('tplFilterClear');
    var filterApply  = document.getElementById('tplFilterApply');
    var chips        = document.querySelectorAll('.tpl-chip');
    var selectedProfile = null;
    var activeFilter    = null;

    if (!filterBtn || !filterPanel) return;

    /* toggle panel */
    filterBtn.addEventListener('click', function() {
      filterPanel.classList.toggle('open');
    });

    /* chip selection — single choice */
    chips.forEach(function(chip) {
      chip.addEventListener('click', function() {
        chips.forEach(function(c) { c.classList.remove('selected'); });
        chip.classList.add('selected');
        selectedProfile = chip.dataset.profile;
      });
    });

    /* apply filter */
    filterApply.addEventListener('click', function() {
      if (!selectedProfile) return;
      activeFilter = selectedProfile;
      var allowed = PROFILE_TPLS[activeFilter] || [];

      document.querySelectorAll('.template-card').forEach(function(card) {
        var tpl = card.dataset.tpl;
        if (allowed.indexOf(tpl) === -1) {
          card.classList.add('tpl-hidden');
        } else {
          card.classList.remove('tpl-hidden');
        }
      });

      /* hide groups where all cards are hidden */
      document.querySelectorAll('.tpl-group').forEach(function(grp) {
        var visible = grp.querySelectorAll('.template-card:not(.tpl-hidden)').length;
        grp.classList.toggle('tpl-group-empty', visible === 0);
      });

      filterDot.classList.add('visible');
      filterClear.classList.add('visible');
      filterPanel.classList.remove('open');
    });

    /* clear filter */
    filterClear.addEventListener('click', function() {
      activeFilter = null; selectedProfile = null;
      document.querySelectorAll('.template-card').forEach(function(card) { card.classList.remove('tpl-hidden'); });
      document.querySelectorAll('.tpl-group').forEach(function(grp) { grp.classList.remove('tpl-group-empty'); });
      chips.forEach(function(c) { c.classList.remove('selected'); });
      filterDot.classList.remove('visible');
      filterClear.classList.remove('visible');
    });
  }());

  // ── Download button → ouvre le modal de format ──
  document.getElementById('btnPdfCta').addEventListener('click', openDownloadModal);
  document.getElementById('btnAiCta').addEventListener('click', launchAI);
  // btnPdfToolbar — garde null-check pour cache iOS Safari
  var _pdfTb = document.getElementById('btnPdfToolbar');
  if (_pdfTb) _pdfTb.addEventListener('click', openDownloadModal);

  // ── Listeners modal téléchargement ──
  var _dlClose = document.getElementById('btnCloseDownload');
  if (_dlClose) _dlClose.addEventListener('click', closeDownloadModal);

  var _dlPdf = document.getElementById('dlBtnPdf');
  if (_dlPdf) _dlPdf.addEventListener('click', function() { closeDownloadModal(); exportPDF(); });

  var _dlJpg = document.getElementById('dlBtnJpg');
  if (_dlJpg) _dlJpg.addEventListener('click', function() { exportImage('jpg'); });

  var _dlPng = document.getElementById('dlBtnPng');
  if (_dlPng) _dlPng.addEventListener('click', function() { exportImage('png'); });

  // Fermer en cliquant l'overlay
  var _dlModal = document.getElementById('modalDownload');
  if (_dlModal) _dlModal.addEventListener('click', function(e) {
    if (e.target === _dlModal) closeDownloadModal();
  });

  // ── Share buttons ──
  document.getElementById('btnShareCta').addEventListener('click', openShareModal);
  // btnShareToolbar supprimé du HTML toolbar — garde null-check pour cache iOS Safari
  var _shareTb = document.getElementById('btnShareToolbar');
  if (_shareTb) _shareTb.addEventListener('click', openShareModal);
  document.getElementById('btnCloseShare').addEventListener('click', closeShareModal);
  document.getElementById('modalShare').addEventListener('click', function(e) {
    if (e.target === this) closeShareModal();
  });
  document.getElementById('btnCopyLink').addEventListener('click', copyShareLink);
  document.getElementById('btnShareWa').addEventListener('click', function() { shareVia('wa'); });
  document.getElementById('btnShareLi').addEventListener('click', function() { shareVia('li'); });
  document.getElementById('btnShareEmail').addEventListener('click', function() { shareVia('email'); });

  // ── Clear data ──
  document.getElementById('btnClearData').addEventListener('click', clearAllData);

  // ── Export / Import JSON ──
  document.getElementById('btnExportJson').addEventListener('click', exportProfileJSON);
  document.getElementById('importJsonInput').addEventListener('change', function(e) {
    importProfileJSON(e.target.files[0]);
    e.target.value = '';  // reset pour permettre le même fichier
  });

  // ── Modal IA ──
  document.getElementById('btnCloseAi').addEventListener('click', closeAiModal);
  document.getElementById('btnCancelAi').addEventListener('click', closeAiModal);
  document.getElementById('btnApplyAi').addEventListener('click', applyAiImprovements);
  document.getElementById('modalAi').addEventListener('click', function(e) {
    if (e.target === this) closeAiModal();
  });

  // ── Profiles modal — btnOpenProfiles est maintenant un lien vers mes-cv.html ──
  document.getElementById('btnCloseProfiles').addEventListener('click', closeProfilesModal);
  document.getElementById('btnNewProfile').addEventListener('click', createProfileFromModal);
  document.getElementById('modalProfiles').addEventListener('click', function(e) {
    if (e.target === this) closeProfilesModal();
  });
  document.getElementById('profileSearchInput').addEventListener('input', function() {
    profileSearchQuery = this.value;
    renderProfilesList();
  });

  // ── ESC closes modals ──
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') { closeShareModal(); closeProfilesModal(); }
  });

  // ── Sidebar mobile toggle ──
  var sidebarToggle  = document.getElementById('sidebarToggle');
  var sidebar        = document.getElementById('sidebar');
  var sidebarOverlay = document.getElementById('sidebarOverlay');
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', function() {
      var isOpen = sidebar.classList.toggle('open');
      sidebarOverlay.classList.toggle('open');
      document.body.classList.toggle('sidebar-open', isOpen);
    });
  }
  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', function() {
      sidebar.classList.remove('open');
      sidebarOverlay.classList.remove('open');
      document.body.classList.remove('sidebar-open');
    });
  }

  // ── Auto-save on any form input ──
  document.addEventListener('input', function(e) {
    // Skip tag inputs (handled separately)
    if (e.target.classList.contains('tags-input')) return;
    scheduleSave();
  });
  document.addEventListener('change', function() { scheduleSave(); });

  // ── Live re-render on final preview step ──
  var renderTimer = null;
  document.addEventListener('input', function() {
    if (currentStep !== 7) return;
    clearTimeout(renderTimer);
    renderTimer = setTimeout(renderCV, 400);
  });
}

// ══ MOBILE BOTTOM NAV ════════════════════════════════════════

function mbnGoTo(n) {
  // Même logique que les step-items du topbar
  if (n === currentStep) return;
  if (currentStep === 1 && n > 1) {
    if (!validateStep1()) return;
  }
  if (n === 6) {
    goToStep6WithAuth();
    return;
  }
  if (n === 7) {
    goToStep7WithAuth();
    return;
  }
  goToStep(n);
}

function toggleMbnMenu() {
  var menu = document.getElementById('mbnMoreMenu');
  if (!menu) return;
  menu.hidden = !menu.hidden;
  // Fermer si clic en dehors
  if (!menu.hidden) {
    setTimeout(function() {
      document.addEventListener('click', function closeMbnMenu(e) {
        if (!menu.contains(e.target) && e.target.id !== 'mbnMoreBtn') {
          menu.hidden = true;
        }
        document.removeEventListener('click', closeMbnMenu);
      });
    }, 10);
  }
}

function updateMobileNav(n) {
  var items = document.querySelectorAll('.mbn-item');
  items.forEach(function(item) {
    var s = parseInt(item.dataset.step, 10);
    item.classList.remove('active', 'done');
    if (s === n)     item.classList.add('active');
    else if (s < n)  item.classList.add('done');
  });
  // Progress bar mobile
  var fill = document.getElementById('mbnProgressFill');
  if (fill) fill.style.width = (n / TOTAL_STEPS * 100) + '%';
}

// ══ HEADER AUTH MENU ═════════════════════════════════════════

function initHeaderAuthLegacy() {
  var wrap = document.getElementById('headerUserMenu');
  if (!wrap) return;
  var _t = window.ExoCVI18n ? window.ExoCVI18n.t.bind(window.ExoCVI18n) : function(k){return k;};
  function esc(value) {
    return String(value || '').replace(/[&<>"']/g, function(ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  if (Auth.isLoggedIn() && Auth.isVerified()) {
    var user  = Auth.getUser();
    var email = user ? user.email : '';
    var short = email.length > 24 ? email.slice(0, 22) + '…' : email;
    var plan = user ? (user.plan || 'free') : 'free';
    var planLabel = plan === 'max' ? '<span style="color:var(--gold-lt)">Max ✦</span>'
                  : plan === 'pro'  ? '<span style="color:#7dd3fc">Pro ✓</span>'
                  : _t('nav.upgrade');

    wrap.innerHTML =
      '<div class="sb-user-email">' +
        '<span class="online-dot"></span>' +
        '<span title="' + email + '">' + short + '</span>' +
      '</div>' +
      '<a href="dashboard.html" class="sb-menu-item">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>' +
        _t('nav.account') +
      '</a>' +
      '<a href="pricing.html" class="sb-menu-item">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' +
        planLabel +
      '</a>' +
      '<div class="sb-menu-sep"></div>' +
      '<button class="sb-menu-item danger" onclick="Auth.logout()">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
        _t('nav.logout') +
      '</button>';
  } else {
    wrap.innerHTML =
      '<a href="login.html" class="sb-login-btn">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
        _t('auth.btn.login') +
      '</a>';
  }
}

function toggleHeaderUserMenu() {}  // kept for compatibility

function initHeaderAuth() {
  var wrap = document.getElementById('headerUserMenu');
  if (!wrap) return;
  var _t = window.ExoCVI18n ? window.ExoCVI18n.t.bind(window.ExoCVI18n) : function(k){return k;};
  function esc(value) {
    return String(value || '').replace(/[&<>"']/g, function(ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  if (Auth.isLoggedIn() && Auth.isVerified()) {
    var user = Auth.getUser();
    var email = user ? user.email : '';
    var short = email.length > 24 ? email.slice(0, 22) + '...' : email;
    var plan = user ? (user.plan || 'free') : 'free';
    var planLabel = plan === 'max' ? '<span class="sb-plan-label sb-plan-max">Max</span>'
                  : plan === 'pro' ? '<span class="sb-plan-label sb-plan-pro">Pro</span>'
                  : '<span class="sb-plan-label sb-plan-free">' + esc(_t('nav.upgrade')) + '</span>';

    wrap.innerHTML =
      '<div class="sb-user-card">' +
        '<div class="sb-user-avatar">' + esc((email || '?').charAt(0).toUpperCase()) + '</div>' +
        '<div class="sb-user-meta">' +
          '<div class="sb-user-email">' +
            '<span class="online-dot"></span>' +
            '<span title="' + esc(email) + '">' + esc(short) + '</span>' +
          '</div>' +
          '<div class="sb-user-plan">' + planLabel + '</div>' +
        '</div>' +
      '</div>' +
      '<a href="dashboard.html" class="sb-menu-item">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>' +
        esc(_t('nav.account')) +
      '</a>' +
      '<a href="pricing.html" class="sb-menu-item">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' +
        planLabel +
      '</a>' +
      '<div class="sb-menu-sep"></div>' +
      '<button class="sb-menu-item danger" onclick="Auth.logout()">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
        esc(_t('nav.logout')) +
      '</button>';
  } else {
    wrap.innerHTML =
      '<a href="login.html" class="sb-login-btn">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
        esc(_t('auth.btn.login')) +
      '</a>';
  }
}

// ══ LOGIQUE IA ═══════════════════════════════════════════════

var AI_BASE = EXOCV_API;
var aiImproved   = null;   // résultat stocké après appel IA
var aiOldData    = null;   // données CV avant amélioration (pour comparaison)
var aiLetter     = null;

/* Ouvre la modal et lance les appels IA */
/* ── Formate un nombre de secondes en Xh Ymin Zs ── */
function formatDuration(sec) {
  var h = Math.floor(sec / 3600);
  var m = Math.floor((sec % 3600) / 60);
  var s = sec % 60;
  var parts = [];
  if (h > 0) parts.push(h + 'h');
  if (m > 0) parts.push(m + 'min');
  if (s > 0 || parts.length === 0) parts.push(s + 's');
  return parts.join(' ');
}

/* ── Traduit un message d'erreur IA quota depuis la réponse serveur ── */
function buildAiQuotaMsg(d) {
  var _t = typeof t === 'function' ? t : function(k, fb) { return fb || k; };
  if (d.cooldown && d.remainSec) {
    return (_t('msgAiCooldown') || '⏱ Attendez encore {s}.').replace('{s}', formatDuration(d.remainSec));
  }
  if (d.dailyLimit) return _t('msgAiDailyLimit') || 'Limite journalière atteinte.';
  if (d.noCredits) {
    if (d.remainSec) {
      return (_t('msgAiNoCredits') || 'Quota gratuit atteint. Revenez dans {s}.').replace('{s}', formatDuration(d.remainSec));
    }
    return _t('msgAiNoCredits') || 'Quota gratuit atteint.';
  }
  return d.error || _t('msgAiGenericError') || 'Erreur IA.';
}

function launchAI() {
  aiOldData = collectCVData();
  showAiModal('loading');

  var token = Auth.getToken();
  var headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'X-Requested-With': 'XMLHttpRequest' };
  var lang    = typeof cvLang !== 'undefined' ? cvLang : 'fr';

  // Strip photo from payload (not needed by AI + can exceed server 100KB limit)
  var cvPayload = Object.assign({}, aiOldData);
  delete cvPayload.photo;

  fetch(AI_BASE + '/ai/improve', {
    method: 'POST', headers: headers,
    body: JSON.stringify({ cv: cvPayload, jobDesc: aiOldData.jobDesc || '', lang: lang })
  })
  .then(function(r) { return r.json(); })
  .then(function(data) {
    if (data.error) {
      var isUpgrade = !!(data.upgrade || data.cooldown || data.dailyLimit || data.noCredits);
      showAiError(buildAiQuotaMsg(data), isUpgrade);
      return;
    }
    aiImproved = data.improved;
    buildComparisonView(aiOldData, data.improved);
    showAiModal('result');
  })
  .catch(function(err) {
    showAiError(t('msgAiServerDown'));
  });
}

function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function buildComparisonView(old, improved) {
  var container = document.getElementById('aiCompareContent');
  if (!container) return;
  var html = '';

  var lblBefore = t('ai.compare.before') || 'Avant';
  var lblAfter  = t('ai.compare.after')  || 'Après ✨';
  var lblEmpty  = t('ai.compare.empty')  || '(vide)';

  function section(label, oldText, newText) {
    return '<div style="margin-bottom:1.3rem">' +
      '<div class="ai-compare-section-title">' + label + '</div>' +
      '<div class="ai-compare-grid">' +
        '<div class="ai-compare-col ai-compare-old">' +
          '<div class="ai-compare-col-head">' + lblBefore + '</div>' +
          '<div class="ai-compare-col-body">' + escHtml(oldText || lblEmpty) + '</div>' +
        '</div>' +
        '<div class="ai-compare-col ai-compare-new">' +
          '<div class="ai-compare-col-head">' + lblAfter + '</div>' +
          '<div class="ai-compare-col-body">' + escHtml(newText || '') + '</div>' +
        '</div>' +
      '</div></div>';
  }

  // Titre du poste
  if (improved.jobTitle) {
    html += section(t('ai.compare.jobTitle') || 'Titre du poste', old.jobTitle, improved.jobTitle);
  }

  // Résumé
  if (improved.summary) {
    html += section(t('ai.compare.summary') || 'Résumé professionnel', old.summary, improved.summary);
  }

  // Expériences
  if (improved.exps && improved.exps.length) {
    var oldExps = old.exps || [];
    improved.exps.forEach(function(e) {
      var oe = oldExps[e.index] || {};
      var base = t('ai.compare.exp') || 'Expérience';
      var label = base + (oe.pos ? ' — ' + oe.pos : oe.company ? ' — ' + oe.company : ' ' + (e.index + 1));
      html += section(label, oe.desc, e.desc);
    });
  }

  // Formation
  if (improved.edus && improved.edus.length) {
    var oldEdus = old.edus || [];
    improved.edus.forEach(function(e) {
      var oe = oldEdus[e.index] || {};
      var base = t('ai.compare.edu') || 'Formation';
      var label = base + (oe.degree ? ' — ' + oe.degree : oe.school ? ' — ' + oe.school : ' ' + (e.index + 1));
      html += section(label, oe.desc, e.desc);
    });
  }

  // Compétences techniques
  if (improved.skills && improved.skills.length) {
    html += section(t('ai.compare.skills') || 'Compétences techniques',
      (old.skills || []).join(', '),
      improved.skills.join(', ')
    );
  }

  // Compétences comportementales
  if (improved.soft && improved.soft.length) {
    html += section(t('ai.compare.soft') || 'Compétences comportementales',
      (old.soft || []).join(', '),
      improved.soft.join(', ')
    );
  }

  // Projets
  if (improved.projs && improved.projs.length) {
    var oldProjs = old.projs || [];
    improved.projs.forEach(function(e) {
      var op = oldProjs[e.index] || {};
      var base = t('ai.compare.proj') || 'Projet';
      var label = base + (op.name ? ' — ' + op.name : ' ' + (e.index + 1));
      html += section(label, op.desc, e.desc);
    });
  }

  // Liste des améliorations
  if (improved.improvements && improved.improvements.length) {
    var lblImprovements = t('ai.compare.improvements') || 'Points améliorés';
    html += '<div style="margin-bottom:.4rem"><div class="ai-compare-section-title">' + lblImprovements + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:.35rem">';
    improved.improvements.forEach(function(item) {
      html += '<div style="display:flex;gap:.5rem;align-items:flex-start;font-size:.81rem;color:#c8d0e0;padding:.4rem .7rem;background:rgba(0,113,227,.06);border:1px solid rgba(0,113,227,.18);border-radius:7px">' +
        '<svg style="flex-shrink:0;margin-top:2px" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0071e3" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' +
        '<span>' + escHtml(item) + '</span></div>';
    });
    html += '</div></div>';
  }

  container.innerHTML = html;
}

/* Afficher un état de la modal */
function showAiModal(state) {
  var modal = document.getElementById('modalAi');
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  document.getElementById('aiLoading').style.display = state === 'loading' ? 'flex' : 'none';
  document.getElementById('aiResult').style.display  = state === 'result'  ? 'flex' : 'none';
  document.getElementById('aiError').style.display   = state === 'error'   ? 'flex' : 'none';
}

function showAiError(msg, isUpgrade) {
  document.getElementById('aiErrorMsg').textContent = msg || t('msgAiGenericError');
  var retryBtn   = document.getElementById('btnRetryAi');
  var upgradeBtn = document.getElementById('btnUpgradeAi');
  if (retryBtn)   retryBtn.style.display   = isUpgrade ? 'none' : '';
  if (upgradeBtn) upgradeBtn.style.display = isUpgrade ? 'inline-flex' : 'none';
  showAiModal('error');
}

function closeAiModal() {
  document.getElementById('modalAi').style.display = 'none';
  document.body.style.overflow = '';
}


/* Appliquer les améliorations au CV */
function applyAiImprovements() {
  if (!aiImproved) return;

  // Appliquer le titre du poste
  if (aiImproved.jobTitle) {
    var jobTitleEl = document.getElementById('jobTitle');
    if (jobTitleEl) {
      jobTitleEl.value = aiImproved.jobTitle;
      jobTitleEl.dispatchEvent(new Event('input'));
    }
  }

  // Appliquer le summary
  if (aiImproved.summary) {
    var summaryEl = document.getElementById('summary');
    if (summaryEl) {
      summaryEl.value = aiImproved.summary;
      summaryEl.dispatchEvent(new Event('input'));
    }
  }

  // Appliquer les descriptions d'expériences
  if (aiImproved.exps && aiImproved.exps.length) {
    var expCards = document.querySelectorAll('.exp-card');
    aiImproved.exps.forEach(function(e) {
      var card = expCards[e.index];
      if (card) {
        var descEl = card.querySelector('.exp-desc');
        if (descEl && e.desc) {
          descEl.value = e.desc;
          descEl.dispatchEvent(new Event('input'));
        }
      }
    });
  }

  // Appliquer les descriptions de formation
  if (aiImproved.edus && aiImproved.edus.length) {
    var eduCards = document.querySelectorAll('.edu-card');
    aiImproved.edus.forEach(function(e) {
      var card = eduCards[e.index];
      if (card) {
        var descEl = card.querySelector('.edu-desc');
        if (descEl && e.desc) {
          descEl.value = e.desc;
          descEl.dispatchEvent(new Event('input'));
        }
      }
    });
  }

  // Appliquer les compétences techniques si fournies
  if (aiImproved.skills && aiImproved.skills.length) {
    var skillList = document.getElementById('skillTagsList');
    if (skillList) {
      skillList.innerHTML = '';
      aiImproved.skills.forEach(function(s) { appendTag(s, skillList); });
    }
  }

  // Appliquer les compétences comportementales
  if (aiImproved.soft && aiImproved.soft.length) {
    var softList = document.getElementById('softTagsList');
    if (softList) {
      softList.innerHTML = '';
      aiImproved.soft.forEach(function(s) { appendTag(s, softList); });
    }
  }

  // Appliquer les descriptions de projets
  if (aiImproved.projs && aiImproved.projs.length) {
    var projCards = document.querySelectorAll('.proj-card');
    aiImproved.projs.forEach(function(e) {
      var card = projCards[e.index];
      if (card) {
        var descEl = card.querySelector('.proj-desc');
        if (descEl && e.desc) {
          descEl.value = e.desc;
          descEl.dispatchEvent(new Event('input'));
        }
      }
    });
  }

  // Re-render le CV + sauvegarder
  scheduleSave();
  renderCV();
  closeAiModal();
  showToast(t('msgAiApplied'), 'ok');

  // Reveal score button in final CTA (only visible after AI improvement)
  var scoreBtn = document.getElementById('btnScoreCta');
  if (scoreBtn) scoreBtn.style.display = '';
}

/* Copier la lettre */
function copyLetter() {
  if (!aiLetter) return;
  navigator.clipboard.writeText(aiLetter).then(function() {
    showToast(t('msgLetterCopied'), 'ok');
  }).catch(function() {
    showToast(t('msgCopyFailed'), 'err');
  });
}

// ══ EXPORT / IMPORT JSON ═════════════════════════════════════

function exportProfileJSON() {
  // Exporter le profil actif en JSON téléchargeable
  var data = snapshotCurrent();
  var list = getAllProfiles();
  var meta = list.find(function(p) { return p.id === activeProfileId; }) || {};

  var exportObj = {
    exocv_version: '2.0',
    exported_at:   new Date().toISOString(),
    profile: {
      name:      meta.name    || 'Mon CV',
      tpl:       meta.tpl     || 'classic',
      updatedAt: meta.updatedAt || Date.now()
    },
    data: data,
    photo: photoDataUrl || null
  };

  var blob     = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
  var url      = URL.createObjectURL(blob);
  var filename = (meta.name || 'mon_cv').replace(/[^a-zA-Z0-9_\-]/g, '_') + '_ExoCV.json';

  var a = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function() { URL.revokeObjectURL(url); }, 1000);

  showToast(t('msgJsonExported'), 'ok');
}

function importProfileJSON(file) {
  if (!file) return;
  if (!file.name.endsWith('.json')) {
    showToast(t('msgJsonOnly'), 'err'); return;
  }
  if (file.size > 10_000_000) {
    showToast(t('msgFileTooLarge'), 'err'); return;
  }

  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var obj = JSON.parse(e.target.result);

      // Valider la structure
      if (!obj || !obj.exocv_version || !obj.data) {
        showToast(t('msgJsonInvalid'), 'err'); return;
      }

      var name = (obj.profile && obj.profile.name) || 'CV importé';
      if (!window.confirm(t('msgImportConfirm').replace('{n}', name))) return;

      // Créer un nouveau profil avec les données importées
      var newId   = createNewProfile(name);
      var data    = obj.data;
      data.version = 5;
      data.tpl = (obj.profile && obj.profile.tpl) || data.tpl || 'classic';

      saveProfileData(newId, data);

      // Photo
      if (obj.photo) {
        try {
          var photoKey = (window.ExoCVStorage && window.ExoCVStorage.profilePhotoKey)
            ? window.ExoCVStorage.profilePhotoKey(newId)
            : 'exocv_guest_profile_' + newId + '_photo';
          localStorage.setItem(photoKey, obj.photo);
        } catch(e2) {}
      }

      // Mettre à jour le template dans la meta
      var list = getAllProfiles();
      var meta = list.find(function(p) { return p.id === newId; });
      if (meta) {
        meta.tpl       = data.tpl;
        meta.preview   = (typeof buildPreviewName === 'function') ? buildPreviewName(data) : name;
        meta.thumb     = (typeof buildThumb === 'function') ? buildThumb(data) : (meta.thumb || '?');
        meta.updatedAt = Date.now();
        saveAllProfiles(list);
      }

      // Charger le profil importé
      saveCurrentProfile();
      restoreProfile(newId);
      updateActiveProfileName();
      goToStep(1);
      showToast(t('msgImported').replace('{n}', name), 'ok');

      // Sync cloud si connecté
      if (typeof CVSync !== 'undefined') {
        setTimeout(function() { CVSync.push(); }, 1000);
      }

    } catch(err) {
      console.error('Import JSON error:', err);
      showToast(t('msgImportError'), 'err');
    }
  };
  reader.readAsText(file);
}

function consumeAdvancedReturnIntent(activeId) {
  var raw = null;
  try { raw = sessionStorage.getItem('exocv_adv_return_intent'); } catch(e) {}
  if (!raw) return activeId;

  try {
    var intent = JSON.parse(raw);
    var scope = (window.ExoCVStorage && window.ExoCVStorage.scope) ? window.ExoCVStorage.scope() : 'guest';
    var isFresh = !intent.ts || Date.now() - intent.ts < 12 * 60 * 60 * 1000;
    var list = (typeof getAllProfiles === 'function') ? getAllProfiles() : [];
    var exists = intent.id && list.some(function(p) { return p && p.id === intent.id; });
    if (intent.scope === scope && isFresh && exists) {
      if (typeof setActiveId === 'function') setActiveId(intent.id);
      try { sessionStorage.setItem('exocv_open_cv_lock', JSON.stringify(intent)); } catch(e2) {}
      return intent.id;
    }
  } catch(e) {}

  try { sessionStorage.removeItem('exocv_adv_return_intent'); } catch(e2) {}
  return activeId;
}

// ══ INIT ══════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', function() {
  placeStep7Lock();
  syncBuilderSeoVisibility(currentStep);

  // Set initial progress bar
  document.getElementById('progressFill').style.width = (1 / TOTAL_STEPS * 100) + '%';

  // Wire all events first
  wireEvents();

  // Init preview zoom buttons (no dependency on the final step being active)
  if (typeof initPreviewZoomBtns === 'function') initPreviewZoomBtns();

  // Init profile system (migrates old data if needed)
  var activeId = initProfiles();
  activeId = consumeAdvancedReturnIntent(activeId);
  var requestedProfileId = (typeof consumeOpenProfileIntent === 'function') ? consumeOpenProfileIntent() : null;
  if (requestedProfileId) activeId = requestedProfileId;

  // Try to restore active profile
  var restored = restoreProfile(activeId);

  // If nothing, add default empty cards
  if (!restored) {
    createExpCard();
    createEduCard();
    createLangRow();
    createProjectCard();
    createCertCard();
  }
  // Always sync sidebar buttons and apply UI language (whether data was restored or not)
  document.querySelectorAll('.lang-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.lang === uiLang);
  });
  applyUILang();

  // Init customization panel (after restore so colors apply)
  initCustomize();

  // Update header profile name
  updateActiveProfileName();

  // ── Return from advanced customization page ──
  var advReturnKey = (typeof getAdvancedReturnKey === 'function') ? getAdvancedReturnKey() : 'exocv_adv_return';
  if (localStorage.getItem(advReturnKey) === '1') {
    localStorage.removeItem(advReturnKey);
    var advState = localStorage.getItem((typeof getAdvancedStateKey === 'function') ? getAdvancedStateKey() : 'exocv_adv_state');
    if (advState) {
      try {
        var parsed = JSON.parse(advState);
        if (parsed.activeId && parsed.activeId !== activeProfileId && typeof restoreProfile === 'function') {
          restoreProfile(parsed.activeId);
        } else if (parsed.activeId && typeof setActiveId === 'function') {
          setActiveId(parsed.activeId);
        }
        /* Restore template */
        if (parsed.tpl) {
          currentTemplate = parsed.tpl;
          /* Sync template selector UI */
          document.querySelectorAll('[data-tpl]').forEach(function(card) {
            var isActive = card.dataset.tpl === parsed.tpl;
            card.classList.toggle('selected', isActive);
            card.classList.toggle('active',   isActive);
          });
        }
        /* Restore color/font */
        if (parsed.customize && typeof restoreCustomizeState === 'function') {
          restoreCustomizeState(parsed.customize);
        }
        if (typeof saveCurrentProfile === 'function') {
          saveCurrentProfile();
        }
        if (typeof CVSync !== 'undefined') {
          setTimeout(function() { CVSync.push(); }, 500);
        }
      } catch(e) {}
    }
    applyAdvancedStyles();
    try { sessionStorage.removeItem('exocv_adv_return_intent'); } catch(e) {}
    setTimeout(function() { goToStep(7); }, 150);
  }

  // ── Post-auth redirect : if user just came back from auth.html ──
  if ((window.location.hash === '#step6' || window.location.hash === '#step7') && Auth.isLoggedIn() && Auth.isVerified()) {
    var returnStep = window.location.hash === '#step7' ? 7 : 6;
    history.replaceState(null, '', window.location.pathname);
    setTimeout(function() { goToStep(returnStep); }, 150);
  } else {
    // ── Restaurer la dernière étape après actualisation ──
    var savedStep = parseInt(localStorage.getItem(builderStepKey()) || '1', 10);
    if (savedStep > 1 && savedStep <= TOTAL_STEPS) {
      setTimeout(function() {
        if (savedStep === 6) {
          goToStep6WithAuth();
        } else if (savedStep === 7) {
          goToStep7WithAuth();
        } else {
          goToStep(savedStep);
        }
      }, 200);
    }
  }

  // ── Checkout success : refresh user plan from server ──
  var urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('checkout') === 'ok' && Auth.isLoggedIn()) {
    history.replaceState(null, '', window.location.pathname);
    fetch(AI_BASE + '/auth/me', {
      headers: { 'Authorization': 'Bearer ' + Auth.getToken() }
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
      if (d.user) {
        Auth.saveSession(Auth.getToken(), d.user);
        initHeaderAuth();
        var plan = d.user.plan || 'free';
        var msg = plan === 'max' ? t('msgPlanMax') : plan === 'pro' ? t('msgPlanPro') : t('msgPaymentOk');
        showToast(msg, 'ok');
      }
    })
    .catch(function() {});
  }

  // Initialiser le menu auth dans le header
  initHeaderAuth();

  // Recalculer l'échelle du preview au redimensionnement (mobile/landscape rotation)
  var _fitPreviewTimer = null;
  function _debouncedFitPreview() {
    clearTimeout(_fitPreviewTimer);
    _fitPreviewTimer = setTimeout(function() {
      if (typeof fitPreview === 'function') fitPreview();
    }, 120);
  }
  window.addEventListener('resize', _debouncedFitPreview);
  // iOS Safari : visualViewport change quand le clavier apparaît / disparaît
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', _debouncedFitPreview);
  }

  console.log('%cExoCV loaded ✓', 'color:#0071e3;font-weight:bold;font-size:13px;');
});
