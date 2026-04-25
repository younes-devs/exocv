# ExoCV — Serveur v2.0

## Structure

```
exocv/
├── index.html
├── app.html
├── auth.html
├── auth.js             ← Client Auth (JWT frontend)
├── main.css
├── profiles.css
├── js/
│   ├── app.js
│   ├── cv-render.js
│   ├── customize.js
│   ├── form.js
│   ├── i18n.js
│   ├── profiles.js
│   └── storage.js
├── server.js           ← Point d'entrée Express
├── package.json
├── .env.example        ← ⚠ Copier en .env
├── middleware/
│   └── auth.js         ← signToken, verifyToken, requireVerified
├── models/
│   └── User.js         ← Schéma MongoDB
├── routes/
│   └── auth.routes.js  ← Toutes les routes /auth/*
└── services/
    └── email.js        ← SendGrid + nodemailer fallback
```

## Installation

### 1. Prérequis
- Node.js >= 18
- MongoDB Atlas (gratuit) → https://cloud.mongodb.com
- SendGrid (100 emails/jour gratuit) → https://sendgrid.com
  **ou** compte Gmail avec App Password

### 2. Installer les dépendances
```bash
npm install
```

### 3. Configurer l'environnement
```bash
cp .env.example .env
# Éditez .env avec vos vraies valeurs
```

Générer un JWT_SECRET sécurisé :
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Démarrer
```bash
npm run dev    # développement (nodemon, auto-reload)
npm start      # production
```

## Routes

| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Inscription + email de vérification |
| POST | `/auth/login` | — | Connexion → JWT |
| GET  | `/auth/verify/:token` | — | Vérification email → JWT |
| POST | `/auth/resend` | — | Renvoi email de vérification |
| POST | `/auth/forgot` | — | Email réinitialisation MDP |
| POST | `/auth/reset` | — | Réinitialiser le MDP |
| GET  | `/auth/me` | JWT | Profil utilisateur |
| POST | `/auth/refresh` | JWT | Renouveler le token |
| POST | `/generate-pdf` | JWT | Génération PDF Puppeteer |
| GET  | `/health` | — | État du serveur |

## Flow utilisateur

```
1. Inscription → email de vérification envoyé
2. Clic lien email → GET /auth/verify/:token
   → compte activé → JWT retourné → auth.html?mode=verify&token=...
   → frontend détecte le token → sauvegarde JWT → retour app.html#step6
3. Step 6 débloqué → preview CV + PDF
4. PDF → frontend envoie HTML + JWT → /generate-pdf → PDF retourné
```

## Rate Limiting

| Route | Limite |
|---|---|
| `/auth/register` | 5 / heure / IP |
| `/auth/login` | 15 / heure / IP |
| `/auth/resend` | 3 / heure / IP |
| `/auth/forgot` | 3 / heure / IP |
| `/generate-pdf` | 20 / heure / IP |
| Global | 300 / 15min / IP |

## Mode développement sans email

Si `SENDGRID_API_KEY` et `SMTP_HOST` sont absents du `.env`,
les emails sont simplement **affichés dans les logs du terminal** :

```
── [EMAIL — MODE DEV] ──────────────────────
À      : user@example.com
Sujet  : ExoCV — Vérifiez votre adresse email
Texte  : ...lien de vérification...
────────────────────────────────────────────
```

Copiez le lien affiché dans le navigateur pour tester sans SMTP.