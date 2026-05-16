/* ── Cookie Consent Banner ─────────────────────────────────────
   Shown once. Stores choice in localStorage.
   Accepts: functional + analytics + ads
   Rejects: keeps only functional
────────────────────────────────────────────────────────────── */
(function() {
  if (localStorage.getItem('exocv-cookie-consent')) return;

  var css = `
    #cookie-banner {
      position: fixed;
      bottom: 0; left: 0; right: 0;
      z-index: 99999;
      transform: translateZ(0);
      -webkit-transform: translateZ(0);
      background: rgba(14,18,32,0.97);
      border-top: 1px solid rgba(255,255,255,.08);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      padding: 16px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: .82rem;
      color: rgba(255,255,255,.7);
      box-shadow: 0 -4px 32px rgba(0,0,0,.4);
    }
    #cookie-banner p {
      margin: 0;
      flex: 1;
      min-width: 220px;
      line-height: 1.5;
    }
    #cookie-banner a {
      color: #0a84ff;
      text-decoration: none;
    }
    #cookie-banner a:hover { text-decoration: underline; }
    #cookie-banner .cb-btns {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
    #cookie-banner .cb-accept {
      background: #0a84ff;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 18px;
      font-size: .82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background .15s;
    }
    #cookie-banner .cb-accept:hover { background: #0070d8; }
    #cookie-banner .cb-reject {
      background: rgba(255,255,255,.07);
      color: rgba(255,255,255,.6);
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 8px;
      padding: 8px 14px;
      font-size: .82rem;
      cursor: pointer;
      transition: background .15s;
    }
    #cookie-banner .cb-reject:hover { background: rgba(255,255,255,.12); }
    html[data-theme="light"] #cookie-banner {
      background: rgba(255,255,255,0.97);
      border-top: 1px solid rgba(15,23,42,.1);
      color: rgba(15,23,42,.7);
      box-shadow: 0 -4px 32px rgba(0,0,0,.1);
    }
    html[data-theme="light"] #cookie-banner .cb-reject {
      background: rgba(15,23,42,.05);
      color: rgba(15,23,42,.5);
      border-color: rgba(15,23,42,.12);
    }
    @media (max-width: 600px) {
      #cookie-banner { padding: 14px 16px; }
      #cookie-banner .cb-btns { width: 100%; }
      #cookie-banner .cb-accept,
      #cookie-banner .cb-reject { flex: 1; text-align: center; }
    }
  `;

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var lang = document.documentElement.lang || 'fr';
  var isAr = document.documentElement.dir === 'rtl';

  var texts = {
    fr: {
      msg: 'Nous utilisons des cookies pour améliorer votre expérience, analyser le trafic et afficher des publicités personnalisées via Google AdSense. En continuant, vous acceptez notre <a href="privacy-policy.html">politique de confidentialité</a>.',
      accept: 'Accepter',
      reject: 'Refuser'
    },
    en: {
      msg: 'We use cookies to improve your experience, analyze traffic and show personalized ads via Google AdSense. By continuing, you agree to our <a href="privacy-policy.html">privacy policy</a>.',
      accept: 'Accept',
      reject: 'Decline'
    },
    ar: {
      msg: 'نستخدم ملفات تعريف الارتباط لتحسين تجربتك وعرض إعلانات مخصصة عبر Google AdSense. بالمتابعة، أنت توافق على <a href="privacy-policy.html">سياسة الخصوصية</a>.',
      accept: 'قبول',
      reject: 'رفض'
    }
  };

  var t = texts[lang] || texts.fr;

  var banner = document.createElement('div');
  banner.id = 'cookie-banner';
  if (isAr) banner.setAttribute('dir', 'rtl');
  banner.innerHTML =
    '<p>' + t.msg + '</p>' +
    '<div class="cb-btns">' +
      '<button class="cb-reject" id="cb-reject-btn">' + t.reject + '</button>' +
      '<button class="cb-accept" id="cb-accept-btn">' + t.accept + '</button>' +
    '</div>';

  document.documentElement.appendChild(banner);

  function updateConsent(accepted) {
    if (typeof gtag === 'function') {
      if (accepted) {
        gtag('consent', 'update', {
          analytics_storage:  'granted',
          ad_storage:         'granted',
          ad_user_data:       'granted',
          ad_personalization: 'granted'
        });
      } else {
        gtag('consent', 'update', {
          analytics_storage:  'denied',
          ad_storage:         'denied',
          ad_user_data:       'denied',
          ad_personalization: 'denied'
        });
        // Note : AdSense continue d'afficher des publicités NON personnalisées
        // → tu conserves tes revenus même si l'utilisateur refuse
      }
    }
  }

  function dismiss(choice) {
    localStorage.setItem('exocv-cookie-consent', choice);
    updateConsent(choice === 'accepted');
    banner.style.transition = 'opacity .3s, transform .3s';
    banner.style.opacity = '0';
    banner.style.transform = 'translateY(20px)';
    setTimeout(function() { banner.remove(); }, 320);
  }

  document.getElementById('cb-accept-btn').addEventListener('click', function() { dismiss('accepted'); });
  document.getElementById('cb-reject-btn').addEventListener('click', function() { dismiss('rejected'); });
})();
