/* ── support.js — Widget de support flottant ExoCV ──
   À inclure sur toutes les pages via <script src="support.js"></script>
   S'injecte automatiquement, aucun HTML requis dans les pages.
─────────────────────────────────────────────────────── */
'use strict';

(function() {

  var API_BASE = (typeof EXOCV_API !== 'undefined')
    ? EXOCV_API
    : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:3000' : window.location.origin);

  /* ── CSS injecté ───────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = `
    /* ── Support FAB ── */
    #exocv-support-fab {
      position: fixed !important; bottom: 52px; right: 28px; z-index: 9999;
      width: 62px; height: 62px; border-radius: 50%;
      background: linear-gradient(135deg, #6c3fc5, #9b6dff);
      border: none; cursor: pointer;
      box-shadow: 0 6px 24px rgba(108,63,197,.55);
      display: flex; align-items: center; justify-content: center;
      color: #fff; transition: transform .2s, box-shadow .2s;
      font-family: 'Epilogue', sans-serif;
    }
    #exocv-support-fab:hover {
      transform: scale(1.08);
      box-shadow: 0 8px 32px rgba(108,63,197,.7);
    }
    #exocv-support-fab .fab-icon-help  { display: block; }
    #exocv-support-fab .fab-icon-close { display: none; }
    #exocv-support-fab.open .fab-icon-help  { display: none; }
    #exocv-support-fab.open .fab-icon-close { display: block; }

    /* ── Support Panel ── */
    #exocv-support-panel {
      position: fixed; bottom: 126px; right: 28px; z-index: 9998;
      width: 340px; background: #141826;
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 16px;
      box-shadow: 0 8px 40px rgba(0,0,0,.6);
      overflow: hidden;
      transform: scale(.92) translateY(12px);
      opacity: 0; pointer-events: none;
      transition: transform .25s cubic-bezier(.34,1.56,.64,1), opacity .2s;
      font-family: 'Epilogue', sans-serif;
    }
    #exocv-support-panel.open {
      transform: scale(1) translateY(0);
      opacity: 1; pointer-events: all;
    }

    .sp-head {
      background: linear-gradient(135deg, #1c2237, #252d47);
      padding: 20px 20px 16px;
      border-bottom: 1px solid rgba(255,255,255,.07);
    }
    .sp-head-top { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
    .sp-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: linear-gradient(135deg, #6c3fc5, #9b6dff);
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
      font-family: 'Epilogue', sans-serif; font-size: .75rem; font-weight: 600;
      color: #8892b0; transition: all .2s; position: relative;
    }
    .sp-tab:hover { color: #e8eaf0; }
    .sp-tab.active { color: #9b6dff; }
    .sp-tab.active::after {
      content: ''; position: absolute; bottom: -1px; left: 0; right: 0;
      height: 2px; background: #9b6dff;
    }

    /* Tab contents */
    .sp-body { padding: 16px; max-height: 340px; overflow-y: auto; }
    .sp-panel { display: none; }
    .sp-panel.active { display: block; }

    /* FAQ items */
    .sp-faq-item { margin-bottom: 8px; border-radius: 8px; overflow: hidden; }
    .sp-faq-q {
      width: 100%; background: #1c2237; border: none; text-align: left;
      padding: 11px 14px; font-family: 'Epilogue', sans-serif; font-size: .8rem;
      font-weight: 600; color: #e8eaf0; cursor: pointer;
      display: flex; justify-content: space-between; align-items: center;
      transition: background .2s;
    }
    .sp-faq-q:hover { background: #252d47; }
    .sp-faq-icon { transition: transform .25s; color: #8892b0; flex-shrink: 0; }
    .sp-faq-item.open .sp-faq-icon { transform: rotate(45deg); }
    .sp-faq-a {
      font-size: .78rem; color: #8892b0; line-height: 1.6;
      max-height: 0; overflow: hidden; background: #141826;
      padding: 0 14px; transition: max-height .3s ease, padding .3s;
    }
    .sp-faq-item.open .sp-faq-a { max-height: 200px; padding: 10px 14px 12px; }

    /* Contact form */
    .sp-form-group { margin-bottom: 12px; }
    .sp-label { font-size: .72rem; font-weight: 600; color: #8892b0; letter-spacing: .06em; text-transform: uppercase; display: block; margin-bottom: 5px; }
    .sp-input, .sp-select, .sp-textarea {
      width: 100%; background: #1c2237; border: 1px solid rgba(255,255,255,.1);
      border-radius: 7px; padding: 9px 12px; color: #e8eaf0;
      font-family: 'Epilogue', sans-serif; font-size: .82rem; outline: none;
      transition: border-color .2s;
    }
    .sp-input:focus, .sp-select:focus, .sp-textarea:focus { border-color: #9b6dff; }
    .sp-select { cursor: pointer; }
    .sp-select option { background: #1c2237; }
    .sp-textarea { resize: none; min-height: 80px; line-height: 1.5; }
    .sp-send {
      width: 100%; padding: 11px;
      background: linear-gradient(135deg, #6c3fc5, #9b6dff);
      color: #fff; border: none; border-radius: 8px;
      font-family: 'Epilogue', sans-serif; font-size: .85rem; font-weight: 700;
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
      /* Sur mobile, remonter le FAB au-dessus de la bottom nav (64px) + marge */
      #exocv-support-fab {
        bottom: 80px;   /* 64px bottom nav + 16px marge */
        right: 16px;
        width: 46px;
        height: 46px;
      }
      #exocv-support-panel {
        bottom: 136px;  /* au-dessus du FAB remonté */
        right: 16px;
        width: calc(100vw - 32px);
        max-height: 70vh;
      }
    }
    @media (max-width: 400px) {
      #exocv-support-panel { width: calc(100vw - 32px); right: 16px; }
    }
  `;
  document.head.appendChild(style);

  /* ── FAQ data ───────────────────────────────────────── */
  var FAQ = [
    {
      q: 'Comment télécharger mon CV en PDF ?',
      a: 'Complétez les étapes 1 à 5, puis à l\'étape 6 cliquez sur "Télécharger mon CV PDF". Le serveur génère un PDF A4 pixel-perfect via Puppeteer.'
    },
    {
      q: 'Qu\'est-ce que l\'optimisation ATS ?',
      a: 'Les ATS (Applicant Tracking Systems) filtrent automatiquement les CV. Notre générateur utilise du HTML sémantique, des balises correctes et les bons mots-clés pour maximiser votre score.'
    },
    {
      q: 'Comment fonctionne l\'amélioration IA ?',
      a: 'Collez une offre d\'emploi à l\'étape 1, puis à l\'étape 6 cliquez "Améliorer avec l\'IA". GPT-4o-mini adapte votre résumé, vos descriptions et génère une lettre de motivation personnalisée.'
    },
    {
      q: 'Mes données sont-elles sécurisées ?',
      a: 'Vos CV sont stockés localement dans votre navigateur. Vos données de compte sont sécurisées avec bcrypt + JWT. Nous ne revendons jamais vos données.'
    },
    {
      q: 'Comment annuler mon abonnement Premium ?',
      a: 'Depuis votre tableau de bord → "Gérer mon abonnement" → portail Lemon Squeezy → Annuler. L\'annulation prend effet à la fin de la période payée.'
    },
    {
      q: 'Le serveur PDF doit-il être démarré ?',
      a: 'Oui, lancez `npm start` dans le dossier server/ avant d\'exporter. Sans serveur, un fallback html2pdf local s\'active automatiquement (qualité légèrement inférieure).'
    }
  ];

  /* ── HTML du panel ──────────────────────────────────── */
  var panelHTML = `
    <div class="sp-head">
      <div class="sp-head-top">
        <div class="sp-avatar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
        </div>
        <div>
          <div class="sp-head-name">Support ExoCV</div>
          <div class="sp-head-status"><span class="sp-dot"></span> Généralement disponible sous 24h</div>
        </div>
      </div>
    </div>

    <div class="sp-tabs">
      <button class="sp-tab active" onclick="exocvSupport.switchTab('faq', this)">FAQ</button>
      <button class="sp-tab" onclick="exocvSupport.switchTab('contact', this)">Nous écrire</button>
    </div>

    <div class="sp-body">

      <!-- FAQ -->
      <div class="sp-panel active" id="sp-panel-faq">
        ${FAQ.map(function(item, i) {
          return `<div class="sp-faq-item" id="sp-faq-${i}">
            <button class="sp-faq-q" onclick="exocvSupport.toggleFaq(${i})">
              <span>${item.q}</span>
              <svg class="sp-faq-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
            <div class="sp-faq-a">${item.a}</div>
          </div>`;
        }).join('')}
      </div>

      <!-- Contact -->
      <div class="sp-panel" id="sp-panel-contact">
        <div class="sp-alert" id="sp-alert"></div>
        <div id="sp-contact-form">
          <div class="sp-form-group">
            <label class="sp-label">Email</label>
            <input class="sp-input" type="email" id="sp-email" placeholder="vous@exemple.com" autocomplete="email"/>
          </div>
          <div class="sp-form-group">
            <label class="sp-label">Sujet</label>
            <select class="sp-select" id="sp-subject">
              <option value="">— Choisir un sujet —</option>
              <option value="bug">🐛 Bug / Problème technique</option>
              <option value="billing">💳 Facturation / Abonnement</option>
              <option value="ai">🤖 IA / Amélioration CV</option>
              <option value="pdf">📄 Export PDF</option>
              <option value="account">👤 Mon compte</option>
              <option value="other">💬 Autre</option>
            </select>
          </div>
          <div class="sp-form-group">
            <label class="sp-label">Message</label>
            <textarea class="sp-textarea" id="sp-message" placeholder="Décrivez votre problème ou question..."></textarea>
          </div>
          <button class="sp-send" id="sp-send-btn" onclick="exocvSupport.sendMessage()">
            <div class="sp-spinner"></div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            Envoyer
          </button>
        </div>
        <div id="sp-contact-success" style="display:none">
          <div class="sp-success">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="20 6 9 17 4 12"/></svg>
            Message envoyé !<br>
            <span style="color:#8892b0;font-size:.78rem">Nous vous répondrons dans les 24h à votre adresse email.</span>
          </div>
        </div>
      </div>

    </div>
  `;

  /* ── Injection DOM ──────────────────────────────────── */
  var fab = document.createElement('button');
  fab.id = 'exocv-support-fab';
  fab.setAttribute('aria-label', 'Support ExoCV');
  fab.innerHTML = `
    <svg class="fab-icon-help" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
    <svg class="fab-icon-close" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
  `;

  var panel = document.createElement('div');
  panel.id = 'exocv-support-panel';
  panel.innerHTML = panelHTML;

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  /* ── Logique ────────────────────────────────────────── */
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

  // Pré-remplir email si connecté
  window.addEventListener('load', function() {
    if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
      var user = Auth.getUser();
      if (user && user.email) {
        var emailEl = document.getElementById('sp-email');
        if (emailEl) emailEl.value = user.email;
      }
    }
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
      item.classList.toggle('open');
    },

    sendMessage: async function() {
      var email   = (document.getElementById('sp-email').value || '').trim();
      var subject = document.getElementById('sp-subject').value;
      var message = (document.getElementById('sp-message').value || '').trim();
      var alert   = document.getElementById('sp-alert');
      var btn     = document.getElementById('sp-send-btn');

      alert.style.display = 'none';

      // Validation
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert.textContent = 'Entrez une adresse email valide.';
        alert.style.display = 'block'; return;
      }
      if (!subject) {
        alert.textContent = 'Choisissez un sujet.';
        alert.style.display = 'block'; return;
      }
      if (!message || message.length < 10) {
        alert.textContent = 'Le message doit faire au moins 10 caractères.';
        alert.style.display = 'block'; return;
      }
      if (message.length > 2000) {
        alert.textContent = 'Le message est trop long (2000 caractères max).';
        alert.style.display = 'block'; return;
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
          alert.textContent = data.error || 'Erreur lors de l\'envoi.';
          alert.style.display = 'block';
          btn.disabled = false; btn.classList.remove('loading');
        }
      } catch(err) {
        alert.textContent = 'Erreur réseau. Vérifiez votre connexion.';
        alert.style.display = 'block';
        btn.disabled = false; btn.classList.remove('loading');
      }
    }
  };

})();