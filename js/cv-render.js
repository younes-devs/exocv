/* ── cv-render.js ── */
'use strict';

var currentTemplate = 'classic';

// ── DATE FORMAT ───────────────────────────────────────────────
function fmtDate(s) {
  if (!s) return '';
  if (/^\d{4}-\d{2}$/.test(s)) {
    var parts = s.split('-');
    var y = parts[0], m = parseInt(parts[1], 10) - 1;
    var months = {
      fr: ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'],
      en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      ar: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
      es: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'],
      de: ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez']
    };
    return (months[cvLang] || months.fr)[m] + ' ' + y;
  }
  return s;
}

// ── MINI ICONS ────────────────────────────────────────────────
var ICONS = {
  email:    '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
  phone:    '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-5.99-5.99 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-.73a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 17z"/></svg>',
  location: '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  linkedin: '<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>',
  globe:    '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>'
};

// ── COLLECT CV DATA ───────────────────────────────────────────
function collectCVData() {
  var f = collectFields();
  return {
    firstName: f.firstName,
    lastName:  f.lastName,
    jobTitle:  f.jobTitle,
    email:     f.email,
    phone:     f.phone,
    city:      f.city,
    country:   f.country,
    linkedin:  f.linkedin,
    website:   f.website,
    summary:   f.summary,
    photo:     (document.getElementById('togglePhoto').checked && photoDataUrl) ? photoDataUrl : null,
    jobDesc:   (function(){ var el = document.getElementById('jobDesc'); return el ? el.value.trim() : ''; })(),
    exps:      collectExps(),
    edus:      collectEdus(),
    skills:    getTagValues('skillTagsList'),
    soft:      getTagValues('softTagsList'),
    langs:     collectLangs(),
    projs:     collectProjs(),
    certs:     collectCerts(),
    hobbies:   getTagValues('hobbiesTagsList')
  };
}

function buildContacts(d) {
  var items = [];
  if (d.email)   items.push({ icon: 'email',    text: d.email });
  if (d.phone)   items.push({ icon: 'phone',    text: d.phone });
  var loc = [d.city, d.country].filter(Boolean).join(', ');
  if (loc)       items.push({ icon: 'location', text: loc });
  if (d.linkedin) items.push({ icon: 'linkedin', text: d.linkedin });
  if (d.website)  items.push({ icon: 'globe',    text: d.website });
  return items;
}

// ── RENDER SECTIONS — ATS-optimized semantic HTML ─────────────

function renderExpSection(d, cls, present) {
  var exps = (d.exps || []).filter(function(e) { return e.pos || e.company; });
  if (!exps.length) return '';
  var rows = exps.map(function(e) {
    var dateStr = (e.start ? fmtDate(e.start) + ' — ' : '') + (e.current ? present : fmtDate(e.end));
    return '<div class="cv-entry">' +
      '<div class="cv-entry-head">' +
        '<h3 class="cv-entry-title">' + (e.pos || '') + '</h3>' +
        '<span class="cv-entry-date">' + dateStr + '</span>' +
      '</div>' +
      (e.company ? '<p class="cv-entry-org">' + e.company + '</p>' : '') +
      (e.desc    ? '<p class="cv-entry-desc">' + e.desc + '</p>' : '') +
    '</div>';
  }).join('');
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvExp') + '</h2>' + rows + '</section>';
}

function renderEduSection(d, cls) {
  var edus = (d.edus || []).filter(function(e) { return e.degree || e.school; });
  if (!edus.length) return '';
  var rows = edus.map(function(e) {
    var dateStr = (e.sy || '') + (e.sy && e.ey ? ' — ' : '') + (e.ey || '');
    return '<div class="cv-entry">' +
      '<div class="cv-entry-head">' +
        '<h3 class="cv-entry-title">' + (e.degree || '') + '</h3>' +
        '<span class="cv-entry-date">' + dateStr + '</span>' +
      '</div>' +
      (e.school ? '<p class="cv-entry-org">' + e.school + '</p>' : '') +
      (e.desc   ? '<p class="cv-entry-desc">' + e.desc + '</p>' : '') +
    '</div>';
  }).join('');
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvEdu') + '</h2>' + rows + '</section>';
}

function renderSkillSection(d) {
  var html = '';
  if (d.skills && d.skills.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSkills') + '</h2>' +
      '<ul class="cv-tags-wrap">' + d.skills.map(function(s) { return '<li class="cv-tag">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  if (d.soft && d.soft.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSoft') + '</h2>' +
      '<ul class="cv-tags-wrap">' + d.soft.map(function(s) { return '<li class="cv-tag">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  return html;
}

function getLangLevel(l) {
  if (l.levelIdx !== undefined && l.levelIdx >= 0) {
    var levels = (LANG[cvLang] || LANG.fr).levels;
    return levels[l.levelIdx] || l.level || '';
  }
  return l.level || '';
}

function renderLangSection(d) {
  var langs = (d.langs || []).filter(function(l) { return l.name; });
  if (!langs.length) return '';
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvLangs') + '</h2>' +
    '<ul class="cv-lang-wrap">' + langs.map(function(l) {
      var lv = getLangLevel(l);
      return '<li class="cv-lang-item">' + l.name + (lv ? '<span class="cv-lang-level"> — ' + lv + '</span>' : '') + '</li>';
    }).join('') + '</ul></section>';
}

function renderProjSection(d) {
  var projs = (d.projs || []).filter(function(p) { return p.name; });
  if (!projs.length) return '';
  var rows = projs.map(function(p) {
    return '<div class="cv-entry">' +
      '<div class="cv-entry-head">' +
        '<h3 class="cv-entry-title">' + p.name + '</h3>' +
        (p.link ? '<span class="cv-proj-link">' + p.link + '</span>' : '') +
      '</div>' +
      (p.tech ? '<p class="cv-entry-org">' + p.tech + '</p>' : '') +
      (p.desc ? '<p class="cv-entry-desc">' + p.desc + '</p>' : '') +
    '</div>';
  }).join('');
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvProjects') + '</h2>' + rows + '</section>';
}

function renderCertSection(d) {
  var certs = (d.certs || []).filter(function(c) { return c.name; });
  if (!certs.length) return '';
  var rows = certs.map(function(c) {
    return '<div class="cv-entry">' +
      '<div class="cv-entry-head">' +
        '<h3 class="cv-entry-title">' + c.name + '</h3>' +
        (c.year ? '<span class="cv-entry-date">' + c.year + '</span>' : '') +
      '</div>' +
      (c.org ? '<p class="cv-entry-org">' + c.org + (c.certId ? ' · ' + c.certId : '') + '</p>' : '') +
    '</div>';
  }).join('');
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvCerts') + '</h2>' + rows + '</section>';
}

function renderHobbiesSection(d) {
  var hobbies = (d.hobbies || []);
  if (!hobbies.length) return '';
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvHobbies') + '</h2>' +
    '<ul class="cv-tags-wrap">' + hobbies.map(function(h) { return '<li class="cv-tag">' + h + '</li>'; }).join('') + '</ul></section>';
}

// ── CONTACTS — texte pur + label pour ATS ─────────────────────
function renderContactsATS(contacts) {
  // Chaque contact = texte lisible, icône SVG cachée via aria-hidden
  return contacts.map(function(c) {
    return '<span class="cv-contact-item">' +
      '<span aria-hidden="true">' + ICONS[c.icon] + '</span>' +
      ' ' + c.text +
    '</span>';
  }).join('');
}

// ── CLASSIC — soft skills & hobbies as bullet list (no background) ──
function renderClassicSoftAndSkills(d) {
  var html = '';
  if (d.skills && d.skills.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSkills') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.skills.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  if (d.soft && d.soft.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSoft') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.soft.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  return html;
}
function renderClassicHobbies(d) {
  var hobbies = d.hobbies || [];
  if (!hobbies.length) return '';
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvHobbies') + '</h2>' +
    '<ul class="cv-bullets-wrap">' + hobbies.map(function(h) { return '<li class="cv-bullet">' + h + '</li>'; }).join('') + '</ul></section>';
}

// ── TEMPLATE: CLASSIC ─────────────────────────────────────────
function renderClassic(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-classic' + rtl + '">' +
    '<div class="cv-header">' +
      '<div class="cv-header-row">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div>' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
          '<div class="cv-contacts">' +
            renderContactsATS(contacts) +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-classic', present) +
      renderEduSection(d, 'cv-classic') +
      renderClassicSoftAndSkills(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderClassicHobbies(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: MODERN ──────────────────────────────────────────
function renderModern(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  var sidebar =
    '<div class="cv-sidebar">' +
      (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
      '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
      (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
      (contacts.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvContact') + '</div>' +
        contacts.map(function(c) {
          return '<div class="cv-contact-item"><span aria-hidden="true">' + ICONS[c.icon] + '</span> ' + c.text + '</div>';
        }).join('') + '</div>' : '') +
      (d.skills && d.skills.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvSkills') + '</div>' +
        '<ul class="cv-sb-bullet-list">' + d.skills.map(function(s) { return '<li class="cv-sb-bullet">' + s + '</li>'; }).join('') + '</ul></div>' : '') +
      (d.soft && d.soft.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvSoft') + '</div>' +
        '<ul class="cv-sb-bullet-list">' + d.soft.map(function(s) { return '<li class="cv-sb-bullet">' + s + '</li>'; }).join('') + '</ul></div>' : '') +
      ((d.langs || []).filter(function(l){return l.name;}).length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvLangs') + '</div>' +
        '<ul class="cv-sb-skill-list">' + d.langs.filter(function(l){return l.name;}).map(function(l) {
          var lv = getLangLevel(l);
          return '<li class="cv-lang-item"><span>' + l.name + '</span>' + (lv ? '<span class="cv-lang-level"> — ' + lv + '</span>' : '') + '</li>';
        }).join('') + '</ul></div>' : '') +
      ((d.hobbies || []).length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvHobbies') + '</div>' +
        '<ul class="cv-sb-bullet-list">' + d.hobbies.map(function(h) { return '<li class="cv-sb-bullet">' + h + '</li>'; }).join('') + '</ul></div>' : '') +
    '</div>';

  var main =
    '<div class="cv-main">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-modern', present) +
      renderEduSection(d, 'cv-modern') +
      renderProjSection(d) +
      renderCertSection(d) +
    '</div>';

  return '<div class="cv-paper cv-modern-layout' + rtl + '">' + sidebar + main + '</div>';
}

// ── MINIMAL — soft skills & hobbies as bullet list ──
function renderMinimalSoftAndSkills(d) {
  var html = '';
  if (d.skills && d.skills.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSkills') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.skills.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  if (d.soft && d.soft.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSoft') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.soft.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  return html;
}
function renderMinimalHobbies(d) {
  var hobbies = d.hobbies || [];
  if (!hobbies.length) return '';
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvHobbies') + '</h2>' +
    '<ul class="cv-bullets-wrap">' + hobbies.map(function(h) { return '<li class="cv-bullet">' + h + '</li>'; }).join('') + '</ul></section>';
}

// ── TEMPLATE: MINIMAL ─────────────────────────────────────────
function renderMinimal(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-minimal-layout' + rtl + '">' +
    '<div class="cv-header">' +
      '<div>' +
        '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
        (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
        '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' +
      '</div>' +
      (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
    '</div>' +
    (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
    renderExpSection(d, 'cv-minimal', present) +
    renderEduSection(d, 'cv-minimal') +
    renderMinimalSoftAndSkills(d) +
    renderLangSection(d) +
    renderProjSection(d) +
    renderCertSection(d) +
    renderMinimalHobbies(d) +
  '</div>';
}

// ── SHARED — bullet skills & hobbies (used by Tech, Timeline, Elegant, Compact, Grid) ──
function renderBulletSkillSection(d) {
  var html = '';
  if (d.skills && d.skills.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSkills') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.skills.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  if (d.soft && d.soft.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSoft') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.soft.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  return html;
}
function renderBulletHobbiesSection(d) {
  var hobbies = d.hobbies || [];
  if (!hobbies.length) return '';
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvHobbies') + '</h2>' +
    '<ul class="cv-bullets-wrap">' + hobbies.map(function(h) { return '<li class="cv-bullet">' + h + '</li>'; }).join('') + '</ul></section>';
}

// ── EXECUTIVE — skills & hobbies as bullet list ──
function renderExecutiveSkills(d) {
  var html = '';
  if (d.skills && d.skills.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSkills') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.skills.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  if (d.soft && d.soft.length) {
    html += '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSoft') + '</h2>' +
      '<ul class="cv-bullets-wrap">' + d.soft.map(function(s) { return '<li class="cv-bullet">' + s + '</li>'; }).join('') + '</ul></section>';
  }
  return html;
}
function renderExecutiveHobbies(d) {
  var hobbies = d.hobbies || [];
  if (!hobbies.length) return '';
  return '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvHobbies') + '</h2>' +
    '<ul class="cv-bullets-wrap">' + hobbies.map(function(h) { return '<li class="cv-bullet">' + h + '</li>'; }).join('') + '</ul></section>';
}

// ── TEMPLATE: EXECUTIVE ───────────────────────────────────────
function renderExecutive(d) {
  var rtl      = cvLang === 'ar' ? ' rtl' : '';
  var present  = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-executive' + rtl + '">' +
    '<div class="cv-header">' +
      (d.photo ? '<div class="cv-photo-wrap"><img class="cv-photo" src="' + d.photo + '" alt="Photo"/></div>' : '') +
      '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
      (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
      '<div class="cv-contacts">' +
        renderContactsATS(contacts) +
      '</div>' +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-executive', present) +
      renderEduSection(d, 'cv-executive') +
      renderExecutiveSkills(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderExecutiveHobbies(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: TECH ────────────────────────────────────────────
function renderTech(d) {
  var rtl      = cvLang === 'ar' ? ' rtl' : '';
  var present  = tc('cvPresent');
  var contacts = buildContacts(d);

  // Tech uses pill-style dates — override exp section
  var exps = (d.exps || []).filter(function(e) { return e.pos || e.company; });
  var expHTML = '';
  if (exps.length) {
    expHTML = '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvExp') + '</h2>' +
      exps.map(function(e) {
        var dateStr = (e.start ? fmtDate(e.start) + ' — ' : '') + (e.current ? present : fmtDate(e.end));
        return '<div class="cv-entry">' +
          '<div class="cv-entry-head">' +
            '<h3 class="cv-entry-title">' + (e.pos || '') + '</h3>' +
            '<span class="cv-entry-date">' + dateStr + '</span>' +
          '</div>' +
          (e.company ? '<p class="cv-entry-org">' + e.company + '</p>' : '') +
          (e.desc ? '<p class="cv-entry-desc">' + e.desc + '</p>' : '') +
        '</div>';
      }).join('') + '</section>';
  }

  return '<div class="cv-paper cv-tech-layout' + rtl + '">' +
    '<div class="cv-accent-bar"></div>' +
    '<div class="cv-tech-inner">' +
      '<div class="cv-header">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div>' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
          '<div class="cv-contacts">' +
            renderContactsATS(contacts) +
          '</div>' +
        '</div>' +
      '</div>' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      expHTML +
      renderEduSection(d, 'cv-tech') +
      renderBulletSkillSection(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderBulletHobbiesSection(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: TIMELINE ────────────────────────────────────────
function renderTimeline(d) {
  var rtl      = cvLang === 'ar' ? ' rtl' : '';
  var present  = tc('cvPresent');
  var contacts = buildContacts(d);

  // Timeline wraps exp & edu entries in a tl-entries container
  function tlSection(items, titleKey, isTl) {
    var filtered = items.filter(function(e) { return e.pos || e.company || e.degree || e.school; });
    if (!filtered.length) return '';
    var rows = filtered.map(function(e) {
      var title  = e.pos || e.degree || '';
      var org    = e.company || e.school || '';
      var sy     = e.start || e.sy || '';
      var ey     = e.end || e.ey || '';
      var curr   = e.current || false;
      var dateStr = sy ? (fmtDate(sy) || sy) + ' — ' + (curr ? present : (fmtDate(ey) || ey)) : (ey || '');
      return '<div class="cv-entry">' +
        '<div class="cv-entry-head">' +
          '<h3 class="cv-entry-title">' + title + '</h3>' +
          '<span class="cv-entry-date">' + dateStr + '</span>' +
        '</div>' +
        (org ? '<p class="cv-entry-org">' + org + '</p>' : '') +
        (e.desc ? '<p class="cv-entry-desc">' + e.desc + '</p>' : '') +
      '</div>';
    }).join('');
    return '<section class="cv-section"><h2 class="cv-section-title">' + tc(titleKey) + '</h2>' +
      (isTl ? '<div class="cv-tl-entries">' + rows + '</div>' : rows) +
    '</section>';
  }

  return '<div class="cv-paper cv-timeline-layout' + rtl + '">' +
    '<div class="cv-header">' +
      '<div class="cv-header-row">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div>' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
          '<div class="cv-contacts">' +
            renderContactsATS(contacts) +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      tlSection(d.exps || [], 'cvExp', true) +
      tlSection(d.edus || [], 'cvEdu', true) +
      renderBulletSkillSection(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderBulletHobbiesSection(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: ELEGANT ─────────────────────────────────────────
function renderElegant(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-elegant' + rtl + '">' +
    '<div class="cv-header">' +
      (d.photo ? '<div class="cv-elegant-photo-wrap"><img class="cv-photo" src="' + d.photo + '" alt="Photo"/></div>' : '') +
      '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
      (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
      '<div class="cv-elegant-rule"><span class="cv-elegant-ornament">◆</span></div>' +
      (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
    '</div>' +
    '<div class="cv-elegant-body">' +
      '<div class="cv-elegant-main">' +
        (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
        renderExpSection(d, 'cv-elegant', present) +
        renderEduSection(d, 'cv-elegant') +
        renderProjSection(d) +
        renderCertSection(d) +
      '</div>' +
      '<div class="cv-elegant-aside">' +
        renderBulletSkillSection(d) +
        renderLangSection(d) +
        renderBulletHobbiesSection(d) +
      '</div>' +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: BOLD ────────────────────────────────────────────
function renderBold(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-bold-layout' + rtl + '">' +
    '<div class="cv-header">' +
      '<div class="cv-bold-header-inner">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div class="cv-bold-header-text">' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
        '</div>' +
      '</div>' +
      (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-bold', present) +
      renderEduSection(d, 'cv-bold') +
      renderBulletSkillSection(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderBulletHobbiesSection(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: COMPACT ─────────────────────────────────────────
function renderCompact(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  var exps = (d.exps || []).filter(function(e) { return e.pos || e.company; });
  var expHTML = '';
  if (exps.length) {
    expHTML = '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvExp') + '</h2>' +
      '<table class="cv-compact-table"><tbody>' +
      exps.map(function(e) {
        var dateStr = (e.start ? fmtDate(e.start) + ' – ' : '') + (e.current ? present : fmtDate(e.end));
        return '<tr class="cv-compact-row">' +
          '<td class="cv-compact-date">' + dateStr + '</td>' +
          '<td class="cv-compact-detail">' +
            '<strong class="cv-entry-title">' + (e.pos || '') + '</strong>' +
            (e.company ? '<span class="cv-compact-at"> @ ' + e.company + '</span>' : '') +
            (e.desc ? '<br/><span class="cv-entry-desc">' + e.desc + '</span>' : '') +
          '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></section>';
  }

  var edus = (d.edus || []).filter(function(e) { return e.degree || e.school; });
  var eduHTML = '';
  if (edus.length) {
    eduHTML = '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvEdu') + '</h2>' +
      '<table class="cv-compact-table"><tbody>' +
      edus.map(function(e) {
        var dateStr = (e.sy || '') + (e.sy && e.ey ? ' – ' : '') + (e.ey || '');
        return '<tr class="cv-compact-row">' +
          '<td class="cv-compact-date">' + dateStr + '</td>' +
          '<td class="cv-compact-detail">' +
            '<strong class="cv-entry-title">' + (e.degree || '') + '</strong>' +
            (e.school ? '<span class="cv-compact-at"> @ ' + e.school + '</span>' : '') +
            (e.desc ? '<br/><span class="cv-entry-desc">' + e.desc + '</span>' : '') +
          '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></section>';
  }

  return '<div class="cv-paper cv-compact-layout' + rtl + '">' +
    '<div class="cv-header">' +
      (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
      '<div>' +
        '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
        (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
        (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
      '</div>' +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      expHTML +
      eduHTML +
      renderBulletSkillSection(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderBulletHobbiesSection(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: SPLIT ───────────────────────────────────────────
function renderSplit(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  var sidebar =
    '<div class="cv-split-sidebar">' +
      (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
      (contacts.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvContact') + '</div>' +
        contacts.map(function(c) {
          return '<div class="cv-contact-item"><span aria-hidden="true">' + ICONS[c.icon] + '</span> ' + c.text + '</div>';
        }).join('') + '</div>' : '') +
      (d.skills && d.skills.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvSkills') + '</div>' +
        '<ul class="cv-sb-bullet-list">' + d.skills.map(function(s) { return '<li class="cv-sb-bullet">' + s + '</li>'; }).join('') + '</ul></div>' : '') +
      (d.soft && d.soft.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvSoft') + '</div>' +
        '<ul class="cv-sb-bullet-list">' + d.soft.map(function(s) { return '<li class="cv-sb-bullet">' + s + '</li>'; }).join('') + '</ul></div>' : '') +
      ((d.langs || []).filter(function(l) { return l.name; }).length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvLangs') + '</div>' +
        '<ul class="cv-sb-skill-list">' + d.langs.filter(function(l) { return l.name; }).map(function(l) {
          var lv = getLangLevel(l);
          return '<li class="cv-lang-item"><span>' + l.name + '</span>' + (lv ? '<span class="cv-lang-level"> — ' + lv + '</span>' : '') + '</li>';
        }).join('') + '</ul></div>' : '') +
      (d.hobbies && d.hobbies.length ? '<div class="cv-sb-section"><div class="cv-sb-title">' + tc('cvHobbies') + '</div>' +
        '<ul class="cv-sb-bullet-list">' + d.hobbies.map(function(h) { return '<li class="cv-sb-bullet">' + h + '</li>'; }).join('') + '</ul></div>' : '') +
    '</div>';

  var main =
    '<div class="cv-split-main">' +
      '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
      (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-split', present) +
      renderEduSection(d, 'cv-split') +
      renderProjSection(d) +
      renderCertSection(d) +
    '</div>';

  return '<div class="cv-paper cv-split-layout' + rtl + '">' + main + sidebar + '</div>';
}

// ── TEMPLATE: NOIR ────────────────────────────────────────────
function renderNoir(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-noir-layout' + rtl + '">' +
    '<div class="cv-header">' +
      '<div class="cv-noir-header-inner">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div class="cv-noir-header-text">' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
        '</div>' +
      '</div>' +
      (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-noir', present) +
      renderEduSection(d, 'cv-noir') +
      renderSkillSection(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderHobbiesSection(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: TERRA ────────────────────────────────────────────
function renderTerra(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  return '<div class="cv-paper cv-terra-layout' + rtl + '">' +
    '<div class="cv-header">' +
      '<div class="cv-terra-header-row">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div class="cv-terra-header-text">' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
          (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="cv-terra-rule"></div>' +
    '</div>' +
    '<div class="cv-body">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-terra', present) +
      renderEduSection(d, 'cv-terra') +
      renderSkillSection(d) +
      renderLangSection(d) +
      renderProjSection(d) +
      renderCertSection(d) +
      renderHobbiesSection(d) +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: GRID ─────────────────────────────────────────────
function renderGrid(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  var leftHTML =
    renderBulletSkillSection(d) +
    renderLangSection(d) +
    renderBulletHobbiesSection(d);

  var rightHTML =
    (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
    renderExpSection(d, 'cv-grid', present) +
    renderEduSection(d, 'cv-grid') +
    renderProjSection(d) +
    renderCertSection(d);

  return '<div class="cv-paper cv-grid-layout' + rtl + '">' +
    '<div class="cv-header">' +
      '<div class="cv-header-inner">' +
        (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '<div class="cv-header-text">' +
          '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
          (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
          (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="cv-grid-body">' +
      '<div class="cv-grid-left">' + leftHTML + '</div>' +
      '<div class="cv-grid-right">' + rightHTML + '</div>' +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: STUDIO ─────────────────────────────────────────
function renderStudio(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);

  var aside =
    '<aside class="cv-studio-aside">' +
      renderBulletSkillSection(d) +
      renderLangSection(d) +
      renderBulletHobbiesSection(d) +
    '</aside>';

  var main =
    '<main class="cv-studio-main">' +
      (d.summary ? '<section class="cv-section cv-studio-summary"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-studio', present) +
      renderEduSection(d, 'cv-studio') +
      renderProjSection(d) +
      renderCertSection(d) +
    '</main>';

  return '<div class="cv-paper cv-studio-layout' + rtl + '">' +
    '<div class="cv-studio-rail"></div>' +
    '<div class="cv-studio-inner">' +
      '<header class="cv-header">' +
        '<div class="cv-studio-headline">' +
          '<div class="cv-studio-titleblock">' +
            '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
            (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
          '</div>' +
          (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
        '</div>' +
        (contacts.length ? '<div class="cv-contacts">' + renderContactsATS(contacts) + '</div>' : '') +
      '</header>' +
      '<div class="cv-studio-body">' + main + aside + '</div>' +
    '</div>' +
  '</div>';
}

// ── TEMPLATE: SIGNATURE ──────────────────────────────────────
function renderSignature(d) {
  var rtl = cvLang === 'ar' ? ' rtl' : '';
  var present = tc('cvPresent');
  var contacts = buildContacts(d);
  var initial = ((d.firstName || d.lastName || 'E').trim().charAt(0) || 'E').toUpperCase();

  var side =
    '<aside class="cv-signature-side">' +
      (contacts.length ? '<section class="cv-section cv-signature-contact"><h2 class="cv-section-title">' + tc('cvContact') + '</h2>' +
        contacts.map(function(c) { return '<div class="cv-contact-item"><span aria-hidden="true">' + ICONS[c.icon] + '</span> ' + c.text + '</div>'; }).join('') + '</section>' : '') +
      renderBulletSkillSection(d) +
      renderLangSection(d) +
      renderBulletHobbiesSection(d) +
    '</aside>';

  var main =
    '<main class="cv-signature-main">' +
      (d.summary ? '<section class="cv-section"><h2 class="cv-section-title">' + tc('cvSum') + '</h2><p class="cv-summary">' + d.summary + '</p></section>' : '') +
      renderExpSection(d, 'cv-signature', present) +
      renderEduSection(d, 'cv-signature') +
      renderProjSection(d) +
      renderCertSection(d) +
    '</main>';

  return '<div class="cv-paper cv-signature-layout' + rtl + '">' +
    '<header class="cv-header">' +
      '<div class="cv-signature-mark">' + initial + '</div>' +
      '<div class="cv-signature-headtext">' +
        '<h1 class="cv-name">' + (d.firstName || '') + ' ' + (d.lastName || '') + '</h1>' +
        (d.jobTitle ? '<p class="cv-jobtitle">' + d.jobTitle + '</p>' : '') +
      '</div>' +
      (d.photo ? '<img class="cv-photo" src="' + d.photo + '" alt="Photo"/>' : '') +
    '</header>' +
    '<div class="cv-signature-body">' + main + side + '</div>' +
  '</div>';
}

// ── PREVIEW : zoom utilisateur ───────────────────────────────
var _previewUserZoom = 0;  // paliers ±1, chacun = ±0.08 du ratio auto

/* Câble les boutons +/− de zoom. Appelé une fois au chargement. */
function initPreviewZoomBtns() {
  var btnIn  = document.getElementById('btnZoomIn');
  var btnOut = document.getElementById('btnZoomOut');
  if (btnIn && !btnIn._zpluswired) {
    btnIn._zpluswired = true;
    btnIn.addEventListener('click', function() {
      _previewUserZoom = Math.min(_previewUserZoom + 1, 5);
      fitPreview();
    });
  }
  if (btnOut && !btnOut._zminuswired) {
    btnOut._zminuswired = true;
    btnOut.addEventListener('click', function() {
      _previewUserZoom = Math.max(_previewUserZoom - 1, -5);
      fitPreview();
    });
  }
}

// ── RENDER TO PREVIEW ─────────────────────────────────────────
function renderCV() {
  var container = document.getElementById('cvPreviewScaler');
  if (!container) return;
  var d = collectCVData();
  var html = '';
  switch (currentTemplate) {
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
  /* Apply color/font overrides, then advanced setting overrides */
  if (typeof applyCustomStyles   === 'function') applyCustomStyles();
  if (typeof applyAdvancedStyles === 'function') applyAdvancedStyles();
  fitPreview();
}

/* ── Mise à l'échelle du preview ─────────────────────────────
   Même logique PC et mobile : transform:scale sur le scaler.

   POURQUOI ça marche maintenant (alors que ça plantait avant) :
   • stage = display:block  (était display:flex)
     Le bug iOS Safari est SPÉCIFIQUE aux flex containers :
     overflow:hidden + flex + transform:scale enfant → mauvais
     clip. Avec display:block ce bug n'existe pas.
   • Pas de filter sur le scaler (était drop-shadow).

   MOBILE : on lit window.visualViewport.width (précis sur iOS)
     au lieu de stage.offsetWidth (peut être faux au 1er rendu
     si le .cv-paper 794px est encore en normal-flow).

   margin-bottom = -(PAPER_H - scaledH - padding)
     efface l'excès de hauteur layout laissé par le transform.
────────────────────────────────────────────────────────────── */
function fitPreview() {
  var scaler = document.getElementById('cvPreviewScaler');
  var stage  = document.getElementById('previewStage');
  if (!scaler || !stage) return;

  var PAPER_W  = 794;
  var PAPER_H  = 1122;
  var isMobile = window.innerWidth <= 768;
  var padding  = isMobile ? 8 : 20;

  /* ── Largeur disponible ──────────────────────────────────────
     Mobile  : stage.clientWidth - 16
       • clientWidth = largeur RÉELLE du stage après tous les
         paddings, safe-areas, recalculs Safari toolbar/clavier
       • -16 = breathing room (8px de chaque côté)
       • NE PAS utiliser visualViewport.width - 32 :
         visualViewport ignore le padding réel du bloc preview
         et surestime la place disponible → ratio trop grand.
     Desktop : stage.offsetWidth - padding*2
  ─────────────────────────────────────────────────────────────── */
  var stageW = stage.clientWidth || stage.offsetWidth || 0;
  var availW = isMobile
    ? (stageW - 16)
    : (stageW - padding * 2);

  /* Layout pas encore calculé (ex: step6Content venait d'être
     mis en display:block) → réessayer dans 150 ms */
  if (availW <= 50) {
    setTimeout(fitPreview, 150);
    return;
  }

  /* ── Ratio ──────────────────────────────────────────────────
     Mobile  maxR = 0.40
       794 × 0.40 = 317 px — bien proportionné dans un iPhone
       (≈ 87 % de la largeur utile ~360 px). 0.90 était énorme.
     Desktop maxR = 1.00 (pleine largeur du stage)
  ─────────────────────────────────────────────────────────────── */
  var maxR  = isMobile ? 0.40 : 1.00;
  var ratio = Math.min(availW / PAPER_W, maxR);
  ratio     = Math.max(ratio, 0.20);

  /* Zoom utilisateur (réactivé sur mobile avec pas réduit)
     Mobile  : 0.04/pas, plafond 0.52 (reste lisible même avec +)
     Desktop : 0.08/pas, plafond maxR (1.00) */
  var _zStep = isMobile ? 0.04 : 0.08;
  var _zCap  = isMobile ? 0.52 : maxR;
  ratio += _previewUserZoom * _zStep;
  ratio  = Math.min(ratio, _zCap);
  ratio  = Math.max(ratio, 0.20);

  var scaledW = Math.round(PAPER_W * ratio);
  var scaledH = Math.round(PAPER_H * ratio);

  /* Centrage horizontal — basé sur la vraie largeur du stage */
  var offsetL = Math.round((stageW - scaledW) / 2);
  if (offsetL < 0) offsetL = 0;

  var isRtl = document.documentElement.dir === 'rtl' || document.body.classList.contains('rtl');

  scaler.style.display         = 'inline-block';
  scaler.style.width           = PAPER_W + 'px';
  scaler.style.height          = PAPER_H + 'px';
  scaler.style.transform       = 'scale(' + ratio + ')';
  scaler.style.transformOrigin = isRtl ? 'top right' : 'top left';
  scaler.style.marginLeft      = isRtl ? '0'         : offsetL + 'px';
  scaler.style.marginRight     = isRtl ? offsetL + 'px' : '0';
  scaler.style.marginTop       = padding + 'px';
  scaler.style.marginBottom    = '-' + (PAPER_H - scaledH - padding) + 'px';

  /* Hauteur du stage */
  var stageContent = scaledH + padding * 2;
  var maxH = isMobile
    ? Math.round(window.innerHeight * 0.62)
    : Math.round(window.innerHeight * 0.72);
  stage.style.height    = Math.min(stageContent, maxH) + 'px';
  stage.style.overflowY = stageContent > maxH ? 'scroll' : 'hidden';

  /* Indicateur zoom */
  var pctEl = document.getElementById('previewZoomPct');
  if (pctEl) pctEl.textContent = Math.round(ratio * 100) + '%';
}

// ── DOWNLOAD MODAL ────────────────────────────────────────────
function openDownloadModal() {
  var modal = document.getElementById('modalDownload');
  if (!modal) { exportPDF(); return; }

  // Détecter si le CV dépasse une page A4 (1122px)
  var scaler = document.getElementById('cvPreviewScaler');
  var cvEl   = scaler ? scaler.querySelector('.cv-paper') : null;
  var warn   = document.getElementById('dlMultipageWarn');
  if (warn && cvEl) {
    warn.hidden = cvEl.scrollHeight <= 1150;
  }

  var watermarkNote = document.getElementById('dlWatermarkNote');
  if (watermarkNote) {
    var user = (typeof Auth !== 'undefined' && Auth.getUser) ? Auth.getUser() : null;
    var plan = user ? (user.plan || 'free') : null;
    var noteText = document.getElementById('i18n-dlWatermarkNote');
    if (noteText && typeof t === 'function') noteText.textContent = t('dlWatermarkNote');
    watermarkNote.hidden = plan !== 'free';
  }

  modal.hidden = false;
  modal.removeAttribute('hidden');
}

function closeDownloadModal() {
  var modal = document.getElementById('modalDownload');
  if (modal) modal.hidden = true;
}

// ── IMAGE EXPORT (JPG / PNG) via Puppeteer backend ───────────
function exportImage(format) {
  if (typeof saveCurrentProfile === 'function') saveCurrentProfile();
  renderCV();

  var scaler = document.getElementById('cvPreviewScaler');
  var cvEl   = scaler ? scaler.querySelector('.cv-paper') : null;
  if (!cvEl) { showToast(t('msgImgError'), 'err'); return; }

  var d    = collectCVData();
  var name = [(d.firstName || ''), (d.lastName || '')].filter(Boolean).join('_') || 'mon_cv';

  // UI feedback
  var btn = document.getElementById(format === 'jpg' ? 'dlBtnJpg' : 'dlBtnPng');
  if (btn) btn.classList.add('loading');
  showToast(t('msgImgStart'), '', 8000);
  closeDownloadModal();

  // iOS : ouvrir l'onglet ICI, pendant le geste utilisateur
  var isIOS  = /iPad|iPhone|iPod/.test(navigator.userAgent);
  var iosWin = null;
  if (isIOS) {
    iosWin = window.open('', '_blank');
    if (iosWin) {
      iosWin.document.write(
        '<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width"/>' +
        '<style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;' +
        'height:100vh;margin:0;background:#0c0f1a;color:#fff;flex-direction:column;gap:12px;}' +
        'p{font-size:1rem;opacity:.8;}</style></head>' +
        '<body><p>⏳ Génération de l\'image…</p><p style="font-size:.8rem;opacity:.5">Ne fermez pas cet onglet</p></body></html>'
      );
    }
  }

  // Police personnalisée
  var fontUrl = '';
  if (typeof CV_FONTS !== 'undefined' && typeof cvFontId !== 'undefined') {
    var selectedFont = CV_FONTS.find(function(f) { return f.id === cvFontId; });
    if (selectedFont && selectedFont.url) fontUrl = selectedFont.url;
  }

  // URL de main.css (versionnée)
  var cssUrl = '/main.css';
  try {
    Array.from(document.styleSheets).forEach(function(sheet) {
      if (sheet.href && sheet.href.indexOf('main.css') !== -1) { cssUrl = sheet.href; }
    });
  } catch(e) {}

  function finishBtn() { if (btn) btn.classList.remove('loading'); }
  function handleImgError(err) {
    console.error('Image error:', err);
    if (iosWin && !iosWin.closed) { try { iosWin.close(); } catch(e) {} }
    finishBtn();
    showToast(t('msgImgError'), 'err');
  }

  fetch(cssUrl)
    .then(function(r) { return r.ok ? r.text() : Promise.resolve(''); })
    .catch(function() { return ''; })
    .then(function(cssText) {
      // Ajouter les styles de personnalisation (couleur/police)
      try {
        var customStyle = document.getElementById('cv-custom-style');
        if (customStyle) cssText += '\n' + customStyle.textContent;
      } catch(e) {}
      // Ajouter les styles avancés (barres de langue, icônes, taille police…)
      try {
        var advStyle = document.getElementById('cv-adv-style');
        if (advStyle) cssText += '\n' + advStyle.textContent;
      } catch(e) {}

      var payload = {
        html:     getCleanCvExportHtml(cvEl),
        css:      cssText,
        fontUrl:  fontUrl,
        filename: name,
        format:   format   // 'jpg' ou 'png'
      };

      var imgHeaders = { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
      if (typeof Auth !== 'undefined' && Auth.getToken()) {
        imgHeaders['Authorization'] = 'Bearer ' + Auth.getToken();
      }
      return fetch(_API_BASE + '/generate-image', {
        method: 'POST',
        headers: imgHeaders,
        body: JSON.stringify(payload)
      });
    })
    .then(function(response) {
      if (!response.ok) {
        return response.json().then(function(err) {
          if (err.cooldown && err.remainSec) {
            throw new Error('COOLDOWN:' + err.remainSec);
          }
          throw new Error(err.error || t('msgImgError'));
        });
      }
      return response.json();
    })
    .then(function(data) {
      if (!data.ok || !data.token) throw new Error(t('msgImgError'));

      var downloadUrl = _API_BASE + '/download-image/' + data.token;

      if (isIOS) {
        if (iosWin && !iosWin.closed) { try { iosWin.close(); } catch(e) {} }
        window.location.href = downloadUrl;
        showToast('📥 Image prête — acceptez le téléchargement', '', 7000);
        finishBtn();
        setTimeout(function() { if (typeof showFeedbackPopup === 'function') showFeedbackPopup(format); }, 1500);
        return;
      }

      window.location.href = downloadUrl;
      showToast(t('msgImgDone'), 'ok');
      finishBtn();
      setTimeout(function() { if (typeof showFeedbackPopup === 'function') showFeedbackPopup(format); }, 1500);
    })
    .catch(function(err) {
      if (iosWin && !iosWin.closed) { try { iosWin.close(); } catch(e) {} }
      finishBtn();
      if (err.message && err.message.startsWith('COOLDOWN:')) {
        var remainSec = parseInt(err.message.split(':')[1], 10) || 0;
        var mins = Math.floor(remainSec / 60);
        var secs = remainSec % 60;
        var label = mins > 0
          ? mins + ' min' + (secs > 0 ? ' ' + secs + ' s' : '')
          : remainSec + ' s';
        showToast('⏳ Attendez encore ' + label + ' avant le prochain export.', 'err', 6000);
      } else {
        showToast(t('msgImgError'), 'err');
      }
    });
}

// ── PDF EXPORT via Puppeteer backend ─────────────────────────
var _API_BASE   = EXOCV_API;
var PDF_SERVER = _API_BASE + '/generate-pdf';

function getCleanCvExportHtml(cvEl) {
  if (!cvEl) return '';
  var clone = cvEl.cloneNode(true);
  try {
    clone.querySelectorAll('.exocv-export-watermark').forEach(function(node) {
      node.remove();
    });
  } catch(e) {}
  return clone.outerHTML;
}

function exportPDF() {
  if (typeof saveCurrentProfile === 'function') saveCurrentProfile();
  // Re-render pour avoir le CV à jour
  renderCV();

  var d    = collectCVData();
  var name = [(d.firstName || ''), (d.lastName || '')].filter(Boolean).join('_') || 'mon_cv';

  // Récupérer le HTML du CV paper depuis le scaler (div, même document)
  var scaler = document.getElementById('cvPreviewScaler');
  var cvEl   = scaler ? scaler.querySelector('.cv-paper') : null;
  if (!cvEl) {
    showToast(t('msgPdfError'), 'err');
    return;
  }

  // Désactiver les boutons
  var btnCta = document.getElementById('btnPdfCta');
  var btnTb  = document.getElementById('btnPdfToolbar');
  if (btnCta) btnCta.disabled = true;
  if (btnTb)  btnTb.disabled  = true;
  showToast(t('msgPdfStart'), '', 8000);

  // iOS : ouvrir l'onglet ICI, PENDANT le geste utilisateur (avant tout fetch async)
  // → évite le blocage popup/share une fois le geste expiré (~1s sur Safari)
  var isIOS   = /iPad|iPhone|iPod/.test(navigator.userAgent);
  var iosWin  = null;
  if (isIOS) {
    iosWin = window.open('', '_blank');
    if (iosWin) {
      iosWin.document.write(
        '<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width"/>' +
        '<style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;' +
        'height:100vh;margin:0;background:#0c0f1a;color:#fff;flex-direction:column;gap:12px;}' +
        'p{font-size:1rem;opacity:.8;}</style></head>' +
        '<body><p>⏳ Génération du PDF…</p><p style="font-size:.8rem;opacity:.5">Ne fermez pas cet onglet</p></body></html>'
      );
    }
  }

  // Récupérer la police personnalisée sélectionnée
  var fontUrl = '';
  if (typeof CV_FONTS !== 'undefined' && typeof cvFontId !== 'undefined') {
    var selectedFont = CV_FONTS.find(function(f) { return f.id === cvFontId; });
    if (selectedFont && selectedFont.url) fontUrl = selectedFont.url;
  }

  // Trouver l'URL réelle de main.css (pour les URLs versionnées type main.css?v=xxx)
  var cssUrl = '/main.css';
  try {
    Array.from(document.styleSheets).forEach(function(sheet) {
      if (sheet.href && sheet.href.indexOf('main.css') !== -1) {
        cssUrl = sheet.href;
      }
    });
  } catch(e) {}

  // Récupérer le CSS via fetch (fiable sur mobile — contourne les restrictions cssRules)
  fetch(cssUrl)
    .then(function(r) { return r.ok ? r.text() : Promise.resolve(''); })
    .catch(function() {
      // Fallback cssRules (desktop uniquement, peut échouer sur mobile)
      var fallback = '';
      try {
        Array.from(document.styleSheets).forEach(function(sheet) {
          try {
            if (sheet.href && sheet.href.indexOf('main.css') !== -1) {
              Array.from(sheet.cssRules).forEach(function(rule) { fallback += rule.cssText + '\n'; });
            }
          } catch(e) {}
        });
      } catch(e) {}
      return fallback;
    })
    .then(function(cssText) {
      // Ajouter les styles de personnalisation (couleur/police)
      try {
        var customStyle = document.getElementById('cv-custom-style');
        if (customStyle) cssText += '\n' + customStyle.textContent;
      } catch(e) {}
      // Ajouter les styles avancés (barres de langue, icônes, taille police…)
      try {
        var advStyle = document.getElementById('cv-adv-style');
        if (advStyle) cssText += '\n' + advStyle.textContent;
      } catch(e) {}

      // Forcer fond blanc en contexte PDF (écrase le dark theme de main.css)
      // Aucun reset supplémentaire nécessaire : server.js gère déjà le fond blanc et le viewport

      // Préparer le payload
      var payload = {
        html:     getCleanCvExportHtml(cvEl),
        css:      cssText,
        fontUrl:  fontUrl,
        filename: name
      };

      // Envoyer au serveur Puppeteer (avec JWT)
      var pdfHeaders = { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
      if (typeof Auth !== 'undefined' && Auth.getToken()) {
        pdfHeaders['Authorization'] = 'Bearer ' + Auth.getToken();
      }
      return fetch(PDF_SERVER, {
        method: 'POST',
        headers: pdfHeaders,
        body: JSON.stringify(payload)
      });
    })
    .then(function(response) {
      if (!response.ok) {
        return response.json().then(function(err) {
          // Cooldown PDF : encoder remainSec dans le message pour le catch
          if (err.cooldown && err.remainSec) {
            throw new Error('COOLDOWN:' + err.remainSec);
          }
          throw new Error(err.error || t('msgServerError'));
        });
      }
      return response.json();
    })
    .then(function(data) {
      if (!data.ok || !data.token) throw new Error(t('msgPdfError'));

      var downloadUrl = _API_BASE + '/download-pdf/' + data.token;

      if (isIOS) {
        // Fermer l'onglet pré-ouvert — on n'en a plus besoin
        if (iosWin && !iosWin.closed) { try { iosWin.close(); } catch(e) {} }

        // iOS Safari : naviguer la fenêtre principale vers la vraie URL serveur.
        // Content-Disposition: attachment intercepte la navigation → popup natif
        // "Voulez-vous télécharger ?" SANS quitter la page (iOS 13+).
        window.location.href = downloadUrl;
        showToast('📥 PDF prêt — acceptez le téléchargement', '', 7000);
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
        setTimeout(function() { if (typeof showFeedbackPopup === 'function') showFeedbackPopup('pdf'); }, 1500);
        return;
      }

      // Android / desktop : rediriger la page courante vers le token PDF.
      // Content-Disposition: attachment → le browser télécharge sans quitter la page.
      // window.open() serait bloqué par popup-blocker (appelé après un fetch async).
      window.location.href = downloadUrl;

      showToast(t('msgPdfDone'), 'ok');
      if (btnCta) btnCta.disabled = false;
      if (btnTb)  btnTb.disabled  = false;
      setTimeout(function() { if (typeof showFeedbackPopup === 'function') showFeedbackPopup('pdf'); }, 1500);
    })
    .catch(function(err) {
      console.error('PDF error:', err);
      // Fermer l'onglet iOS pré-ouvert si la génération a échoué
      if (iosWin && !iosWin.closed) {
        try { iosWin.close(); } catch(e) {}
      }
      if (err.message.includes('fetch') || err.message.includes('Failed') || err.message.includes('NetworkError')) {
        showToast(t('msgPdfServerDown'), 'err', 5000);
        exportPDFFallback(cvEl, name, scaler, btnCta, btnTb);
      } else if (err.message.startsWith('COOLDOWN:')) {
        var remainSec = parseInt(err.message.split(':')[1], 10) || 0;
        var mins = Math.floor(remainSec / 60);
        var secs = remainSec % 60;
        var timeStr = mins > 0
          ? mins + ' min' + (secs > 0 ? ' ' + secs + ' s' : '')
          : remainSec + ' s';
        var cooldownMsg = (t('msgPdfCooldown') || '⏱ Attendez encore {s}.').replace('{s}', timeStr);
        showToast(cooldownMsg, 'err', 6000);
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
      } else {
        showToast(t('msgPdfError') + ' : ' + err.message, 'err');
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
      }
    });
}

// ── FALLBACK : html2pdf si le serveur n'est pas disponible ───
function exportPDFFallback(cvEl, name, scaler, btnCta, btnTb) {
  if (typeof html2pdf === 'undefined') {
    showToast(t('msgPdfError'), 'err');
    if (btnCta) btnCta.disabled = false;
    if (btnTb)  btnTb.disabled  = false;
    return;
  }
  var savedTransform = scaler.style.transform;
  var savedMargin    = scaler.style.marginBottom;
  scaler.style.transform    = 'none';
  scaler.style.marginBottom = '0';

  // Auto-fit: zoom down to single A4 page if content overflows
  var savedZoom = cvEl.style.zoom || '';
  var paperH = cvEl.scrollHeight;
  var a4H = 1110; // ~297mm at 96dpi with safety margin
  if (paperH > a4H) {
    cvEl.style.zoom = String(a4H / paperH);
  }

  function restoreStyles() {
    scaler.style.transform    = savedTransform;
    scaler.style.marginBottom = savedMargin;
    cvEl.style.zoom = savedZoom;
  }

  var opt = {
    margin:      0,
    filename:    name + '_CV.pdf',
    image:       { type: 'jpeg', quality: 0.97 },
    html2canvas: { scale: 2, useCORS: true, logging: false, scrollX: 0, scrollY: 0 },
    jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  if (isIOS) {
    // iOS : générer le blob puis utiliser Web Share API si disponible
    html2pdf().set(opt).from(cvEl).toPdf().get('pdf')
      .then(function(pdf) {
        restoreStyles();
        var pdfBlob = pdf.output('blob');
        var pdfFile = new File([pdfBlob], name + '_CV.pdf', { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
          navigator.share({ files: [pdfFile], title: name + '_CV' })
            .catch(function() { pdf.save(name + '_CV.pdf'); });
        } else {
          // Fallback : ouvrir en onglet
          var uri = URL.createObjectURL(pdfBlob);
          var nw = window.open(uri, '_blank');
          if (!nw) pdf.save(name + '_CV.pdf');
          setTimeout(function() { URL.revokeObjectURL(uri); }, 8000);
        }
        showToast(t('msgPdfDone'), 'ok');
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
      })
      .catch(function() {
        restoreStyles();
        showToast(t('msgPdfError'), 'err');
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
      });
  } else {
    html2pdf().set(opt).from(cvEl).save()
      .then(function() {
        restoreStyles();
        showToast(t('msgPdfDone'), 'ok');
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
      })
      .catch(function() {
        restoreStyles();
        showToast(t('msgPdfError'), 'err');
        if (btnCta) btnCta.disabled = false;
        if (btnTb)  btnTb.disabled  = false;
      });
  }
}

/* ══════════════════════════════════════════════════════════════
   FEEDBACK POPUP — affiché après un téléchargement réussi
   • Étoiles 1-5 (optionnel)
   • Commentaire libre (optionnel)
   • Limité à 1 affichage toutes les 24h (localStorage)
══════════════════════════════════════════════════════════════ */
(function() {

  var FEEDBACK_KEY = 'exocv_feedback_at';
  var COOLDOWN_MS  = 24 * 60 * 60 * 1000; // 24h entre deux popups

  /* ── Peut-on afficher le popup ? ─────────────────────── */
  function canShowFeedback() {
    try {
      var last = parseInt(localStorage.getItem(FEEDBACK_KEY) || '0', 10);
      return Date.now() - last > COOLDOWN_MS;
    } catch(e) { return true; }
  }

  function markFeedbackShown() {
    try { localStorage.setItem(FEEDBACK_KEY, String(Date.now())); } catch(e) {}
  }

  /* ── Injection CSS ───────────────────────────────────── */
  function injectStyles() {
    if (document.getElementById('exocv-fb-style')) return;
    var s = document.createElement('style');
    s.id = 'exocv-fb-style';
    s.textContent = [
      '.exocv-fb-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);',
        'display:flex;align-items:flex-end;justify-content:center;',
        'z-index:99999;padding:0 0 24px;',
        'opacity:0;transition:opacity .25s ease;pointer-events:none;}',
      '.exocv-fb-overlay.fb-visible{opacity:1;pointer-events:all;}',
      '.exocv-fb-card{',
        'background:var(--ink-2,#0f1117);',
        'border:1px solid rgba(255,255,255,.1);',
        'border-radius:18px;padding:28px 28px 24px;',
        'width:100%;max-width:420px;',
        'transform:translateY(40px);transition:transform .3s cubic-bezier(.34,1.4,.64,1);',
        'position:relative;}',
      '[data-theme="light"] .exocv-fb-card{',
        'background:#fff;border-color:rgba(0,0,0,.1);}',
      '.exocv-fb-overlay.fb-visible .exocv-fb-card{transform:translateY(0);}',
      '.exocv-fb-close{',
        'position:absolute;top:14px;right:14px;',
        'background:none;border:none;cursor:pointer;',
        'color:var(--muted,#8892b0);padding:4px;border-radius:6px;',
        'display:flex;align-items:center;justify-content:center;',
        'transition:color .15s,background .15s;}',
      '.exocv-fb-close:hover{color:var(--text,#e8eaf0);background:rgba(255,255,255,.07);}',
      '[data-theme="light"] .exocv-fb-close:hover{background:rgba(0,0,0,.06);color:#111;}',
      '.exocv-fb-emoji{font-size:2rem;margin-bottom:10px;}',
      '.exocv-fb-title{',
        'font-size:1.05rem;font-weight:700;',
        'color:var(--text,#e8eaf0);margin-bottom:4px;}',
      '[data-theme="light"] .exocv-fb-title{color:#111;}',
      '.exocv-fb-sub{',
        'font-size:.8rem;color:var(--muted,#8892b0);margin-bottom:18px;}',
      /* Stars */
      '.exocv-fb-stars{display:flex;gap:6px;margin-bottom:16px;}',
      '.exocv-fb-star{',
        'font-size:1.7rem;cursor:pointer;',
        'color:rgba(255,255,255,.18);',
        'transition:color .12s,transform .12s;',
        'user-select:none;line-height:1;}',
      '[data-theme="light"] .exocv-fb-star{color:rgba(0,0,0,.15);}',
      '.exocv-fb-star.active,.exocv-fb-star.hover{color:#f59e0b;transform:scale(1.15);}',
      /* Textarea */
      '.exocv-fb-textarea{',
        'width:100%;min-height:80px;',
        'background:rgba(255,255,255,.05);',
        'border:1px solid rgba(255,255,255,.1);',
        'border-radius:10px;padding:10px 12px;',
        'color:var(--text,#e8eaf0);font-size:.88rem;',
        'resize:vertical;font-family:inherit;',
        'outline:none;transition:border .15s;margin-bottom:16px;}',
      '[data-theme="light"] .exocv-fb-textarea{',
        'background:#f4f5f8;border-color:rgba(0,0,0,.1);color:#111;}',
      '.exocv-fb-textarea:focus{border-color:rgba(0,113,227,.5);}',
      '.exocv-fb-textarea::placeholder{color:var(--muted,#8892b0);opacity:.7;}',
      /* Button */
      '.exocv-fb-btn{',
        'width:100%;padding:11px;border-radius:10px;border:none;',
        'background:#0071e3;color:#fff;font-size:.9rem;font-weight:600;',
        'cursor:pointer;transition:background .15s,opacity .15s;}',
      '.exocv-fb-btn:hover{background:#0071e3;}',
      '.exocv-fb-btn:disabled{opacity:.6;cursor:not-allowed;}',
      /* Thank-you state */
      '.exocv-fb-thanks{',
        'text-align:center;padding:12px 0 4px;',
        'color:var(--text,#e8eaf0);font-size:.95rem;}',
      '[data-theme="light"] .exocv-fb-thanks{color:#111;}',
      '.exocv-fb-thanks strong{color:#0071e3;}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ── Construit et insère le DOM ──────────────────────── */
  function buildPopup() {
    var overlay = document.createElement('div');
    overlay.className = 'exocv-fb-overlay';
    overlay.id = 'exocvFbOverlay';

    var card = document.createElement('div');
    card.className = 'exocv-fb-card';
    card.innerHTML = [
      '<button class="exocv-fb-close" id="exocvFbClose" aria-label="Fermer">',
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">',
          '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
        '</svg>',
      '</button>',
      '<div class="exocv-fb-emoji">🎉</div>',
      '<div class="exocv-fb-title" id="exocvFbTitle">CV téléchargé !</div>',
      '<div class="exocv-fb-sub" id="exocvFbSub">Dites-nous ce que vous en pensez — quelques secondes suffisent.</div>',
      '<div class="exocv-fb-stars" id="exocvFbStars">',
        '<span class="exocv-fb-star" data-v="1">★</span>',
        '<span class="exocv-fb-star" data-v="2">★</span>',
        '<span class="exocv-fb-star" data-v="3">★</span>',
        '<span class="exocv-fb-star" data-v="4">★</span>',
        '<span class="exocv-fb-star" data-v="5">★</span>',
      '</div>',
      '<textarea class="exocv-fb-textarea" id="exocvFbComment" rows="3" maxlength="1000"></textarea>',
      '<button class="exocv-fb-btn" id="exocvFbSend">Envoyer</button>'
    ].join('');

    overlay.appendChild(card);
    document.body.appendChild(overlay);
    return overlay;
  }

  /* ── Logique étoiles ─────────────────────────────────── */
  var selectedRating = 0;

  function bindStars(overlay) {
    var stars = overlay.querySelectorAll('.exocv-fb-star');
    stars.forEach(function(star) {
      var v = parseInt(star.dataset.v, 10);

      star.addEventListener('mouseenter', function() {
        stars.forEach(function(s) {
          s.classList.toggle('hover', parseInt(s.dataset.v, 10) <= v);
        });
      });
      star.addEventListener('mouseleave', function() {
        stars.forEach(function(s) { s.classList.remove('hover'); });
      });
      star.addEventListener('click', function() {
        selectedRating = v;
        stars.forEach(function(s) {
          s.classList.toggle('active', parseInt(s.dataset.v, 10) <= v);
        });
      });
    });
  }

  /* ── Traduction rapide (fallback sur FR) ─────────────── */
  function fbT(key, fb) {
    return (typeof t === 'function') ? (t(key) || fb) : fb;
  }

  function sanitizeFeedbackComment(value) {
    return String(value || '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[<>]/g, '')
      .replace(/\s{3,}/g, '  ')
      .trim()
      .slice(0, 1000);
  }

  /* ── Ouvre le popup ──────────────────────────────────── */
  function openFeedbackPopup(format) {
    if (!canShowFeedback()) return;
    markFeedbackShown();

    injectStyles();
    var overlay = document.getElementById('exocvFbOverlay');
    if (!overlay) overlay = buildPopup();

    // Reset état
    selectedRating = 0;
    var stars    = overlay.querySelectorAll('.exocv-fb-star');
    stars.forEach(function(s) { s.classList.remove('active','hover'); });
    var textarea = overlay.querySelector('#exocvFbComment');
    if (textarea) textarea.value = '';
    var sendBtn  = overlay.querySelector('#exocvFbSend');
    if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = fbT('feedback.btn.send', 'Envoyer'); }

    // i18n
    var titleEl = overlay.querySelector('#exocvFbTitle');
    var subEl   = overlay.querySelector('#exocvFbSub');
    var taEl    = overlay.querySelector('#exocvFbComment');
    if (titleEl) titleEl.textContent = fbT('feedback.title', 'CV téléchargé !');
    if (subEl)   subEl.textContent   = fbT('feedback.sub',   'Dites-nous ce que vous en pensez — quelques secondes suffisent.');
    if (taEl)    taEl.placeholder    = fbT('feedback.ph',    'Votre commentaire (optionnel)…');

    // Bind stars (une seule fois)
    if (!overlay.dataset.starsReady) {
      bindStars(overlay);
      overlay.dataset.starsReady = '1';
    }

    // Bouton fermer
    var closeBtn = overlay.querySelector('#exocvFbClose');
    if (closeBtn) {
      closeBtn.onclick = function() { closeFeedbackPopup(overlay); };
    }

    // Clic hors carte
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeFeedbackPopup(overlay);
    });

    // Bouton envoyer
    if (sendBtn) {
      sendBtn.onclick = function() { submitFeedback(overlay, format); };
    }

    // Afficher
    requestAnimationFrame(function() {
      overlay.classList.add('fb-visible');
    });
  }

  /* ── Ferme le popup ──────────────────────────────────── */
  function closeFeedbackPopup(overlay) {
    overlay.classList.remove('fb-visible');
    setTimeout(function() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 300);
  }

  /* ── Envoie le feedback ──────────────────────────────── */
  function submitFeedback(overlay, format) {
    var sendBtn  = overlay.querySelector('#exocvFbSend');
    var textarea = overlay.querySelector('#exocvFbComment');
    var comment  = sanitizeFeedbackComment(textarea ? textarea.value : '');
    if (textarea) textarea.value = comment;

    if (!selectedRating && !comment) {
      // Secousse légère pour indiquer qu'il faut au moins un champ
      var card = overlay.querySelector('.exocv-fb-card');
      if (card) {
        card.style.animation = 'none';
        card.offsetHeight; // reflow
        card.style.animation = 'fbShake .35s ease';
        if (!document.getElementById('exocv-fb-shake')) {
          var shakeStyle = document.createElement('style');
          shakeStyle.id  = 'exocv-fb-shake';
          shakeStyle.textContent = '@keyframes fbShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}';
          document.head.appendChild(shakeStyle);
        }
      }
      return;
    }

    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = fbT('feedback.btn.sending', 'Envoi…'); }

    var payload = { format: format || null };
    if (selectedRating) payload.rating  = Math.max(1, Math.min(5, Number(selectedRating) || 0));
    if (comment)        payload.comment = comment;

    var headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
    if (typeof Auth !== 'undefined' && Auth.getToken()) {
      headers['Authorization'] = 'Bearer ' + Auth.getToken();
    }

    fetch((typeof EXOCV_API !== 'undefined' ? EXOCV_API : '') + '/feedback', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload)
    })
    .then(function(r) { return r.json(); })
    .then(function() { showThanks(overlay); })
    .catch(function() { showThanks(overlay); }); // on remercie quand même
  }

  /* ── Affiche le remerciement puis ferme ──────────────── */
  function showThanks(overlay) {
    var card = overlay.querySelector('.exocv-fb-card');
    if (!card) { closeFeedbackPopup(overlay); return; }
    card.textContent = '';

    var wrap = document.createElement('div');
    wrap.className = 'exocv-fb-thanks';

    var icon = document.createElement('div');
    icon.style.fontSize = '2.2rem';
    icon.style.marginBottom = '10px';
    icon.textContent = 'Merci';

    var title = document.createElement('strong');
    title.textContent = fbT('feedback.thanks.title', 'Merci pour votre retour !');

    var sub = document.createElement('p');
    sub.style.marginTop = '6px';
    sub.style.fontSize = '.82rem';
    sub.style.color = 'var(--muted,#8892b0)';
    sub.textContent = fbT('feedback.thanks.sub', 'Votre avis nous aide a ameliorer ExoCV.');

    wrap.appendChild(icon);
    wrap.appendChild(title);
    wrap.appendChild(sub);
    card.appendChild(wrap);
    setTimeout(function() { closeFeedbackPopup(overlay); }, 2200);
  }

  /* ── Expose la fonction publique ─────────────────────── */
  window.showFeedbackPopup = openFeedbackPopup;

})();
