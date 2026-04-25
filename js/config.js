/**
 * ExoCV — Configuration API centrale
 * ─────────────────────────────────────────────────────────
 * En développement  : pointe vers localhost:3000
 * En production     : pointe vers le backend Railway
 *
 * ⚠ Après déploiement Railway, remplace la valeur ci-dessous
 *   par l'URL réelle, ex : 'https://exocv-api.up.railway.app'
 * ─────────────────────────────────────────────────────────
 */
var EXOCV_API = (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
)
  ? 'http://localhost:3000'
  : 'https://YOUR_RAILWAY_URL.up.railway.app'; // ← à remplacer après déploiement Railway
