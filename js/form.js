/* ── form.js ── */
'use strict';

var expCounter  = 0;
var eduCounter  = 0;
var langCounter = 0;
var projCounter = 0;
var certCounter = 0;

// ── TOAST ─────────────────────────────────────────────────────
function showToast(msg, type, dur) {
  dur = dur || 3500;
  var wrap = document.getElementById('toasts');
  if (!wrap) return;

  var icons = {
    ok:   '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>',
    err:  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    info: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
  };

  var el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : ' info');
  el.style.setProperty('--toast-dur', (dur / 1000) + 's');
  el.innerHTML =
    '<div class="toast-icon">' + (icons[type] || icons.info) + '</div>' +
    '<span>' + (typeof msg === 'string' ? msg.replace(/^[✓⚠⏳]+\s*/, '') : msg) + '</span>';

  wrap.appendChild(el);
  setTimeout(function() {
    el.style.animation = 'tOut .3s ease forwards';
    setTimeout(function() { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
  }, dur);
}

// ── PHOTO ─────────────────────────────────────────────────────
function showPhotoArea(visible) {
  var area = document.getElementById('photoUploadArea');
  if (!area) return;
  if (visible) { area.classList.add('visible'); }
  else {
    area.classList.remove('visible');
    photoDataUrl = null;
    var av = document.getElementById('photoAvatar');
    if (av) av.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
  }
}

function setPhotoPreview(dataUrl) {
  var av = document.getElementById('photoAvatar');
  if (av) av.innerHTML = '<img src="' + dataUrl + '" alt="Photo"/>';
}

// ── SUMMARY COUNTER ───────────────────────────────────────────
function updateSummaryCounter() {
  var ta = document.getElementById('summary');
  var ct = document.getElementById('summaryCounter');
  if (!ta || !ct) return;
  if (ta.value.length > 500) ta.value = ta.value.slice(0, 500);
  ct.textContent = ta.value.length + ' / 500';
}

// ══ ARROW REORDER ENGINE ══════════════════════════════════════

// Refresh disabled state of arrows after any change
function refreshArrows(listId) {
  var list = document.getElementById(listId);
  if (!list) return;
  var cards = list.querySelectorAll('.item-card');
  cards.forEach(function(card, idx) {
    var btnUp   = card.querySelector('.btn-move-up');
    var btnDown = card.querySelector('.btn-move-down');
    if (btnUp) {
      btnUp.disabled = (idx === 0);
      btnUp.classList.toggle('arrow-disabled', idx === 0);
    }
    if (btnDown) {
      btnDown.disabled = (idx === cards.length - 1);
      btnDown.classList.toggle('arrow-disabled', idx === cards.length - 1);
    }
  });
}

// Move a card up or down with animation
function moveCard(card, listId, direction) {
  var list = document.getElementById(listId);
  if (!list) return;
  var cards = Array.from(list.querySelectorAll('.item-card'));
  var idx   = cards.indexOf(card);
  var targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= cards.length) return;

  var offset = direction === 'up' ? '-8px' : '8px';
  card.style.transition = 'transform .18s cubic-bezier(.4,0,.2,1), opacity .18s';
  card.style.transform  = 'translateY(' + offset + ')';
  card.style.opacity    = '0.55';

  setTimeout(function() {
    if (direction === 'up') {
      list.insertBefore(card, cards[targetIdx]);
    } else {
      list.insertBefore(card, cards[targetIdx].nextSibling);
    }
    // Reset visual
    card.style.transition = 'transform .15s cubic-bezier(.4,0,.2,1), opacity .15s';
    card.style.transform  = direction === 'up' ? 'translateY(4px)' : 'translateY(-4px)';
    card.style.opacity    = '1';
    setTimeout(function() {
      card.style.transition = '';
      card.style.transform  = '';
      card.style.opacity    = '';
    }, 150);

    refreshArrows(listId);
    scheduleSave();
  }, 160);
}

// Generate arrow buttons HTML
function arrowBtnsHTML() {
  return '<div class="card-arrows">' +
    '<button type="button" class="btn-move-up arrow-disabled" title="Monter" disabled>' +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><polyline points="18 15 12 9 6 15"/></svg>' +
    '</button>' +
    '<button type="button" class="btn-move-down arrow-disabled" title="Descendre" disabled>' +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><polyline points="6 9 12 15 18 9"/></svg>' +
    '</button>' +
  '</div>';
}

// Wire arrow buttons for a card
function wireArrows(card, listId) {
  var up   = card.querySelector('.btn-move-up');
  var down = card.querySelector('.btn-move-down');
  if (up)   up.addEventListener('click',   function() { moveCard(card, listId, 'up');   });
  if (down) down.addEventListener('click', function() { moveCard(card, listId, 'down'); });
}

// ── EXPERIENCE CARD ───────────────────────────────────────────
function createExpCard(data) {
  data = data || {};
  expCounter++;
  var num = expCounter;
  var tr  = LANG[uiLang] || LANG.fr;
  var isCurrent = data.current || false;

  var card = document.createElement('div');
  card.className = 'item-card exp-card';
  card.dataset.cardId = num;
  card.innerHTML =
    '<div class="card-head">' +
      '<span class="card-label">' + tr.expCard + ' ' + num + '</span>' +
      '<div class="card-head-right">' +
        arrowBtnsHTML() +
        '<button type="button" class="btn-remove-card" title="Supprimer">✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="card-grid">' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldPos + '</label>' +
        '<input type="text" class="field-input exp-pos" placeholder="' + tr.fldPos + '" value="' + esc(data.pos || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldCompany + '</label>' +
        '<input type="text" class="field-input exp-company" placeholder="Acme Corp" value="' + esc(data.company || '') + '"/>' +
      '</div>' +
      '<div class="date-pair">' +
        '<div class="field-wrap">' +
          '<label class="field-label">' + tr.fldStart + '</label>' +
          '<input type="month" class="field-input exp-start" value="' + esc(data.start || '') + '"/>' +
        '</div>' +
        '<span class="date-sep">→</span>' +
        '<div class="field-wrap">' +
          '<label class="field-label">' + tr.fldEnd + '</label>' +
          '<input type="month" class="field-input exp-end" value="' + esc(data.end || '') + '"' + (isCurrent ? ' disabled' : '') + '/>' +
        '</div>' +
      '</div>' +
      '<label class="current-check">' +
        '<input type="checkbox" class="exp-current"' + (isCurrent ? ' checked' : '') + '/> ' + tr.fldCurrent +
      '</label>' +
      '<div class="field-wrap col-2">' +
        '<label class="field-label">' + tr.fldDesc + '</label>' +
        '<div class="ats-hint">' + tr.expHint + '</div>' +
        '<textarea class="field-textarea exp-desc" rows="3" placeholder="...">' + esc(data.desc || '') + '</textarea>' +
      '</div>' +
    '</div>';

  card.querySelector('.btn-remove-card').addEventListener('click', function() {
    removeCardAnimated(card, 'expList');
  });
  card.querySelector('.exp-current').addEventListener('change', function() {
    var endInput = card.querySelector('.exp-end');
    endInput.disabled = this.checked;
    if (this.checked) endInput.value = '';
  });

  wireArrows(card, 'expList');
  document.getElementById('expList').appendChild(card);
  refreshArrows('expList');
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── EDUCATION CARD ────────────────────────────────────────────
function createEduCard(data) {
  data = data || {};
  eduCounter++;
  var num = eduCounter;
  var tr  = LANG[uiLang] || LANG.fr;

  var card = document.createElement('div');
  card.className = 'item-card edu-card';
  card.innerHTML =
    '<div class="card-head">' +
      '<span class="card-label">' + tr.eduCard + ' ' + num + '</span>' +
      '<div class="card-head-right">' +
        arrowBtnsHTML() +
        '<button type="button" class="btn-remove-card" title="Supprimer">✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="card-grid">' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldDegree + '</label>' +
        '<input type="text" class="field-input edu-degree" placeholder="Master..." value="' + esc(data.degree || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldSchool + '</label>' +
        '<input type="text" class="field-input edu-school" placeholder="Université..." value="' + esc(data.school || '') + '"/>' +
      '</div>' +
      '<div class="date-pair">' +
        '<div class="field-wrap">' +
          '<label class="field-label">' + tr.fldStartYear + '</label>' +
          '<input type="number" class="field-input edu-sy" min="1960" max="2030" placeholder="2020" value="' + esc(data.sy || '') + '"/>' +
        '</div>' +
        '<span class="date-sep">→</span>' +
        '<div class="field-wrap">' +
          '<label class="field-label">' + tr.fldEndYear + '</label>' +
          '<input type="number" class="field-input edu-ey" min="1960" max="2030" placeholder="2023" value="' + esc(data.ey || '') + '"/>' +
        '</div>' +
      '</div>' +
      '<div class="field-wrap col-2">' +
        '<label class="field-label">' + tr.fldEduDesc + '</label>' +
        '<textarea class="field-textarea edu-desc" rows="2" placeholder="...">' + esc(data.desc || '') + '</textarea>' +
      '</div>' +
    '</div>';

  card.querySelector('.btn-remove-card').addEventListener('click', function() {
    removeCardAnimated(card, 'eduList');
  });

  wireArrows(card, 'eduList');
  document.getElementById('eduList').appendChild(card);
  refreshArrows('eduList');
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── LANG ROW ──────────────────────────────────────────────────
function createLangRow(data) {
  data = data || {};
  langCounter++;
  var tr     = LANG[uiLang] || LANG.fr;
  var levels = tr.levels;

  var savedLevel = '';
  if (data.levelIdx !== undefined && data.levelIdx >= 0 && data.levelIdx < levels.length) {
    savedLevel = levels[data.levelIdx];
  } else if (data.level) {
    savedLevel = levels.indexOf(data.level) >= 0 ? data.level : levels[0];
  }

  var row = document.createElement('div');
  row.className = 'lang-row lang-row-item';
  var opts = levels.map(function(l) {
    return '<option value="' + l + '"' + (l === savedLevel ? ' selected' : '') + '>' + l + '</option>';
  }).join('');

  row.innerHTML =
    '<div class="field-wrap">' +
      '<label class="field-label">' + tr.fldLang + '</label>' +
      '<input type="text" class="field-input lang-name" placeholder="Anglais" value="' + esc(data.name || '') + '"/>' +
    '</div>' +
    '<div class="field-wrap narrow">' +
      '<label class="field-label">' + tr.fldLevel + '</label>' +
      '<select class="field-select lang-level-select">' + opts + '</select>' +
    '</div>' +
    '<button type="button" class="btn-remove-lang" title="Supprimer">✕</button>';

  var sel = row.querySelector('.lang-level-select');
  sel._langLevels = levels;

  row.querySelector('.btn-remove-lang').addEventListener('click', function() {
    removeCardAnimated(row, null);
  });

  document.getElementById('langList').appendChild(row);
}

// ── PROJECT CARD ──────────────────────────────────────────────
function createProjectCard(data) {
  data = data || {};
  projCounter++;
  var num = projCounter;
  var tr  = LANG[uiLang] || LANG.fr;

  var card = document.createElement('div');
  card.className = 'item-card proj-card';
  card.innerHTML =
    '<div class="card-head">' +
      '<span class="card-label">' + tr.projCard + ' ' + num + '</span>' +
      '<div class="card-head-right">' +
        arrowBtnsHTML() +
        '<button type="button" class="btn-remove-card" title="Supprimer">✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="card-grid">' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldProjName + '</label>' +
        '<input type="text" class="field-input proj-name" placeholder="' + tr.phProjName + '" value="' + esc(data.name || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldProjLink + '</label>' +
        '<input type="text" class="field-input proj-link" placeholder="github.com/user/projet" value="' + esc(data.link || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap col-2">' +
        '<label class="field-label">' + tr.fldProjTech + '</label>' +
        '<input type="text" class="field-input proj-tech" placeholder="' + tr.phProjTech + '" value="' + esc(data.tech || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap col-2">' +
        '<label class="field-label">' + tr.fldProjDesc + '</label>' +
        '<textarea class="field-textarea proj-desc" rows="2" placeholder="' + tr.phProjDesc + '">' + esc(data.desc || '') + '</textarea>' +
      '</div>' +
    '</div>';

  card.querySelector('.btn-remove-card').addEventListener('click', function() {
    removeCardAnimated(card, 'projectList');
  });

  wireArrows(card, 'projectList');
  document.getElementById('projectList').appendChild(card);
  refreshArrows('projectList');
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── CERTIFICATION CARD ────────────────────────────────────────
function createCertCard(data) {
  data = data || {};
  certCounter++;
  var num = certCounter;
  var tr  = LANG[uiLang] || LANG.fr;

  var card = document.createElement('div');
  card.className = 'item-card cert-card';
  card.innerHTML =
    '<div class="card-head">' +
      '<span class="card-label">' + tr.certCard + ' ' + num + '</span>' +
      '<div class="card-head-right">' +
        arrowBtnsHTML() +
        '<button type="button" class="btn-remove-card" title="Supprimer">✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="card-grid">' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldCertName + '</label>' +
        '<input type="text" class="field-input cert-name" placeholder="' + tr.phCertName + '" value="' + esc(data.name || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldCertOrg + '</label>' +
        '<input type="text" class="field-input cert-org" placeholder="' + tr.phCertOrg + '" value="' + esc(data.org || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldCertYear + '</label>' +
        '<input type="number" class="field-input cert-year" min="1990" max="2030" placeholder="2024" value="' + esc(data.year || '') + '"/>' +
      '</div>' +
      '<div class="field-wrap">' +
        '<label class="field-label">' + tr.fldCertId + '</label>' +
        '<input type="text" class="field-input cert-id" placeholder="ABC-12345" value="' + esc(data.certId || '') + '"/>' +
      '</div>' +
    '</div>';

  card.querySelector('.btn-remove-card').addEventListener('click', function() {
    removeCardAnimated(card, 'certList');
  });

  wireArrows(card, 'certList');
  document.getElementById('certList').appendChild(card);
  refreshArrows('certList');
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── TAGS ──────────────────────────────────────────────────────
function initTagsInput(inputId, listId, fieldId) {
  var input = document.getElementById(inputId);
  var field = document.getElementById(fieldId);
  if (!input || !field) return;

  field.addEventListener('click', function(e) {
    if (e.target === field || e.target.classList.contains('tags-list')) {
      input.focus();
    }
  });

  input.addEventListener('keydown', function(e) {
    var val = input.value.trim().replace(/,\s*$/, '');
    if ((e.key === 'Enter' || e.key === ',') && val) {
      e.preventDefault();
      appendTag(val, document.getElementById(listId));
      input.value = '';
      scheduleSave();
    }
    if (e.key === 'Backspace' && !input.value) {
      var list = document.getElementById(listId);
      var last = list.lastElementChild;
      if (last) list.removeChild(last);
    }
  });

  // Bouton "+" pour mobile (et desktop) — évite la dépendance à la touche Entrée
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tags-add-btn';
  btn.setAttribute('aria-label', 'Ajouter');
  btn.textContent = '+';
  btn.addEventListener('click', function() {
    var val = input.value.trim().replace(/,\s*$/, '');
    if (!val) { input.focus(); return; }
    appendTag(val, document.getElementById(listId));
    input.value = '';
    scheduleSave();
    input.focus();
  });
  field.appendChild(btn);
}

function appendTag(text, listEl) {
  if (!text || !listEl) return;
  var existing = [];
  listEl.querySelectorAll('.tag-item').forEach(function(t) { existing.push(t.dataset.value); });
  if (existing.indexOf(text.toLowerCase()) > -1) return;

  var tag = document.createElement('span');
  tag.className = 'tag-item';
  tag.dataset.value = text.toLowerCase();
  tag.innerHTML = text + '<button type="button" class="tag-remove" aria-label="Supprimer">×</button>';
  tag.querySelector('.tag-remove').addEventListener('click', function() {
    if (tag.parentNode) tag.parentNode.removeChild(tag);
    scheduleSave();
  });
  listEl.appendChild(tag);
}

// ── HELPERS ───────────────────────────────────────────────────
function removeCardAnimated(el, listId) {
  el.style.transition = 'opacity .2s, transform .2s';
  el.style.opacity = '0';
  el.style.transform = 'translateX(-8px)';
  setTimeout(function() {
    if (el.parentNode) el.parentNode.removeChild(el);
    if (listId) refreshArrows(listId);
    scheduleSave();
  }, 220);
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
