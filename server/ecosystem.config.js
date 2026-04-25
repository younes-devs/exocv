/* ── ecosystem.config.js — PM2 configuration ──
   Place ce fichier dans CV/server/
   Commande : pm2 start ecosystem.config.js
─────────────────────────────────────────── */

module.exports = {
  apps: [{
    name:        'exocv-server',
    script:      'server.js',
    instances:   1,           // 1 instance (augmenter si trafic élevé)
    autorestart: true,        // redémarre si crash
    watch:       false,       // pas de watch en prod
    max_memory_restart: '512M',

    env_production: {
      NODE_ENV: 'production',
      PORT:     3000
    }
  }]
};