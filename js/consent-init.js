/**
 * ExoCV — Google Consent Mode v2
 * ─────────────────────────────────────────────────────────────
 * Ce script DOIT être chargé AVANT le tag Google Analytics.
 * - Défauts : tout refusé (RGPD EU compliance)
 * - Si l'utilisateur a déjà accepté (localStorage) : on restaure les grants
 * - Si refus : Google montre quand même des pubs NON personnalisées (revenus maintenus)
 * ─────────────────────────────────────────────────────────────
 */
(function () {
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  // Défauts = tout refusé (première visite ou visiteur EU sans consentement)
  gtag('consent', 'default', {
    analytics_storage:   'denied',
    ad_storage:          'denied',
    ad_user_data:        'denied',
    ad_personalization:  'denied',
    wait_for_update:     800        // attendre 800ms que cookie-banner.js tourne
  });

  // Si l'utilisateur a déjà fait son choix lors d'une visite précédente, on le restaure immédiatement
  var prevConsent = localStorage.getItem('exocv-cookie-consent');
  if (prevConsent === 'accepted') {
    gtag('consent', 'update', {
      analytics_storage:  'granted',
      ad_storage:         'granted',
      ad_user_data:       'granted',
      ad_personalization: 'granted'
    });
  }
  // Si refus : on laisse les défauts "denied"
  // → GA4 tourne en mode ping anonymisé
  // → AdSense affiche des publicités NON personnalisées (revenus maintenus, juste CPM légèrement plus bas)
})();
