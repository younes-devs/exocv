# ExoCV — Guide de déploiement AWS

## Architecture cible

```
Internet
   │
   ▼
AWS EC2 (Ubuntu 24.04)
   ├── Nginx (port 80/443)  ← reverse proxy + SSL + fichiers statiques
   │      │
   │      └── Proxy → Node.js (port 3000, PM2)
   │                   ├── /auth/*
   │                   ├── /ai/*
   │                   ├── /stripe/*
   │                   └── /generate-pdf
   │
   ├── MongoDB Atlas (cloud séparé)
   ├── SendGrid (email)
   ├── OpenAI API
   └── Stripe
```

---

## Étape 1 — Créer une instance EC2

1. Va sur **console.aws.amazon.com** → EC2 → **Launch Instance**
2. Paramètres :
   - **Name** : `exocv-server`
   - **AMI** : Ubuntu Server 24.04 LTS (64-bit x86)
   - **Instance type** : `t3.small` (2 vCPU, 2 Go RAM) — minimum pour Puppeteer
   - **Key pair** : Crée une nouvelle clé → `exocv-key` → télécharge le `.pem`
3. **Security Group** — ouvre ces ports :
   - `22`  (SSH)   — Source : ton IP uniquement
   - `80`  (HTTP)  — Source : 0.0.0.0/0
   - `443` (HTTPS) — Source : 0.0.0.0/0
4. **Storage** : 20 Go GP3 (minimum, Puppeteer pèse ~300 Mo)
5. Clique **Launch Instance**

---

## Étape 2 — Se connecter à l'instance

```bash
# Sur ton ordinateur (PowerShell ou terminal)
chmod 400 exocv-key.pem           # Linux/Mac seulement
ssh -i exocv-key.pem ubuntu@VOTRE_IP_EC2
```

**Sur Windows PowerShell** :
```powershell
ssh -i C:\chemin\exocv-key.pem ubuntu@VOTRE_IP_EC2
```

---

## Étape 3 — Installer Node.js, Nginx, PM2

```bash
# Mise à jour système
sudo apt update && sudo apt upgrade -y

# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Nginx
sudo apt install -y nginx

# PM2 (gestionnaire de processus Node.js)
sudo npm install -g pm2

# Dépendances Puppeteer (Chrome headless)
sudo apt install -y \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 \
  libgbm1 libasound2t64 libpango-1.0-0 libcairo2 \
  fonts-liberation wget ca-certificates

# Vérifier les versions
node --version   # doit afficher v20.x.x
npm --version
nginx -v
pm2 --version
```

---

## Étape 4 — Transférer les fichiers du projet

**Option A — depuis ton PC avec SCP** (recommandé) :
```bash
# Transférer tout le dossier CV/ vers l'instance
scp -i exocv-key.pem -r C:\Users\TON_USER\OneDrive\Desktop\cv ubuntu@VOTRE_IP_EC2:~/cv
```

**Option B — Git** (si tu as un repo) :
```bash
# Sur l'instance EC2
git clone https://github.com/TON_USER/exocv.git ~/cv
```

---

## Étape 5 — Installer les dépendances Node.js

```bash
# Sur l'instance EC2
cd ~/cv/server
npm install

# Vérifier que Puppeteer est bien installé
node -e "const p = require('puppeteer'); console.log('Puppeteer OK')"
```

---

## Étape 6 — Configurer les variables d'environnement

```bash
# Sur l'instance EC2
cd ~/cv/server
cp .env.example .env
nano .env
```

Remplis le fichier avec tes vraies valeurs :
```env
PORT=3000
NODE_ENV=production

MONGODB_URI=mongodb+srv://exocv-user:TONPASSWORD@cluster0.zfycwqk.mongodb.net/exocv?retryWrites=true&w=majority

JWT_SECRET=colle_ici_ta_longue_cle_aleatoire
JWT_EXPIRES_IN=7d

SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@tondomaine.com
FROM_NAME=ExoCV

OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxx

STRIPE_SECRET_KEY=sk_live_xxxxxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxx
STRIPE_PRICE_MONTHLY=price_xxxxxxxxxxxxxxxx
STRIPE_PRICE_YEARLY=price_xxxxxxxxxxxxxxxx

FRONTEND_URL=https://tondomaine.com
```

> **Ctrl+O** pour sauvegarder, **Ctrl+X** pour quitter nano

---

## Étape 7 — Démarrer le serveur avec PM2

```bash
cd ~/cv/server

# Démarrer avec PM2
pm2 start ecosystem.config.js --env production

# Vérifier que ça tourne
pm2 status
pm2 logs exocv-server

# Activer le démarrage automatique au reboot
pm2 startup
# → Copie-colle la commande sudo qu'il te donne
pm2 save
```

Test rapide :
```bash
curl http://localhost:3000/health
# Doit répondre : {"status":"ok","mongodb":"connected",...}
```

---

## Étape 8 — Configurer Nginx

```bash
# Copier la config Nginx
sudo cp ~/cv/server/deploy/nginx.conf /etc/nginx/sites-available/exocv

# Remplacer VOTRE_DOMAINE par ton vrai domaine
sudo nano /etc/nginx/sites-available/exocv

# Activer le site
sudo ln -s /etc/nginx/sites-available/exocv /etc/nginx/sites-enabled/

# Supprimer le site par défaut
sudo rm /etc/nginx/sites-enabled/default

# Tester la config
sudo nginx -t

# Si OK, recharger Nginx
sudo systemctl reload nginx
```

---

## Étape 9 — Pointer ton domaine vers EC2

Chez ton registrar DNS (Namecheap, OVH, Cloudflare...) :

| Type | Nom | Valeur |
|---|---|---|
| A | @ | VOTRE_IP_EC2 |
| A | www | VOTRE_IP_EC2 |

Attends 5-15 minutes que le DNS se propage.

---

## Étape 10 — Installer le certificat SSL (HTTPS gratuit)

```bash
# Installer Certbot
sudo apt install -y certbot python3-certbot-nginx

# Générer le certificat (remplace par ton vrai domaine)
sudo certbot --nginx -d tondomaine.com -d www.tondomaine.com

# Suivre les instructions (email, accepter les conditions)
# Certbot modifie automatiquement nginx.conf pour activer HTTPS

# Vérifier le renouvellement automatique
sudo certbot renew --dry-run
```

---

## Étape 11 — Configurer le webhook Stripe

1. Va sur **dashboard.stripe.com** → Developers → Webhooks
2. Clique **Add endpoint**
3. URL : `https://tondomaine.com/stripe/webhook`
4. Événements à écouter :
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Clique **Add endpoint** → copie le **Signing secret** (`whsec_...`)
6. Colle-le dans `~/cv/server/.env` → `STRIPE_WEBHOOK_SECRET=whsec_...`
7. Redémarre PM2 : `pm2 restart exocv-server`

---

## Étape 12 — Mettre à jour FRONTEND_URL dans tous les fichiers JS

Les fichiers frontend contiennent `http://localhost:3000` en dur. Il faut les mettre à jour :

```bash
# Sur ton PC, dans les fichiers suivants :
# CV/auth.js         → var API_BASE = 'https://tondomaine.com';
# CV/js/cv-render.js → var PDF_SERVER = 'https://tondomaine.com/generate-pdf';
# CV/js/app.js       → var AI_BASE = 'https://tondomaine.com';
# CV/pricing.html    → var API_BASE = 'https://tondomaine.com';

# Ensuite re-transférer sur EC2 :
scp -i exocv-key.pem CV/auth.js ubuntu@VOTRE_IP_EC2:~/cv/
scp -i exocv-key.pem CV/js/cv-render.js ubuntu@VOTRE_IP_EC2:~/cv/js/
scp -i exocv-key.pem CV/js/app.js ubuntu@VOTRE_IP_EC2:~/cv/js/
scp -i exocv-key.pem CV/pricing.html ubuntu@VOTRE_IP_EC2:~/cv/
```

---

## Vérifications finales

```bash
# Statut PM2
pm2 status

# Logs en temps réel
pm2 logs exocv-server --lines 50

# Test HTTPS
curl https://tondomaine.com/health

# Test MongoDB
curl https://tondomaine.com/health | python3 -m json.tool
# mongodb doit afficher "connected"
```

---

## Commandes utiles au quotidien

```bash
# Voir les logs
pm2 logs exocv-server

# Redémarrer après un changement
pm2 restart exocv-server

# Arrêter
pm2 stop exocv-server

# Mettre à jour le code
cd ~/cv
git pull                        # si tu utilises Git
# OU scp les fichiers modifiés
pm2 restart exocv-server

# Renouveler le SSL manuellement (auto normalement)
sudo certbot renew

# Vérifier Nginx
sudo nginx -t
sudo systemctl status nginx
```

---

## Coûts estimés

| Service | Plan | Coût/mois |
|---|---|---|
| EC2 t3.small | On-Demand | ~18€ |
| MongoDB Atlas | M0 Free | 0€ |
| SendGrid | Free (100 emails/j) | 0€ |
| OpenAI | Pay-as-you-go | ~2-5€ |
| Stripe | 1.5% + 0.25€/transaction | Variable |
| Domaine | — | ~10€/an |
| **Total** | | **~20-25€/mois** |

> Pour réduire les coûts : utilise **t3.micro** si le trafic est faible (attention — Puppeteer peut manquer de RAM).