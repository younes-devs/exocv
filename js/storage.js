/* ── storage.js ── */
'use strict';

var STORAGE_KEY = 'exocv_v4';
var saveTimer   = null;
var photoDataUrl = null;

// ── SAVE ──────────────────────────────────────────────────────
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(doSave, 900);
}

function doSave() {
  try {
    var payload = {
      version: 4,
      ts: Date.now(),
      uiLang: uiLang,
      cvLang: cvLang,
      tpl: currentTemplate,
      usePhoto: document.getElementById('togglePhoto').checked,
      fields: collectFields(),
      exps:   collectExps(),
      edus:   collectEdus(),
      skills: getTagValues('skillTagsList'),
      soft:   getTagValues('softTagsList'),
      langs:  collectLangs(),
      projs:  collectProjs(),
      certs:  collectCerts(),
      hobbies: getTagValues('hobbiesTagsList'),
      customize: (typeof getCustomizeState === 'function') ? getCustomizeState() : null
    };
    // Photo stored separately (large base64)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    if (photoDataUrl) {
      try { localStorage.setItem(STORAGE_KEY + '_photo', photoDataUrl); }
      catch(e) { /* quota — skip photo */ }
    } else {
      localStorage.removeItem(STORAGE_KEY + '_photo');
    }
    showSaveIndicator();
  } catch(e) {
    console.warn('ExoCV save error:', e);
  }
}

function showSaveIndicator() {
  var el = document.getElementById('saveBadge');
  if (!el) return;
  el.classList.add('saved');
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(function() { el.classList.remove('saved'); }, 2500);
}

// ── COLLECT HELPERS (used by save AND by render) ───────────────
function collectFields() {
  var ids = ['firstName','lastName','jobTitle','email','phone','city','country','linkedin','website','summary','jobDesc'];
  var out = {};
  ids.forEach(function(id) {
    var el = document.getElementById(id);
    out[id] = el ? el.value : '';
  });
  return out;
}

function collectExps() {
  var out = [];
  document.querySelectorAll('.exp-card').forEach(function(card) {
    var id = card.dataset.cardId;
    out.push({
      pos:     getVal(card, '.exp-pos'),
      company: getVal(card, '.exp-company'),
      start:   getVal(card, '.exp-start'),
      end:     getVal(card, '.exp-end'),
      current: card.querySelector('.exp-current').checked,
      desc:    getVal(card, '.exp-desc')
    });
  });
  return out;
}

function collectEdus() {
  var out = [];
  document.querySelectorAll('.edu-card').forEach(function(card) {
    out.push({
      degree: getVal(card, '.edu-degree'),
      school: getVal(card, '.edu-school'),
      sy:     getVal(card, '.edu-sy'),
      ey:     getVal(card, '.edu-ey'),
      desc:   getVal(card, '.edu-desc')
    });
  });
  return out;
}

function collectLangs() {
  var out = [];
  document.querySelectorAll('.lang-row-item').forEach(function(row) {
    var sel = row.querySelector('.lang-level-select');
    var levelVal = sel ? sel.value : '';
    var levelLevels = (sel && sel._langLevels) ? sel._langLevels : (LANG[uiLang]||LANG.fr).levels;
    var levelIdx = levelLevels.indexOf(levelVal);
    out.push({
      name:     getVal(row, '.lang-name'),
      level:    levelVal,
      levelIdx: levelIdx >= 0 ? levelIdx : 0
    });
  });
  return out;
}

function collectProjs() {
  var out = [];
  document.querySelectorAll('.proj-card').forEach(function(card) {
    out.push({
      name: getVal(card, '.proj-name'),
      link: getVal(card, '.proj-link'),
      tech: getVal(card, '.proj-tech'),
      desc: getVal(card, '.proj-desc')
    });
  });
  return out;
}

function collectCerts() {
  var out = [];
  document.querySelectorAll('.cert-card').forEach(function(card) {
    out.push({
      name:   getVal(card, '.cert-name'),
      org:    getVal(card, '.cert-org'),
      year:   getVal(card, '.cert-year'),
      certId: getVal(card, '.cert-id')
    });
  });
  return out;
}

function getVal(parent, selector) {
  var el = parent.querySelector(selector);
  return el ? el.value : '';
}

function getTagValues(listId) {
  var out = [];
  document.querySelectorAll('#' + listId + ' .tag-item').forEach(function(tag) {
    out.push(tag.dataset.value);
  });
  return out;
}

// ── LOAD ──────────────────────────────────────────────────────
function loadAndRestore() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    var d = JSON.parse(raw);
    if (!d || d.version !== 4) return false;

    // Language
    if (d.uiLang) {
      uiLang = d.uiLang;
      document.querySelectorAll('.lang-btn').forEach(function(b) {
        b.classList.toggle('active', b.dataset.lang === uiLang);
      });
      applyUILang();
    }
    if (d.cvLang) {
      cvLang = d.cvLang;
      document.querySelectorAll('.cv-lang-btn').forEach(function(b) {
        b.classList.toggle('active', b.dataset.cvlang === cvLang);
      });
    }

    // Template
    if (d.tpl) {
      currentTemplate = d.tpl;
      document.querySelectorAll('.template-card').forEach(function(c) {
        c.classList.toggle('active', c.dataset.tpl === d.tpl);
      });
    }

    // Photo
    var savedPhoto = localStorage.getItem(STORAGE_KEY + '_photo');
    if (d.usePhoto && savedPhoto) {
      photoDataUrl = savedPhoto;
      document.getElementById('togglePhoto').checked = true;
      showPhotoArea(true);
      setPhotoPreview(savedPhoto);
    }

    // Fields
    if (d.fields) {
      Object.keys(d.fields).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.value = d.fields[id];
      });
      updateSummaryCounter();
    }

    // Experiences
    if (d.exps && d.exps.length) {
      d.exps.forEach(function(e) { createExpCard(e); });
    } else { createExpCard(); }

    // Education
    if (d.edus && d.edus.length) {
      d.edus.forEach(function(e) { createEduCard(e); });
    } else { createEduCard(); }

    // Skills
    if (d.skills && d.skills.length) {
      var sl = document.getElementById('skillTagsList');
      d.skills.forEach(function(s) { appendTag(s, sl); });
    }
    if (d.soft && d.soft.length) {
      var sfl = document.getElementById('softTagsList');
      d.soft.forEach(function(s) { appendTag(s, sfl); });
    }

    // Languages
    if (d.langs && d.langs.length) {
      d.langs.forEach(function(l) { createLangRow(l); });
    } else { createLangRow(); }

    // Projects
    if (d.projs && d.projs.length) {
      d.projs.forEach(function(p) { createProjectCard(p); });
    } else { createProjectCard(); }

    // Certifications
    if (d.certs && d.certs.length) {
      d.certs.forEach(function(c) { createCertCard(c); });
    } else { createCertCard(); }

    // Hobbies
    if (d.hobbies && d.hobbies.length) {
      var hl = document.getElementById('hobbiesTagsList');
      d.hobbies.forEach(function(h) { appendTag(h, hl); });
    }

    // Customization
    if (d.customize && typeof restoreCustomizeState === 'function') {
      restoreCustomizeState(d.customize);
    }

    showToast(t('msgRestored'), 'ok');
    return true;
  } catch(e) {
    console.warn('ExoCV restore error:', e);
    return false;
  }
}

function clearAllData() {
  if (!window.confirm(t('confirmClear'))) return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_KEY + '_photo');
  location.reload();
}