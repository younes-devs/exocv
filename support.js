/* ── support.js — Widget de support flottant ExoCV ──
   À inclure sur toutes les pages via <script src="support.js"></script>
   S'injecte automatiquement, aucun HTML requis dans les pages.
   Multilingue : FR / EN / AR (RTL)
─────────────────────────────────────────────────────── */
'use strict';

(function() {

  var API_BASE = (typeof EXOCV_API !== 'undefined')
    ? EXOCV_API
    : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:3000' : window.location.origin);

  /* ── Détection langue ──────────────────────────────── */
  function getLang() {
    // Priorité 1 : système i18n ExoCV si chargé
    if (window.ExoCVI18n && window.ExoCVI18n.lang) return window.ExoCVI18n.lang;
    // Priorité 2 : localStorage
    var stored = localStorage.getItem('exocv-lang');
    if (stored && ['fr','en','ar'].includes(stored)) return stored;
    // Priorité 3 : langue du navigateur
    var nav = (navigator.language || navigator.userLanguage || 'fr').toLowerCase();
    if (nav.startsWith('ar')) return 'ar';
    if (nav.startsWith('en')) return 'en';
    return 'fr';
  }

  /* ── Traductions ───────────────────────────────────── */
  var T = {
    fr: {
      headName:    'Support ExoCV',
      headStatus:  'Généralement disponible sous 24h',
      tabFaq:      'FAQ',
      tabContact:  'Nous écrire',
      lblEmail:    'Email',
      phEmail:     'vous@exemple.com',
      lblSubject:  'Sujet',
      phSubject:   '— Choisir un sujet —',
      lblMessage:  'Message',
      phMessage:   'Décrivez votre problème ou question...',
      send:        'Envoyer',
      successTitle:'Message envoyé !',
      successSub:  'Nous vous répondrons dans les 24h à votre adresse email.',
      errEmail:    'Entrez une adresse email valide.',
      errSubject:  'Choisissez un sujet.',
      errMsgShort: 'Le message doit faire au moins 10 caractères.',
      errMsgLong:  'Le message est trop long (2000 caractères max).',
      errNetwork:  'Erreur réseau. Vérifiez votre connexion.',
      subjects: [
        { v:'bug',     l:'🐛 Bug / Problème technique' },
        { v:'billing', l:'💳 Facturation / Abonnement' },
        { v:'ai',      l:'🤖 IA / Amélioration CV' },
        { v:'pdf',     l:'📄 Export PDF' },
        { v:'account', l:'👤 Mon compte' },
        { v:'other',   l:'💬 Autre' },
      ],
      faq: [
        {
          q: 'Comment télécharger mon CV en PDF ?',
          a: 'Complétez les étapes 1 à 5, puis à l\'étape 6 cliquez sur "Télécharger mon CV PDF". Le serveur génère un PDF A4 pixel-perfect via Puppeteer.'
        },
        {
          q: 'Qu\'est-ce que l\'optimisation ATS ?',
          a: 'Les ATS filtrent automatiquement les CV. Notre générateur utilise du HTML sémantique et les bons mots-clés pour maximiser votre score ATS.'
        },
        {
          q: 'Comment fonctionne l\'amélioration IA ?',
          a: 'Collez une offre d\'emploi à l\'étape 1, puis à l\'étape 6 cliquez "Améliorer avec l\'IA". L\'IA adapte votre résumé, vos descriptions et génère une lettre de motivation personnalisée.'
        },
        {
          q: 'Mes données sont-elles sécurisées ?',
          a: 'Vos CV sont stockés localement dans votre navigateur. Vos données de compte sont sécurisées avec bcrypt + JWT. Nous ne revendons jamais vos données.'
        },
        {
          q: 'Comment annuler mon abonnement ?',
          a: 'Depuis votre tableau de bord → "Gérer mon abonnement" → portail Lemon Squeezy → Annuler. L\'annulation prend effet à la fin de la période payée.'
        },
        {
          q: 'Le serveur PDF doit-il être démarré ?',
          a: 'Oui, le serveur doit être actif. Sans serveur, un fallback html2pdf local s\'active automatiquement (qualité légèrement inférieure).'
        }
      ]
    },

    en: {
      headName:    'ExoCV Support',
      headStatus:  'Usually available within 24h',
      tabFaq:      'FAQ',
      tabContact:  'Contact us',
      lblEmail:    'Email',
      phEmail:     'you@example.com',
      lblSubject:  'Subject',
      phSubject:   '— Choose a subject —',
      lblMessage:  'Message',
      phMessage:   'Describe your issue or question...',
      send:        'Send',
      successTitle:'Message sent!',
      successSub:  'We\'ll reply within 24 hours to your email address.',
      errEmail:    'Please enter a valid email address.',
      errSubject:  'Please choose a subject.',
      errMsgShort: 'Message must be at least 10 characters.',
      errMsgLong:  'Message is too long (2000 characters max).',
      errNetwork:  'Network error. Please check your connection.',
      subjects: [
        { v:'bug',     l:'🐛 Bug / Technical issue' },
        { v:'billing', l:'💳 Billing / Subscription' },
        { v:'ai',      l:'🤖 AI / CV improvement' },
        { v:'pdf',     l:'📄 PDF export' },
        { v:'account', l:'👤 My account' },
        { v:'other',   l:'💬 Other' },
      ],
      faq: [
        {
          q: 'How do I download my CV as a PDF?',
          a: 'Complete steps 1 to 5, then at step 6 click "Download my CV PDF". The server generates a pixel-perfect A4 PDF via Puppeteer.'
        },
        {
          q: 'What is ATS optimization?',
          a: 'ATS systems automatically filter CVs. Our generator uses semantic HTML and the right keywords to maximize your ATS score.'
        },
        {
          q: 'How does the AI improvement work?',
          a: 'Paste a job offer at step 1, then at step 6 click "Improve with AI". The AI tailors your summary, descriptions and generates a personalized cover letter.'
        },
        {
          q: 'Is my data secure?',
          a: 'Your CVs are stored locally in your browser. Your account data is secured with bcrypt + JWT. We never sell your data.'
        },
        {
          q: 'How do I cancel my subscription?',
          a: 'From your dashboard → "Manage subscription" → Lemon Squeezy portal → Cancel. Cancellation takes effect at the end of the paid period.'
        },
        {
          q: 'Does the PDF server need to be running?',
          a: 'Yes, the server must be active. Without the server, a local html2pdf fallback activates automatically (slightly lower quality).'
        }
      ]
    },

    ar: {
      headName:    'دعم ExoCV',
      headStatus:  'متاح عادةً خلال 24 ساعة',
      tabFaq:      'الأسئلة الشائعة',
      tabContact:  'راسلنا',
      lblEmail:    'البريد الإلكتروني',
      phEmail:     'أنت@مثال.com',
      lblSubject:  'الموضوع',
      phSubject:   '— اختر موضوعاً —',
      lblMessage:  'الرسالة',
      phMessage:   'صف مشكلتك أو سؤالك...',
      send:        'إرسال',
      successTitle:'تم إرسال الرسالة!',
      successSub:  'سنرد عليك خلال 24 ساعة على بريدك الإلكتروني.',
      errEmail:    'الرجاء إدخال بريد إلكتروني صحيح.',
      errSubject:  'الرجاء اختيار موضوع.',
      errMsgShort: 'يجب أن تكون الرسالة 10 أحرف على الأقل.',
      errMsgLong:  'الرسالة طويلة جداً (الحد الأقصى 2000 حرف).',
      errNetwork:  'خطأ في الشبكة. تحقق من اتصالك.',
      subjects: [
        { v:'bug',     l:'🐛 خطأ / مشكلة تقنية' },
        { v:'billing', l:'💳 الفوترة / الاشتراك' },
        { v:'ai',      l:'🤖 الذكاء الاصطناعي / تحسين السيرة الذاتية' },
        { v:'pdf',     l:'📄 تصدير PDF' },
        { v:'account', l:'👤 حسابي' },
        { v:'other',   l:'💬 أخرى' },
      ],
      faq: [
        {
          q: 'كيف أحمّل سيرتي الذاتية بصيغة PDF؟',
          a: 'أكمل الخطوات من 1 إلى 5، ثم في الخطوة 6 انقر على "تحميل سيرتي الذاتية PDF". يولّد الخادم ملف PDF دقيقاً بحجم A4 عبر Puppeteer.'
        },
        {
          q: 'ما هو تحسين ATS؟',
          a: 'تقوم أنظمة ATS بتصفية السير الذاتية تلقائياً. يستخدم مولّدنا HTML دلالياً والكلمات المفتاحية الصحيحة لتعظيم نتيجتك.'
        },
        {
          q: 'كيف يعمل تحسين الذكاء الاصطناعي؟',
          a: 'الصق عرض عمل في الخطوة 1، ثم في الخطوة 6 انقر "تحسين بالذكاء الاصطناعي". يكيّف الذكاء الاصطناعي ملخصك وأوصافك ويولّد خطاب تقديم مخصصاً.'
        },
        {
          q: 'هل بياناتي آمنة؟',
          a: 'تُخزَّن سيرتك الذاتية محلياً في متصفحك. بيانات حسابك مؤمّنة بـ bcrypt + JWT. لا نبيع بياناتك أبداً.'
        },
        {
          q: 'كيف أُلغي اشتراكي؟',
          a: 'من لوحة التحكم ← "إدارة الاشتراك" ← بوابة Lemon Squeezy ← إلغاء. يسري الإلغاء في نهاية الفترة المدفوعة.'
        },
        {
          q: 'هل يجب تشغيل خادم PDF؟',
          a: 'نعم، يجب أن يكون الخادم نشطاً. بدون الخادم، يعمل html2pdf المحلي تلقائياً (جودة أقل قليلاً).'
        }
      ]
    }
  };

  /* ── CSS injecté ───────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = `
    /* ── Support FAB ── */
    #exocv-support-fab {
      position: fixed !important; bottom: 52px; right: 28px; z-index: 9999;
      width: 62px; height: 62px; border-radius: 50%;
      background: linear-gradient(135deg, #0071e3, #0a84ff);
      border: none; cursor: pointer;
      box-shadow: 0 6px 24px rgba(10,132,255,.45);
      display: flex; align-items: center; justify-content: center;
      color: #fff; transition: transform .2s, box-shadow .2s;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif;
    }
    #exocv-support-fab:hover {
      transform: scale(1.08);
      box-shadow: 0 8px 32px rgba(10,132,255,.6);
    }
    #exocv-support-fab .fab-icon-help  { display: block; }
    #exocv-support-fab .fab-icon-close { display: none; }
    #exocv-support-fab.open .fab-icon-help  { display: none; }
    #exocv-support-fab.open .fab-icon-close { display: block; }

    /* ── Support Panel ── */
    #exocv-support-panel {
      position: fixed; bottom: 126px; right: 28px; z-index: 9998;
      width: 340px; background: #1c1c1e;
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 16px;
      box-shadow: 0 8px 40px rgba(0,0,0,.6);
      overflow: hidden;
      transform: scale(.92) translateY(12px);
      opacity: 0; pointer-events: none;
      transition: transform .25s cubic-bezier(.34,1.56,.64,1), opacity .2s;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif;
    }
    #exocv-support-panel.open {
      transform: scale(1) translateY(0);
      opacity: 1; pointer-events: all;
    }
    /* RTL support */
    #exocv-support-panel.sp-rtl { direction: rtl; text-align: right; }
    body.rtl #exocv-support-fab  { right: auto; left: 28px; }
    body.rtl #exocv-support-panel { right: auto; left: 28px; }

    .sp-head {
      background: linear-gradient(135deg, #2c2c2e, #3a3a3c);
      padding: 20px 20px 16px;
      border-bottom: 1px solid rgba(255,255,255,.07);
    }
    .sp-head-top { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
    .sp-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: linear-gradient(135deg, #0071e3, #0a84ff);
      display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0;
    }
    .sp-head-name { font-size: .88rem; font-weight: 700; color: #e8eaf0; }
    .sp-head-status {
      display: flex; align-items: center; gap: 5px;
      font-size: .72rem; color: #8892b0;
    }
    .sp-dot { width: 6px; height: 6px; border-radius: 50%; background: #5cb85c; animation: spPulse 2s infinite; }
    @keyframes spPulse { 0%,100%{opacity:1} 50%{opacity:.4} }

    /* Tabs */
    .sp-tabs { display: flex; border-bottom: 1px solid rgba(255,255,255,.07); }
    .sp-tab {
      flex: 1; padding: 12px; text-align: center;
      background: none; border: none; cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif; font-size: .75rem; font-weight: 600;
      color: #8892b0; transition: all .2s; position: relative;
    }
    .sp-tab:hover { color: #e8eaf0; }
    .sp-tab.active { color: #409cff; }
    .sp-tab.active::after {
      content: ''; position: absolute; bottom: -1px; left: 0; right: 0;
      height: 2px; background: #409cff;
    }

    /* Tab contents */
    .sp-body { padding: 16px; max-height: 340px; overflow-y: auto; }
    .sp-panel { display: none; }
    .sp-panel.active { display: block; }

    /* FAQ items */
    .sp-faq-item { margin-bottom: 8px; border-radius: 8px; overflow: hidden; }
    .sp-faq-q {
      width: 100%; background: #2c2c2e; border: none; text-align: left;
      padding: 11px 14px; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif; font-size: .8rem;
      font-weight: 600; color: #e8eaf0; cursor: pointer;
      display: flex; justify-content: space-between; align-items: center;
      transition: background .2s;
    }
    .sp-rtl .sp-faq-q { text-align: right; }
    .sp-faq-q:hover { background: #3a3a3c; }
    .sp-faq-icon { transition: transform .25s; color: #8892b0; flex-shrink: 0; }
    .sp-faq-item.open .sp-faq-icon { transform: rotate(45deg); }
    .sp-faq-a {
      font-size: .78rem; color: #8892b0; line-height: 1.6;
      max-height: 0; overflow: hidden; background: #1c1c1e;
      padding: 0 14px; transition: max-height .3s ease, padding .3s;
    }
    .sp-faq-item.open .sp-faq-a { max-height: 200px; padding: 10px 14px 12px; }

    /* Contact form */
    .sp-form-group { margin-bottom: 12px; }
    .sp-label { font-size: .72rem; font-weight: 600; color: #8892b0; letter-spacing: .06em; text-transform: uppercase; display: block; margin-bottom: 5px; }
    .sp-input, .sp-select, .sp-textarea {
      width: 100%; background: #2c2c2e; border: 1px solid rgba(255,255,255,.1);
      border-radius: 7px; padding: 9px 12px; color: #e8eaf0;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif; font-size: .82rem; outline: none;
      transition: border-color .2s;
    }
    .sp-rtl .sp-input, .sp-rtl .sp-select, .sp-rtl .sp-textarea { text-align: right; direction: rtl; }
    .sp-input:focus, .sp-select:focus, .sp-textarea:focus { border-color: #409cff; }
    .sp-select { cursor: pointer; }
    .sp-select option { background: #2c2c2e; }
    .sp-textarea { resize: none; min-height: 80px; line-height: 1.5; }
    .sp-send {
      width: 100%; padding: 11px;
      background: linear-gradient(135deg, #0071e3, #0a84ff);
      color: #fff; border: none; border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif; font-size: .85rem; font-weight: 700;
      cursor: pointer; transition: opacity .2s;
      display: flex; align-items: center; justify-content: center; gap: 7px;
    }
    .sp-send:hover { opacity: .9; }
    .sp-send:disabled { opacity: .5; cursor: not-allowed; }
    .sp-send .sp-spinner {
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.3); border-top-color: #fff;
      border-radius: 50%; animation: spSpin .7s linear infinite; display: none;
    }
    .sp-send.loading .sp-spinner { display: block; }

    .sp-success {
      text-align: center; padding: 20px 0;
      color: #80c880; font-size: .85rem; line-height: 1.6;
    }
    .sp-success svg { margin: 0 auto 12px; display: block; color: #5cb85c; }

    /* Alert */
    .sp-alert {
      padding: 9px 12px; border-radius: 7px; font-size: .78rem;
      background: rgba(224,92,92,.1); border: 1px solid rgba(224,92,92,.2);
      color: #f08080; margin-bottom: 10px; display: none;
    }

    @keyframes spSpin { to { transform: rotate(360deg); } }

    @media (max-width: 768px) {
      #exocv-support-fab {
        bottom: 80px;
        right: 16px;
        width: 46px;
        height: 46px;
      }
      body.rtl #exocv-support-fab { right: auto; left: 16px; }
      #exocv-support-panel {
        bottom: 136px;
        right: 16px;
        width: calc(100vw - 32px);
        max-height: 70vh;
      }
      body.rtl #exocv-support-panel { right: auto; left: 16px; }
    }
    @media (max-width: 400px) {
      #exocv-support-panel { width: calc(100vw - 32px); right: 16px; }
      body.rtl #exocv-support-panel { right: auto; left: 16px; }
    }
  `;
  document.head.appendChild(style);

  /* ── Construit le HTML du panel selon la langue ──── */
  function buildPanel(lang) {
    var t   = T[lang] || T.fr;
    var faq = t.faq;
    var isRtl = lang === 'ar';

    var faqItems = faq.map(function(item, i) {
      return '<div class="sp-faq-item" id="sp-faq-' + i + '">' +
        '<button class="sp-faq-q" onclick="exocvSupport.toggleFaq(' + i + ')">' +
          '<span>' + item.q + '</span>' +
          '<svg class="sp-faq-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
        '</button>' +
        '<div class="sp-faq-a">' + item.a + '</div>' +
      '</div>';
    }).join('');

    var subjectOptions = '<option value="">' + t.phSubject + '</option>' +
      t.subjects.map(function(s) {
        return '<option value="' + s.v + '">' + s.l + '</option>';
      }).join('');

    return '<div class="sp-head">' +
        '<div class="sp-head-top">' +
          '<div class="sp-avatar">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
          '</div>' +
          '<div>' +
            '<div class="sp-head-name">' + t.headName + '</div>' +
            '<div class="sp-head-status"><span class="sp-dot"></span> ' + t.headStatus + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="sp-tabs">' +
        '<button class="sp-tab active" onclick="exocvSupport.switchTab(\'faq\', this)">' + t.tabFaq + '</button>' +
        '<button class="sp-tab" onclick="exocvSupport.switchTab(\'contact\', this)">' + t.tabContact + '</button>' +
      '</div>' +

      '<div class="sp-body">' +

        '<div class="sp-panel active" id="sp-panel-faq">' + faqItems + '</div>' +

        '<div class="sp-panel" id="sp-panel-contact">' +
          '<div class="sp-alert" id="sp-alert"></div>' +
          '<div id="sp-contact-form">' +
            '<div class="sp-form-group">' +
              '<label class="sp-label">' + t.lblEmail + '</label>' +
              '<input class="sp-input" type="email" id="sp-email" placeholder="' + t.phEmail + '" autocomplete="email"/>' +
            '</div>' +
            '<div class="sp-form-group">' +
              '<label class="sp-label">' + t.lblSubject + '</label>' +
              '<select class="sp-select" id="sp-subject">' + subjectOptions + '</select>' +
            '</div>' +
            '<div class="sp-form-group">' +
              '<label class="sp-label">' + t.lblMessage + '</label>' +
              '<textarea class="sp-textarea" id="sp-message" placeholder="' + t.phMessage + '"></textarea>' +
            '</div>' +
            '<button class="sp-send" id="sp-send-btn" onclick="exocvSupport.sendMessage()">' +
              '<div class="sp-spinner"></div>' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>' +
              t.send +
            '</button>' +
          '</div>' +
          '<div id="sp-contact-success" style="display:none">' +
            '<div class="sp-success">' +
              '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="20 6 9 17 4 12"/></svg>' +
              t.successTitle + '<br>' +
              '<span style="color:#8892b0;font-size:.78rem">' + t.successSub + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

      '</div>';
  }

  /* ── Injection DOM ──────────────────────────────────── */
  var fab = document.createElement('button');
  fab.id = 'exocv-support-fab';
  fab.setAttribute('aria-label', 'Support ExoCV');
  fab.innerHTML =
    '<svg class="fab-icon-help" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
    '<svg class="fab-icon-close" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var panel = document.createElement('div');
  panel.id = 'exocv-support-panel';

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  /* ── Init avec la bonne langue ─────────────────────── */
  var currentLang = getLang();

  function applyLang(lang) {
    currentLang = lang;
    panel.innerHTML = buildPanel(lang);
    if (lang === 'ar') {
      panel.classList.add('sp-rtl');
    } else {
      panel.classList.remove('sp-rtl');
    }
    // Pré-remplir email si connecté
    if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
      var user = Auth.getUser();
      if (user && user.email) {
        var emailEl = document.getElementById('sp-email');
        if (emailEl) emailEl.value = user.email;
      }
    }
  }

  applyLang(currentLang);

  /* ── Écouter les changements de langue ExoCV ──────── */
  window.addEventListener('exocv-lang-change', function(e) {
    var newLang = e.detail && e.detail.lang ? e.detail.lang : getLang();
    applyLang(newLang);
  });

  /* ── Logique FAB ────────────────────────────────────── */
  var isOpen = false;

  fab.addEventListener('click', function() {
    isOpen = !isOpen;
    fab.classList.toggle('open', isOpen);
    panel.classList.toggle('open', isOpen);
  });

  // Fermer si clic en dehors
  document.addEventListener('click', function(e) {
    if (isOpen && !fab.contains(e.target) && !panel.contains(e.target)) {
      isOpen = false;
      fab.classList.remove('open');
      panel.classList.remove('open');
    }
  });

  // Pré-remplir email si connecté (au chargement)
  window.addEventListener('load', function() {
    applyLang(getLang()); // re-detect après chargement complet (ExoCVI18n peut être prêt)
  });

  /* ── API publique ───────────────────────────────────── */
  window.exocvSupport = {

    switchTab: function(tab, btn) {
      document.querySelectorAll('.sp-tab').forEach(function(t) { t.classList.remove('active'); });
      document.querySelectorAll('.sp-panel').forEach(function(p) { p.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('sp-panel-' + tab).classList.add('active');
    },

    toggleFaq: function(i) {
      var item = document.getElementById('sp-faq-' + i);
      if (item) item.classList.toggle('open');
    },

    sendMessage: async function() {
      var t       = T[currentLang] || T.fr;
      var email   = (document.getElementById('sp-email').value || '').trim();
      var subject = document.getElementById('sp-subject').value;
      var message = (document.getElementById('sp-message').value || '').trim();
      var alertEl = document.getElementById('sp-alert');
      var btn     = document.getElementById('sp-send-btn');

      alertEl.style.display = 'none';

      // Validation
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alertEl.textContent = t.errEmail;
        alertEl.style.display = 'block'; return;
      }
      if (!subject) {
        alertEl.textContent = t.errSubject;
        alertEl.style.display = 'block'; return;
      }
      if (!message || message.length < 10) {
        alertEl.textContent = t.errMsgShort;
        alertEl.style.display = 'block'; return;
      }
      if (message.length > 2000) {
        alertEl.textContent = t.errMsgLong;
        alertEl.style.display = 'block'; return;
      }

      btn.disabled = true; btn.classList.add('loading');

      try {
        var res  = await fetch(API_BASE + '/support/contact', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          body:    JSON.stringify({ email: email, subject: subject, message: message })
        });
        var data = await res.json();

        if (data.ok) {
          document.getElementById('sp-contact-form').style.display    = 'none';
          document.getElementById('sp-contact-success').style.display = 'block';
        } else {
          alertEl.textContent = data.error || t.errNetwork;
          alertEl.style.display = 'block';
          btn.disabled = false; btn.classList.remove('loading');
        }
      } catch(err) {
        alertEl.textContent = t.errNetwork;
        alertEl.style.display = 'block';
        btn.disabled = false; btn.classList.remove('loading');
      }
    }
  };

})();
