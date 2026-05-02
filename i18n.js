/**
 * ExoCV — i18n System
 * Supported languages: fr, en, ar
 * Storage: localStorage('exocv-lang')
 * Usage:
 *   ExoCVI18n.set('en')  — change language
 *   ExoCVI18n.get()      — current lang
 *   t('key')             — get translated string
 */
(function () {
  'use strict';

  /* ─── TRANSLATION DICTIONARIES ─────────────────────── */
  var DICT = {

    /* ═══════════════════════════════════════════
       FRENCH (default / original)
    ═══════════════════════════════════════════ */
    fr: {
      /* NAV */
      'nav.interview':   'Entretien IA',
      'nav.pricing':     'Tarifs',
      'nav.login':       'Connexion',
      'nav.create':      'Créer mon CV',
      'nav.dashboard':   'Mon espace',
      'nav.generator':   'Mon générateur',
      'nav.mycvs':       'Mes CV',
      'nav.upgrade':     'Passer à Pro',
      'nav.logout':      'Déconnexion',
      'nav.account':     'Mon compte',
      'nav.help':        'Aide',
      'nav.about':       'À propos',

      /* HERO — index */
      'hero.badge':      'Optimisé ATS · IA intégrée · 100% gratuit pour commencer',
      'hero.title':      'Votre CV professionnel,<br/><em>prêt en 5 minutes</em>',
      'hero.sub':        'ExoCV génère des CV optimisés ATS avec l\'IA. Score instantané, lettre de motivation personnalisée, suivi de candidatures, préparation entretien. Premier CV entièrement gratuit.',
      'hero.cta.primary':   'Créer mon CV gratuitement',
      'hero.cta.interview': 'Préparer mon entretien',
      'hero.models.link':   'Voir les modèles',
      'hero.live.text':     'utilisateurs actifs en ce moment',
      'hero.stat1.lbl':  'Templates ATS',
      'hero.stat2.lbl':  'Outils IA',
      'hero.stat3.lbl':  'Langues CV',
      'hero.stat4.lbl':  'Pour commencer',

      /* AI SECTION */
      'ai.kicker':       'Intelligence artificielle',
      'ai.title':        'L\'IA adapte votre CV<br/><em>à chaque offre</em>',
      'ai.sub':          'Collez l\'annonce d\'emploi à l\'étape 1. GPT-4o optimise votre CV, génère une lettre de motivation personnalisée et vous donne un <strong style="color:var(--purple-lt)">score /100</strong> avec analyse détaillée.',
      'ai.item1':        'Résumé professionnel optimisé avec les mots-clés de l\'offre',
      'ai.item2':        'Descriptions d\'expériences reformulées avec verbes d\'action',
      'ai.item3':        'Lettre de motivation personnalisée générée automatiquement',
      'ai.item4':        'Premier CV amélioré par IA offert gratuitement',
      'ai.demo.title':   '⚡ ExoCV IA — Amélioration en cours...',
      'ai.label.before': 'Avant',
      'ai.label.after':  'Après — optimisé pour l\'offre',
      'ai.demo.before':  'Développeur web avec 4 ans d\'expérience. Travaillé sur plusieurs projets.',
      'ai.demo.after':   'Développeur Full Stack React/Node.js avec 4 ans d\'expérience, spécialisé en architecture microservices et APIs REST. Livré 12 projets en méthodologie Agile, réduisant le time-to-market de 35%.',
      'ai.tag.1':        'React/Node.js ajouté',
      'ai.tag.2':        'Métrique +35%',
      'ai.tag.3':        'Agile intégré',
      'ai.tag.4':        'Mots-clés ATS',

      /* INDEX — INTERVIEW MOCK */
      'im.qa.num1':      'QUESTION 01',
      'im.qa.num2':      'QUESTION 02',
      'im.qa.num3':      'QUESTION 03',
      'im.qa.q1':        'Expliquez la différence entre useState et useReducer. Quand choisir l\'un plutôt que l\'autre ?',
      'im.qa.a1':        'Utilisez useState pour un état simple et local. Préférez useReducer quand la logique est complexe, avec plusieurs sous-valeurs ou des transitions d\'état liées. C\'est aussi plus testable.',
      'im.qa.type1':     'Technique',
      'im.qa.q2':        'Décrivez une situation où vous avez dû optimiser les performances d\'une application web.',
      'im.qa.q3':        'Comment gérez-vous les conflits techniques au sein d\'une équipe ?',
      'im.qa.more':      '+ 7 autres questions…',

      /* INDEX — PRICING SECTION */
      'idx.pricing.tag':    'Tarifs simples',
      'idx.pricing.title':  'Commencez <em>gratuitement</em>,<br/>upgradez quand vous voulez',
      'idx.free.name':      'Gratuit',
      'idx.free.sub':       'Pour débuter',
      'idx.free.period':    'pour toujours',
      'idx.free.f1':        '10 templates ATS',
      'idx.free.f2':        'Export PDF (1/4 min)',
      'idx.free.f3':        '1 IA/24h · lettre · score',
      'idx.free.cta':       'Créer mon CV',
      'idx.credit.name':    'Crédit IA',
      'idx.credit.sub':     'Sans abonnement',
      'idx.credit.period':  'par crédit IA',
      'idx.credit.f1':      '1 amélioration IA complète',
      'idx.credit.f2':      '1 lettre de motivation',
      'idx.credit.f3':      'Crédits cumulables',
      'idx.credit.cta':     'Acheter un crédit',
      'idx.pro.name':       'Pro',
      'idx.pro.sub':        'Pour les candidats actifs',
      'idx.pro.period':     '/ mois, sans engagement',
      'idx.pro.badge':      'Le plus populaire',
      'idx.pro.save':       '✦ Économisez 29% avec l\'annuel',
      'idx.pro.f1':         'IA : 15/jour · cooldown 3 min',
      'idx.pro.f2':         'CV + lettres de motivation',
      'idx.pro.f3':         'PDF 4 min · 10 templates',
      'idx.pro.cta':        'Passer Pro',
      'idx.max.name':       'Max',
      'idx.max.sub':        'Tout inclus',
      'idx.max.period':     '/ mois, sans engagement',
      'idx.max.f1':         'Tout du plan Pro inclus',
      'idx.max.f2':         'Entretien IA · 15/jour · 3 min',
      'idx.max.f3':         'Suivi de candidatures',
      'idx.max.cta':        'Passer Max',
      'idx.trust.stripe':   'Paiement sécurisé Lemon Squeezy',
      'idx.trust.nocommit': 'Sans engagement — annulez quand vous voulez',
      'idx.trust.immediate':'Accès immédiat après paiement',

      /* INDEX — CTA SECTION */
      'idx.cta.title':  'Prêt à créer un CV<br/>qui <em>fait la différence</em> ?',
      'idx.cta.sub':    'Gratuit pour commencer. Premier CV avec IA offert. Aucune carte bancaire requise.',
      'idx.cta.btn':    'Créer mon CV maintenant — C\'est gratuit',

      /* HOW IT WORKS */
      'how.kicker':      'Comment ça marche',
      'how.title':       'Votre CV prêt<br/><em>en 3 étapes</em>',
      'how.step1.title': 'Remplissez vos infos',
      'how.step1.desc':  '6 étapes guidées : infos, expériences, formation, compétences, projets. Choisissez la langue du CV parmi 5 (FR, EN, ES, DE, AR). Conseils ATS intégrés.',
      'how.step2.title': 'Choisissez votre template',
      'how.step2.desc':  '10 templates ATS validés avec aperçu en temps réel. Personnalisez les couleurs et polices. Changez de modèle sans perdre vos données.',
      'how.step3.title': 'Téléchargez et postulez',
      'how.step3.desc':  'Export PDF A4 haute qualité. Partagez par lien, WhatsApp ou LinkedIn. Votre CV synchronisé sur tous vos appareils depuis votre compte.',

      /* TEMPLATES */
      'tpl.kicker':      'Templates',
      'tpl.title':       '10 templates ATS<br/><em>conçus par des designers</em>',
      'tpl.sub':         'Chaque template est validé ATS, typographié par des designers, et optimisé pour passer les filtres des recruteurs automatiques.',
      'tpl.cta':         'Voir tous les templates',

      /* INTERVIEW SECTION */
      'interview.kicker':      'Outils de recherche d\'emploi',
      'interview.title':       'Préparez, postulez,<br/><em style="color:#a78bfa">suivez vos candidatures</em>',
      'interview.sub':         'L\'IA génère 10 questions d\'entretien personnalisées avec les meilleures réponses. Suivez toutes vos candidatures depuis un tableau de bord centralisé.',
      'interview.step1.title': 'Ajoutez l\'offre d\'emploi',
      'interview.step1.desc':  'Titre du poste, entreprise et description de l\'offre. L\'IA analyse le contexte.',
      'interview.step2.title': 'L\'IA génère 10 questions ciblées',
      'interview.step2.desc':  'Techniques, comportementales, expérience — adaptées exactement à ce poste.',
      'interview.step3.title': 'Entraînez-vous avec le mode pratique',
      'interview.step3.desc':  'Répondez à voix haute, puis révélez la réponse idéale pour comparer.',
      'interview.cta':         'Commencer la préparation',

      /* PRICING — index section */
      'pricing.kicker':    'Tarifs',
      'pricing.tag':       'Plans & Tarifs',
      'pricing.title':     'Commencez gratuitement,<br/><em>évoluez selon vos besoins</em>',
      'pricing.sub':       'Premier CV gratuit inclus. Passez à Pro ou Max à tout moment.',
      'pricing.monthly':   'Mensuel',
      'pricing.yearly':    'Annuel',
      'pricing.back':      'Retour au générateur',
      'pricing.trust1':    'Résiliation à tout moment',
      'pricing.trust2':    'Paiement sécurisé',
      'pricing.trust3':    'Premier CV gratuit',
      'pricing.plan.free': 'Gratuit',
      'pricing.plan.pro':  'Pro',
      'pricing.plan.max':  'Max',
      'pricing.plan.team': 'Équipe',
      'pricing.cta.free':  'Commencer gratuitement',
      'pricing.cta.pro':   'Choisir Pro',
      'pricing.cta.max':   'Choisir Max',
      'pricing.cta.team':  'Nous contacter',
      'pricing.popular':   '⭐ Le plus populaire',
      'pricing.save':      'Économisez 20%',
      'pricing.period':    'par mois',

      /* TESTIMONIALS */
      'testi.kicker':  'Témoignages',
      'testi.title':   'Ils ont décroché leur poste<br/><em>avec ExoCV</em>',

      /* CTA FINAL */
      'cta.title':     'Prêt à décrocher<br/><em>votre prochain poste ?</em>',
      'cta.sub':       'Rejoignez des milliers de candidats qui ont déjà créé leur CV avec ExoCV.',
      'cta.btn':       'Créer mon CV gratuitement',
      'cta.trust1':    'Premier CV gratuit',
      'cta.trust2':    'Export PDF inclus',
      'cta.trust3':    'Sans carte bancaire',

      /* FOOTER */
      'footer.tagline':      'Créez des CV qui passent les filtres ATS et impressionnent les recruteurs.',
      'footer.col.product':  'Produit',
      'footer.col.plans':    'Abonnement',
      'footer.col.pricing':  'Abonnement',
      'footer.col.help':     'Aide',
      'footer.link.create':  'Créer un CV',
      'footer.link.score':   'Score CV IA',
      'footer.link.cover':   'Lettre de motivation',
      'footer.link.interview': 'Préparer mon entretien',
      'footer.link.tracking': 'Suivi des candidatures',
      'footer.link.tracker': 'Suivi des candidatures',
      'footer.link.dashboard': 'Mon tableau de bord',
      'footer.link.free':    'Gratuit',
      'footer.link.credit':  'Crédit IA — $2',
      'footer.link.pro':     'Pro — $7/mois',
      'footer.link.max':     'Max — $12/mois',
      'footer.link.compare': 'Comparer les plans',
      'footer.link.about':   'À propos',
      'footer.link.support': 'Support',
      'footer.link.tos':     'CGU',
      'footer.link.privacy': 'Confidentialité',
      'footer.copy':         '© 2026 ExoCV. Tous droits réservés.',

      /* AUTH */
      'auth.tab.login':       'Connexion',
      'auth.tab.register':    'Inscription',
      'auth.login.title':     'Bon retour 👋',
      'auth.login.sub':       'Connectez-vous pour accéder à vos CV.',
      'auth.register.title':  'Créer un compte',
      'auth.register.sub':    'Gratuit pour commencer — aucune carte bancaire.',
      'auth.label.name':      'Prénom',
      'auth.label.email':     'Adresse e-mail',
      'auth.label.password':  'Mot de passe',
      'auth.label.confirm':   'Confirmer le mot de passe',
      'auth.forgot':          'Mot de passe oublié ?',
      'auth.btn.login':       'Se connecter',
      'auth.btn.register':    'Créer mon compte',
      'auth.google.login':    'Continuer avec Google',
      'auth.google.register': 'S\'inscrire avec Google',
      'auth.tos.text':        'J\'accepte les',
      'auth.tos.link':        'CGU',
      'auth.switch.login':    'Déjà un compte ?',
      'auth.switch.signin':   'Se connecter',
      'auth.switch.register': 'Pas encore de compte ?',
      'auth.switch.signup':   'S\'inscrire',
      'auth.verify.title':    'Vérifiez votre e-mail',
      'auth.verify.sub':      'Un lien de confirmation a été envoyé à votre adresse.',
      'auth.resend':          'Renvoyer l\'e-mail',
      'auth.back':            '← Retour à l\'accueil',
      'auth.left.tag':        'Gratuit pour commencer',
      'auth.left.title':      'Votre CV professionnel,<br/><em>en quelques minutes</em>',
      'auth.left.sub':        'Créez un CV optimisé ATS, générez une lettre de motivation personnalisée et décrochez le poste que vous méritez.',
      'auth.perk1':           '10 templates ATS validés',
      'auth.perk2':           'Score IA + lettre de motivation',
      'auth.perk3':           'Export PDF haute qualité',
      'auth.perk4':           'Premier CV 100% gratuit',

      /* SUPPORT */
      'support.title':         'Comment pouvons-nous<br/><em>vous aider ?</em>',
      'support.badge':         'Support · Temps de réponse < 24h',
      'support.sub':           'Trouvez rapidement une réponse ou contactez notre équipe.',
      'support.search.ph':     'Rechercher dans l\'aide...',
      'support.status':        'Tous les systèmes fonctionnels',
      'support.cat1.name':     'Créer un CV',
      'support.cat2.name':     'Templates & design',
      'support.cat3.name':     'Export & partage',
      'support.cat4.name':     'Compte & abonnement',
      'support.cat5.name':     'IA & score ATS',
      'support.cat6.name':     'Entretien & candidatures',
      'support.faq.title':     'Questions fréquentes',
      'support.contact.title': 'Nous contacter',
      'support.form.title':    'Envoyer un message',
      'support.form.sub':      'Notre équipe répond en moins de 24h.',
      'support.form.name':     'Prénom',
      'support.form.email':    'Email',
      'support.form.subject':  'Sujet',
      'support.form.msg':      'Votre message',
      'support.form.submit':   'Envoyer le message',
      'support.form.note':     'Réponse sous 24h',

      /* ABOUT */
      'about.eyebrow':         'À propos d\'ExoCV',
      'about.hero.title':      'Remettre le talent<br>au <em>centre de la candidature</em>',
      'about.hero.sub':        'ExoCV est née d\'une conviction simple : chaque candidat mérite les mêmes outils que les professionnels des grandes entreprises.',
      'about.hero.cta':        'Créer mon CV gratuitement',
      'about.stat1.lbl':       'CV générés',
      'about.stat2.lbl':       'Templates pro',
      'about.stat3.lbl':       'Langues supportées',
      'about.stat4.lbl':       'Taux de passage ATS',
      'about.mission.label':   'Notre mission',
      'about.mission.title':   'Le marché de l\'emploi a changé.<br>Nos outils <em>aussi</em>.',
      'about.values.label':    'Nos valeurs',
      'about.values.title':    'Ce qui nous guide<br>au <em>quotidien</em>',
      'about.tech.label':      'Notre technologie',
      'about.tech.title':      'Construit avec les<br>meilleures <em>fondations</em>',
      'about.history.label':   'Notre parcours',
      'about.history.title':   'De l\'idée au<br>produit <em>complet</em>',
      'about.cta.title':       'Prêt à transformer<br>votre candidature ?',
      'about.cta.sub':         'Rejoignez des milliers de candidats qui ont déjà créé un CV qui passe les filtres ATS.',
      'about.cta.btn1':        'Créer mon CV — c\'est gratuit',
      'about.cta.btn2':        'Voir les plans',

      /* ABOUT — mission body */
      'about.mission.p1':      'Les recruteurs reçoivent en moyenne 250 candidatures par poste. Les systèmes ATS en rejettent 75% avant qu\'un humain ne les lise. Pas parce que les candidats manquent de compétences — mais parce qu\'ils manquent d\'outils.',
      'about.mission.p2':      'ExoCV est construite pour combler cet écart. Grâce à l\'intelligence artificielle, nous transformons vos expériences en un CV structuré, optimisé ATS, et adapté au poste que vous visez. En quelques minutes, pas en plusieurs heures.',
      'about.mission.p3':      'Notre mission : rendre accessible à tous ce que seuls les candidats les mieux accompagnés pouvaient faire jusqu\'ici.',

      /* ABOUT — values */
      'about.val1.title':      'L\'IA au service de l\'humain',
      'about.val1.desc':       'Nous n\'utilisons pas l\'IA pour remplacer votre voix — mais pour l\'amplifier. Chaque suggestion, chaque reformulation reste la vôtre, améliorée.',
      'about.val2.title':      'Confidentialité absolue',
      'about.val2.desc':       'Vos données vous appartiennent. Nous ne les revendons pas, ne les partageons pas, et ne les utilisons pas pour entraîner des modèles sans votre consentement explicite.',
      'about.val3.title':      'Accessibilité d\'abord',
      'about.val3.desc':       'Un CV professionnel ne devrait pas coûter une fortune. Notre plan gratuit est pensé pour que chacun puisse commencer — sans carte bancaire, sans délai.',
      'about.val4.title':      'Excellence technique',
      'about.val4.desc':       'Des templates conçus par des designers, optimisés pour les parseurs ATS, testés sur des milliers de candidatures réelles. Chaque pixel a sa raison d\'être.',
      'about.val5.title':      'Centré sur le candidat',
      'about.val5.desc':       'Chaque décision de produit est prise en pensant à une seule personne : vous, en train de préparer votre candidature un dimanche soir avant un entretien lundi matin.',
      'about.val6.title':      'Amélioration continue',
      'about.val6.desc':       'ExoCV évolue chaque semaine. Nouveaux templates, nouvelles langues, nouvelles fonctionnalités IA — guidés par les retours de notre communauté.',

      /* ABOUT — tech */
      'about.tech.body':       'ExoCV s\'appuie sur une stack technologique moderne, conçue pour la performance, la sécurité et la scalabilité.',
      'about.tech1.tag':       'IA',
      'about.tech1.sub':       'Optimisation du contenu, rédaction de lettres de motivation, préparation aux entretiens, scoring ATS.',
      'about.tech2.tag':       'Backend',
      'about.tech2.sub':       'Architecture REST sécurisée, authentification JWT, rate limiting, protection contre les injections.',
      'about.tech3.tag':       'Rendu',
      'about.tech3.sub':       'Export PDF haute fidélité via Chromium headless — les templates s\'impriment exactement comme ils s\'affichent.',
      'about.tech4.tag':       'Paiement',
      'about.tech4.sub':       'Transactions sécurisées, gestion d\'abonnements, facturation automatique dans 200+ pays.',

      /* ABOUT — timeline */
      'about.tl1.year':        '2024 — Genèse',
      'about.tl1.event':       'Une frustration, une idée',
      'about.tl1.desc':        'Tout commence par un constat : les outils de CV existants sont soit trop génériques, soit trop chers, soit ignorants des réalités des systèmes ATS. ExoCV naît de la volonté de faire mieux.',
      'about.tl2.year':        '2025 — Lancement',
      'about.tl2.event':       'Premier CV généré par l\'IA',
      'about.tl2.desc':        'Lancement de la plateforme avec 5 templates, l\'intégration GPT-4o mini, et l\'export PDF. Les premiers utilisateurs créent leurs CV en moins de 10 minutes.',
      'about.tl3.year':        '2025 — Croissance',
      'about.tl3.event':       '10 templates, 5 langues, plans premium',
      'about.tl3.desc':        'Ajout du score ATS, de la lettre de motivation IA, du suivi de candidatures, de la préparation aux entretiens, et d\'un système d\'abonnements complet avec Lemon Squeezy.',
      'about.tl4.year':        '2026 — Aujourd\'hui',
      'about.tl4.event':       '50 000 CV générés et en croissance',
      'about.tl4.desc':        'ExoCV continue d\'évoluer avec sa communauté. Nouvelles fonctionnalités IA, optimisations templates, support multilingue étendu — le meilleur reste à venir.',

      /* INTERVIEW PAGE */
      'interview.nav.mycv':     'Mon CV',
      'interviewpage.title':    'Préparez votre entretien<br/>avec l\'<em>IA</em>',
      'interviewpage.sub':      'Donnez le titre du poste et l\'entreprise — l\'IA génère 10 questions personnalisées avec les meilleures réponses.',
      'interviewpage.badge':    '10 questions générées · Réponses détaillées · Gratuit',
      'interviewpage.form.job': 'Poste visé',
      'interviewpage.form.co':  'Entreprise',
      'interviewpage.form.jd':  'Description du poste (optionnel)',
      'interviewpage.generate': 'Générer les questions',
      'interviewpage.sessions': 'Mes sessions',
      'interviewpage.copy':     'Copier tout',
      'interviewpage.delete':   'Supprimer',
      'interviewpage.q.prefix': 'QUESTION',

      /* 404 */
      '404.title': 'Page introuvable',
      '404.sub':   'La page que vous cherchez n\'existe pas ou a été déplacée. Pas de panique — votre CV vous attend.',
      '404.home':  'Retour à l\'accueil',
      '404.cv':    'Créer mon CV',

      /* RESET PASSWORD */
      'reset.title':   'Réinitialiser le mot de passe',
      'reset.sub':     'Entrez votre nouvelle adresse e-mail pour recevoir le lien.',
      'reset.label':   'Adresse e-mail',
      'reset.btn':     'Envoyer le lien',
      'reset.back':    'Retour à la connexion',

      /* LEGAL */
      'legal.title':   'Conditions Générales d\'Utilisation',
      'legal.privacy': 'Politique de Confidentialité',

      /* PRICING PAGE — plans, FAQ, trust */
      'plan.popular':        '⭐ Le plus populaire',
      'plan.free.name':      'Gratuit',
      'plan.free.sub':       'Pour débuter',
      'plan.free.period':    'pour toujours',
      'plan.free.desc':      'Créez votre CV, exportez en PDF, 1 IA/24h offerte (amélioration, lettre, score).',
      'plan.free.f1':        '10 templates ATS + sync cloud',
      'plan.free.f2.html':   'Export PDF <em>(1 toutes les 4 min)</em>',
      'plan.free.f3.html':   '<strong>1 amélioration · lettre · score / 24h</strong>',
      'plan.free.f4':        'IA illimitée',
      'plan.free.f5':        'Entretien · Suivi candidatures',
      'plan.free.cta':       'Créer mon CV',
      'plan.credit.name':    'Crédit IA',
      'plan.credit.sub':     'Paiement à l\'acte',
      'plan.credit.period':  'par crédit IA',
      'plan.credit.note':    'Sans abonnement',
      'plan.credit.desc':    '1 crédit = 1 amélioration IA ou 1 lettre de motivation. Cumulable.',
      'plan.credit.f1':      '1 amélioration IA complète',
      'plan.credit.f2':      '1 lettre de motivation',
      'plan.credit.f3':      'Crédits cumulables à volonté',
      'plan.credit.f4':      'IA en continu',
      'plan.credit.f5':      'Entretien · Suivi candidatures',
      'plan.credit.cta':     'Acheter 1 crédit — $2',
      'plan.pro.sub':        'Pour les candidats actifs',
      'plan.period.nocommit':'/ mois, sans engagement',
      'plan.period.mo':      '/ mois',
      'plan.note.pro.yr':    'Facturé 59$/an (-29%)',
      'plan.note.max.yr':    'Facturé 102$/an (-29%)',
      'plan.pro.desc':       'IA disponible en continu pour améliorer tous vos CVs et lettres.',
      'plan.pro.f1.html':    'IA : <strong>15/jour · cooldown 3 min</strong>',
      'plan.pro.f2':         'Amélioration CV + lettre de motivation',
      'plan.pro.f3':         'Score CV IA avant/après',
      'plan.pro.f4':         'PDF 4 min · 10 templates',
      'plan.pro.f5':         'Entretien IA · Suivi candidatures',
      'plan.pro.cta':        'Passer Pro',
      'plan.pro.manage':     'Gérer mon abonnement',
      'plan.pro.upgrade':    'Passer à Max',
      'plan.max.sub':        'Tout inclus',
      'plan.max.desc':       'Toutes les fonctionnalités : IA, entretien, suivi de candidatures et statistiques.',
      'plan.max.f1':         'Tout du plan Pro inclus',
      'plan.max.f2.html':    '<strong>Préparation entretien IA</strong>',
      'plan.max.f3.html':    '<strong>Suivi de candidatures</strong>',
      'plan.max.f4':         'Statistiques &amp; tableau de bord',
      'plan.max.f5':         'IA toutes les 5 min',
      'plan.max.cta':        'Passer Max',
      'plan.max.manage':     'Gérer mon abonnement',
      'faq.title':           'Questions fréquentes',
      'faq.q1':              'Est-ce vraiment gratuit pour commencer ?',
      'faq.a1':              'Oui, sans carte bancaire. Vous créez un CV complet, choisissez un template et le téléchargez en PDF. 1 amélioration IA, 1 lettre de motivation et 1 score sont offerts chaque 24h.',
      'faq.q2':              'Puis-je annuler mon abonnement ?',
      'faq.a2':              'Oui, à tout moment depuis votre dashboard → "Gérer mon abonnement". L\'annulation prend effet à la fin de la période payée. Aucune pénalité, aucune question posée.',
      'faq.q3':              'Mes données de paiement sont-elles sécurisées ?',
      'faq.a3':              '100%. Les paiements sont traités par Lemon Squeezy — prestataire de paiement certifié PCI-DSS. ExoCV ne voit jamais vos coordonnées bancaires.',
      'faq.q4':              'Quelle est la différence entre les plans ?',
      'faq.a4':              'Gratuit : 1 amélioration IA offerte, export PDF (1/10 min). Crédit IA $2 : achat ponctuel d\'1 génération IA supplémentaire. Pro $7/mois : 15 générations IA/jour, PDF illimité. Max $12/mois : tout du Pro + entretien IA, suivi des candidatures et statistiques.',
      'trust.ssl':           'Paiement sécurisé SSL',
      'trust.gdpr':          'Données protégées RGPD',
      'trust.cancel':        'Annulez à tout moment',
      'trust.support':       'Support disponible 24h',

      /* INTERVIEW PAGE */
      'itv.unverified.title':    'Vérifiez votre email',
      'itv.unverified.sub':      'Confirmez votre adresse email pour utiliser la préparation IA. Vérifiez votre boîte mail.',
      'itv.unverified.back':     '← Retour au CV',
      'itv.tab.prep':            'Préparer mon entretien',
      'itv.tab.apps':            'Mes candidatures',
      'itv.sessions.title':      'Mes sessions d\'entretien',
      'itv.eyebrow':             'Préparation IA · Entretien',
      'itv.hero.title.html':     'Décrochez le poste avec<br>les <em>bonnes réponses</em>',
      'itv.hero.sub':            'L\'IA génère 10 questions ciblées pour votre poste — technique, comportemental, expérience — avec les conseils d\'un expert RH.',
      'itv.upgrade.title':       'Fonctionnalité Max',
      'itv.upgrade.msg':         'L\'entretien IA et le suivi de candidatures sont réservés au plan Max ($12/mois).',
      'itv.upgrade.cta':         'Passer à Max',
      'itv.form.job.label':      'Titre du poste',
      'itv.form.company.label':  'Entreprise',
      'itv.form.company.opt':    'optionnel',
      'itv.form.jd.label':       'Offre d\'emploi',
      'itv.form.jd.opt':         'optionnel · pour des questions encore plus ciblées',
      'itv.form.note.html':      '<strong>10 questions</strong> · Technique · Comportemental · Expérience · Réponses guidées',
      'itv.form.cta':            'Générer mes questions',
      'itv.form.job.ph':         'ex : Développeur Full Stack',
      'itv.form.company.ph':     'ex : Google, SNCF, startup...',
      'itv.form.jd.ph':          'Collez ici le texte de l\'offre d\'emploi...',
      'itv.results.title':       'Questions d\'entretien',
      'itv.results.for':         'Pour',
      'itv.results.generic':     'Personnalisées pour ce poste',
      'itv.results.expand':      'Tout ouvrir',
      'itv.results.regen':       'Régénérer',
      'itv.export.lbl':          'Exporter les 10 questions et réponses en texte',
      'itv.export.copy':         'Copier tout',
      'apps.stat.total':         'Total',
      'apps.stat.waiting':       'En attente',
      'apps.stat.interviews':    'Entretiens',
      'apps.stat.accepted':      'Acceptés',
      'apps.filter.all':         'Toutes',
      'apps.filter.waiting':     'En attente',
      'apps.filter.scheduled':   'Entretien planifié',
      'apps.filter.done':        'Entretien passé',
      'apps.filter.offer':       'Offre reçue',
      'apps.filter.accepted':    'Accepté',
      'apps.filter.rejected':    'Refusé',
      'apps.btn.add':            'Ajouter',
      'modal.title.new':         'Nouvelle candidature',
      'modal.section.info':      'Informations du poste',
      'modal.job.label':         'Titre du poste',
      'modal.company.label':     'Entreprise',
      'modal.platform.label':    'Plateforme',
      'modal.status.label':      'Statut',
      'modal.opt.company.direct':'Site entreprise',
      'modal.opt.referral':      'Recommandation',
      'modal.opt.other':         'Autre',
      'modal.opt.waiting':       'En attente',
      'modal.opt.scheduled':     'Entretien planifié',
      'modal.opt.done':          'Entretien passé',
      'modal.opt.offer':         'Offre reçue',
      'modal.opt.accepted':      'Accepté ✓',
      'modal.opt.rejected':      'Refusé ✗',
      'modal.opt.abandoned':     'Abandonné',
      'modal.location.label':    'Localisation',
      'modal.salary.label':      'Salaire espéré',
      'modal.url.label':         'Lien de l\'offre',
      'modal.section.dates':     'Dates',
      'modal.applied.label':     'Date de candidature',
      'modal.followup.label':    'Date de relance',
      'modal.section.contact.html': 'Contact recruteur',
      'modal.contact.name':      'Nom du recruteur',
      'modal.contact.email':     'Email du recruteur',
      'modal.section.notes':     'Notes',
      'modal.notes.ph':          'Remarques, retours d\'entretien, prochaines étapes...',
      'modal.btn.cancel':        'Annuler',
      'modal.btn.save':          'Enregistrer',
      'modal.btn.saving':        'Enregistrement…',
      'del.title':               'Supprimer cette candidature ?',
      'del.sub':                 'Cette action est irréversible. La candidature sera définitivement supprimée de votre suivi.',
      'del.cancel':              'Annuler',
      'del.confirm':             'Supprimer',

      /* DASHBOARD */
      'dash.breadcrumb':         'Mon compte',
      'dash.back':               '← Générateur',
      'dash.signout':            'Déconnexion',
      'dash.kicker':             'Dashboard',
      'dash.title':              'Mon compte',
      'dash.loading':            'Chargement...',
      'dash.plan.label':         'Plan actuel',
      'dash.plan.free':          'Gratuit',
      'dash.plan.free.desc':     '1 IA/24h par action · +$2/crédit',
      'dash.member.label':       'Membre depuis',
      'dash.member.sub':         'Date d\'inscription',
      'dash.ai.label':           'Utilisations IA',
      'dash.ai.sub.free':        '1/24h par action',
      'dash.quota.title':        'Quota IA',
      'dash.quota.improve':      'Amélioration · Lettre · Score',
      'dash.quota.free.included':'1/24h gratuit · +$2/crédit',
      'dash.quota.used':         '0 utilisé',
      'dash.quota.itv':          'Entretien IA',
      'dash.quota.itv.rate':     '15 / jour · 1 / 3 min',
      'dash.quota.itv.used':     '0 utilisé aujourd\'hui',
      'dash.apps.title':         'Suivi des candidatures',
      'dash.apps.seeall':        'Voir toutes',
      'dash.apps.empty':         'Aucune candidature encore',
      'dash.apps.empty.sub.html': 'Commencez à suivre vos candidatures depuis la page <a href="interview-prep.html" style="color:var(--purple-lt)">Entretien</a>.',
      'dash.apps.total':         'Total',
      'dash.apps.interviews':    'Entretiens',
      'dash.apps.offers':        'Offres reçues',
      'dash.apps.accepted':      'Acceptés',
      'dash.funnel.title':       'Entonnoir de conversion',
      'dash.rate.interview':     'Taux entretien :',
      'dash.rate.offer':         'Taux offre :',
      'dash.rate.accept':        'Taux acceptation :',
      'dash.loading.text':       'Chargement…',
      'dash.sub.title':          'Abonnement',
      'dash.sub.upgrade.title':  'Passez à Pro ou Max',
      'dash.sub.upgrade.sub':    'IA en continu, lettres de motivation, entretien et suivi de candidatures.',

      /* RESET PASSWORD (extended) */
      'reset.forgot.title':  'Mot de passe oublié',
      'reset.forgot.sub':    'Entrez votre adresse email. Vous recevrez un lien pour réinitialiser votre mot de passe.',
      'reset.email.label':   'Adresse email',
      'reset.email.ph':      'vous@exemple.com',
      'reset.btn.send':      'Envoyer le lien',
      'reset.back.login':    '← Retour à la connexion',
      'reset.sent.title':    'Email envoyé',
      'reset.sent.sub':      'Si un compte existe avec cette adresse, vous recevrez un lien de réinitialisation dans quelques minutes. Vérifiez également vos spams.',
      'reset.new.title':     'Nouveau mot de passe',
      'reset.new.sub':       'Choisissez un mot de passe sécurisé d\'au moins 8 caractères.',
      'reset.newpwd.label':  'Nouveau mot de passe',
      'reset.newpwd.ph':     '8 caractères minimum',
      'reset.confirm.label': 'Confirmer le mot de passe',
      'reset.btn.reset':     'Réinitialiser le mot de passe',
      'reset.success.title': 'Mot de passe mis à jour',
      'reset.success.sub':   'Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter.',
      'reset.success.cta':   '→ Se connecter',
      'reset.error.title':   'Lien invalide',
      'reset.error.sub':     'Ce lien est invalide ou a expiré (durée de validité : 1 heure). Demandez-en un nouveau.',
      'reset.error.cta':     '→ Demander un nouveau lien',
      'reset.topbar.back':   'Connexion',

      /* MODAL PLACEHOLDERS */
      'modal.job.ph':          'ex : Développeur Full Stack',
      'modal.company.ph':      'ex : Google, SNCF...',
      'modal.location.ph':     'Paris, Lyon, Remote...',
      'modal.salary.ph':       'ex : 45-55k€/an',
      'modal.url.ph':          'https://...',
      'modal.contact.name.ph': 'Marie Dupont',
      'modal.contact.email.ph':'recruteur@entreprise.com',

      /* DASHBOARD — password section */
      'dash.pwd.title':        'Changer le mot de passe',
      'dash.pwd.current':      'Mot de passe actuel',
      'dash.pwd.new':          'Nouveau mot de passe',
      'dash.pwd.confirm':      'Confirmer le nouveau mot de passe',
      'dash.pwd.btn':          'Mettre à jour le mot de passe',
      'dash.pwd.ph.current':   '••••••••',
      'dash.pwd.ph.new':       '8 caractères minimum',
      'dash.pwd.ph.confirm':   '••••••••',

      /* DASHBOARD — notifications */
      'dash.notif.title':      'Notifications email',
      'dash.notif.cv.title':   'Rappel CV non terminé',
      'dash.notif.cv.desc':    'Après 3 jours sans activité sur un CV',
      'dash.notif.ats.title':  'Conseils ATS hebdomadaires',
      'dash.notif.ats.desc':   'Un conseil par semaine pour optimiser votre CV',
      'dash.notif.plan.title': 'Expiration d\'abonnement',
      'dash.notif.plan.desc':  'Alerte avant la fin de votre Premium',
      'dash.notif.feat.title': 'Nouvelles fonctionnalités',
      'dash.notif.feat.desc':  'Mises à jour et améliorations de ExoCV',

      /* DASHBOARD — danger zone */
      'dash.danger.title':     'Zone dangereuse',
      'dash.danger.desc.html': 'La suppression de votre compte est <strong>irréversible</strong>. Toutes vos données et CV synchronisés dans le cloud seront définitivement effacés.',
      'dash.danger.btn':       'Supprimer mon compte',

      /* DASHBOARD — subscription section */
      'dash.sub.viewplans':    'Voir les plans',
      'dash.sub.manage':       'Gérer mon abonnement',

      /* LEGAL nav */
      'legal.nav.tos':       'Conditions d\'utilisation',
      'legal.nav.privacy':   'Politique de confidentialité',
      'legal.nav.cookies':   'Cookies',
      'legal.back':          'Retour',

      /* DASHBOARD — JS-generated quota strings */
      'dash.ai.limit.max':    '1 / 5 min (Max)',
      'dash.ai.limit.pro':    '15/jour · 3 min (Pro)',
      'dash.quota.unlimited': 'Illimité',
      'dash.quota.used.lbl':  'utilisé',
      'dash.quota.today.lbl': 'utilisé aujourd\'hui',

      /* DASHBOARD — JS-generated plan descriptions */
      'dash.plan.max.desc':   'PDF 4 min · IA 5 min · entretien · suivi',
      'dash.plan.pro.desc':   'PDF 4 min · IA 15/jour · cooldown 3 min',
      'dash.plan.max.active': '✦ Plan Max actif',
      'dash.plan.pro.active': '✦ Plan Pro actif',
      'dash.plan.max.sub.desc':'PDF 4 min, IA toutes les 5 min, entretien IA et suivi inclus.',
      'dash.plan.pro.sub.desc':'PDF 4 min, IA 15 générations/jour, cooldown 3 min.',
      'dash.quota.itv.free':  'Disponible avec le plan Max',

      /* APP BUILDER */
      'app.workspace':         'Espace de travail',
      'app.mycvs':             'Mes CVs',
      'app.new':               'Nouveau',
      'app.localdata':         'Données stockées localement',
      'app.activecv':          'CV actif',
      'app.prep':              'Préparer mon entretien',
      'app.account':           'Compte',
      'app.theme':             'Thème',
      'app.legal':             'CGU · Confidentialité',
      'app.copy':              'Copier',
      'app.export.json':       'Export JSON',
      'app.export.json.title': 'Exporter CV en JSON',
      'app.import.json':       'Import JSON',
      'app.import.json.title': 'Importer CV depuis JSON',
      'app.cleardata':         'Effacer mes données',
      'app.letter.title':      'Lettre de motivation IA',
      'app.letter.desc':       "Description de l'offre d'emploi",
      'app.letter.ph':         "Collez ici le texte complet de l'offre d'emploi (titre, missions, profil…). Plus c'est précis, meilleure sera la lettre.",
      'app.letter.lang':       'Langue',
      'app.letter.gen':        'Générer',
      'app.letter.quota.title':'Quota gratuit atteint',
      'app.letter.quota.msg':  'Passez à <a href="pricing.html" style="color:#e8b84b">Premium</a> pour générer des lettres en illimité.',
      'app.letter.review':     'Relisez et personnalisez avant envoi',
      'app.letter.copy':       'Copier',
      'app.letter.edit':       "Modifier l'offre",
      'app.letter.err':        "Veuillez coller le texte de l'offre (au moins 20 caractères).",
      'app.letter.err.server': 'Erreur inattendue.',
      'app.letter.err.network':'Erreur réseau. Vérifiez votre connexion.',
      'app.letter.err.ai':     'Erreur IA',
      'app.copied':            'Copié !',
      'app.search.ph':         'Rechercher...',
      'app.score.title':       'Score de votre CV',
      'app.score.loading':     'L\'IA analyse votre CV…',
      'app.score.before':      'Avant IA',
      'app.score.after':       'Après IA',
      'app.score.rescore':     'Rescorer',
      'app.score.close':       'Fermer',
      'app.mbn.1':             'Infos',
      'app.mbn.2':             'Expér.',
      'app.mbn.3':             'Form.',
      'app.mbn.4':             'Compét.',
      'app.mbn.5':             'Extras',
      'app.mbn.6':             'Aperçu',
      'app.mbn.more':          'Plus',
      'app.profiles.saved':    'CV sauvegardé',
      'app.profiles.saved.pl': 'CVs sauvegardés',
      'app.profiles.empty':    'Aucun CV sauvegardé.',
      'app.profiles.empty.cta':'Créez votre premier CV !',
      'app.profiles.nomatch':  'Aucun CV ne correspond à',

      /* LANG PICKER */
      'lang.label': 'Français',
    },

    /* ═══════════════════════════════════════════
       ENGLISH
    ═══════════════════════════════════════════ */
    en: {
      /* NAV */
      'nav.interview':   'AI Interview',
      'nav.pricing':     'Pricing',
      'nav.login':       'Sign in',
      'nav.create':      'Create my CV',
      'nav.dashboard':   'My workspace',
      'nav.generator':   'My builder',
      'nav.mycvs':       'My CVs',
      'nav.upgrade':     'Go Pro',
      'nav.logout':      'Sign out',
      'nav.account':     'My account',
      'nav.help':        'Help',
      'nav.about':       'About',

      /* HERO */
      'hero.badge':      'ATS-Optimized · Built-in AI · 100% free to start',
      'hero.title':      'Your professional CV,<br/><em>ready in 5 minutes</em>',
      'hero.sub':        'ExoCV generates ATS-optimized CVs with AI. Instant score, personalized cover letter, application tracking, interview prep. First CV completely free.',
      'hero.cta.primary':   'Create my CV for free',
      'hero.cta.interview': 'Prepare my interview',
      'hero.models.link':   'View templates',
      'hero.live.text':     'active users right now',
      'hero.stat1.lbl':  'ATS Templates',
      'hero.stat2.lbl':  'AI Tools',
      'hero.stat3.lbl':  'CV Languages',
      'hero.stat4.lbl':  'To start',

      /* AI SECTION */
      'ai.kicker':       'Artificial Intelligence',
      'ai.title':        'AI tailors your CV<br/><em>for every job offer</em>',
      'ai.sub':          'Paste the job listing at step 1. GPT-4o optimizes your CV, generates a personalized cover letter, and gives you a <strong style="color:var(--purple-lt)">score /100</strong> with detailed analysis.',
      'ai.item1':        'Professional summary optimized with job keywords',
      'ai.item2':        'Experience descriptions rewritten with action verbs',
      'ai.item3':        'Personalized cover letter generated automatically',
      'ai.item4':        'First AI-improved CV offered free',
      'ai.demo.title':   '⚡ ExoCV AI — Improving your CV...',
      'ai.label.before': 'Before',
      'ai.label.after':  'After — optimized for the job offer',
      'ai.demo.before':  'Web developer with 4 years of experience. Worked on several projects.',
      'ai.demo.after':   'Full Stack React/Node.js Developer with 4 years of experience, specialized in microservices architecture and REST APIs. Delivered 12 projects using Agile methodology, reducing time-to-market by 35%.',
      'ai.tag.1':        'React/Node.js added',
      'ai.tag.2':        '+35% metric',
      'ai.tag.3':        'Agile integrated',
      'ai.tag.4':        'ATS keywords',

      /* INDEX — INTERVIEW MOCK */
      'im.qa.num1':      'QUESTION 01',
      'im.qa.num2':      'QUESTION 02',
      'im.qa.num3':      'QUESTION 03',
      'im.qa.q1':        'Explain the difference between useState and useReducer. When to choose one over the other?',
      'im.qa.a1':        'Use useState for simple, local state. Prefer useReducer when the logic is complex, with multiple sub-values or related state transitions. It\'s also more testable.',
      'im.qa.type1':     'Technical',
      'im.qa.q2':        'Describe a situation where you had to optimize the performance of a web application.',
      'im.qa.q3':        'How do you handle technical conflicts within a team?',
      'im.qa.more':      '+ 7 more questions…',

      /* INDEX — PRICING SECTION */
      'idx.pricing.tag':    'Simple pricing',
      'idx.pricing.title':  'Start <em>for free</em>,<br/>upgrade when you want',
      'idx.free.name':      'Free',
      'idx.free.sub':       'To get started',
      'idx.free.period':    'forever',
      'idx.free.f1':        '10 ATS templates',
      'idx.free.f2':        'PDF export (1/4 min)',
      'idx.free.f3':        '1 AI/24h · letter · score',
      'idx.free.cta':       'Create my CV',
      'idx.credit.name':    'AI Credit',
      'idx.credit.sub':     'No subscription',
      'idx.credit.period':  'per AI credit',
      'idx.credit.f1':      '1 complete AI improvement',
      'idx.credit.f2':      '1 cover letter',
      'idx.credit.f3':      'Credits stackable',
      'idx.credit.cta':     'Buy a credit',
      'idx.pro.name':       'Pro',
      'idx.pro.sub':        'For active candidates',
      'idx.pro.period':     '/ month, no commitment',
      'idx.pro.badge':      'Most popular',
      'idx.pro.save':       '✦ Save 29% with annual',
      'idx.pro.f1':         'AI: 15/day · 3 min cooldown',
      'idx.pro.f2':         'CV + cover letters',
      'idx.pro.f3':         'PDF 4 min · 10 templates',
      'idx.pro.cta':        'Go Pro',
      'idx.max.name':       'Max',
      'idx.max.sub':        'All included',
      'idx.max.period':     '/ month, no commitment',
      'idx.max.f1':         'Everything in the Pro plan',
      'idx.max.f2':         'AI interview · 15/day · 3 min',
      'idx.max.f3':         'Application tracker',
      'idx.max.cta':        'Go Max',
      'idx.trust.stripe':   'Secure payment by Lemon Squeezy',
      'idx.trust.nocommit': 'No commitment — cancel anytime',
      'idx.trust.immediate':'Immediate access after payment',

      /* INDEX — CTA SECTION */
      'idx.cta.title':  'Ready to create a CV<br/>that <em>makes a difference</em>?',
      'idx.cta.sub':    'Free to start. First AI CV included. No credit card required.',
      'idx.cta.btn':    'Create my CV now — It\'s free',

      /* HOW IT WORKS */
      'how.kicker':      'How it works',
      'how.title':       'Your CV ready<br/><em>in 3 steps</em>',
      'how.step1.title': 'Fill in your info',
      'how.step1.desc':  '6 guided steps: info, experience, education, skills, projects. Choose the CV language from 5 options (FR, EN, ES, DE, AR). Built-in ATS tips.',
      'how.step2.title': 'Choose your template',
      'how.step2.desc':  '10 ATS-validated templates with real-time preview. Customize colors and fonts. Switch templates without losing your data.',
      'how.step3.title': 'Download and apply',
      'how.step3.desc':  'High-quality A4 PDF export. Share via link, WhatsApp, or LinkedIn. Your CV synced across all your devices from your account.',

      /* TEMPLATES */
      'tpl.kicker':      'Templates',
      'tpl.title':       '10 ATS templates<br/><em>designed by designers</em>',
      'tpl.sub':         'Every template is ATS-validated, professionally typeset, and optimized to pass automated recruiter filters.',
      'tpl.cta':         'View all templates',

      /* INTERVIEW SECTION */
      'interview.kicker':      'Job search tools',
      'interview.title':       'Prepare, apply,<br/><em style="color:#a78bfa">track your applications</em>',
      'interview.sub':         'AI generates 10 personalized interview questions with the best answers. Track all your applications from a centralized dashboard.',
      'interview.step1.title': 'Add the job offer',
      'interview.step1.desc':  'Job title, company and job description. AI analyzes the context.',
      'interview.step2.title': 'AI generates 10 targeted questions',
      'interview.step2.desc':  'Technical, behavioral, experience — tailored exactly to this role.',
      'interview.step3.title': 'Practice with practice mode',
      'interview.step3.desc':  'Answer out loud, then reveal the ideal answer to compare.',
      'interview.cta':         'Start preparing',

      /* PRICING */
      'pricing.kicker':    'Pricing',
      'pricing.tag':       'Plans & Pricing',
      'pricing.title':     'Start for free,<br/><em>scale as you grow</em>',
      'pricing.sub':       'First CV free. Upgrade to Pro or Max anytime.',
      'pricing.monthly':   'Monthly',
      'pricing.yearly':    'Yearly',
      'pricing.back':      'Back to generator',
      'pricing.trust1':    'Cancel anytime',
      'pricing.trust2':    'Secure payment',
      'pricing.trust3':    'First CV free',
      'pricing.plan.free': 'Free',
      'pricing.plan.pro':  'Pro',
      'pricing.plan.max':  'Max',
      'pricing.plan.team': 'Team',
      'pricing.cta.free':  'Start for free',
      'pricing.cta.pro':   'Choose Pro',
      'pricing.cta.max':   'Choose Max',
      'pricing.cta.team':  'Contact us',
      'pricing.popular':   '⭐ Most popular',
      'pricing.save':      'Save 20%',
      'pricing.period':    'per month',

      /* TESTIMONIALS */
      'testi.kicker':  'Testimonials',
      'testi.title':   'They landed their job<br/><em>with ExoCV</em>',

      /* CTA */
      'cta.title':     'Ready to land<br/><em>your next role?</em>',
      'cta.sub':       'Join thousands of candidates who already created their CV with ExoCV.',
      'cta.btn':       'Create my CV for free',
      'cta.trust1':    'First CV free',
      'cta.trust2':    'PDF export included',
      'cta.trust3':    'No credit card',

      /* FOOTER */
      'footer.tagline':      'Create CVs that pass ATS filters and impress recruiters.',
      'footer.col.product':  'Product',
      'footer.col.plans':    'Plans',
      'footer.col.pricing':  'Plans',
      'footer.col.help':     'Help',
      'footer.link.create':  'Create a CV',
      'footer.link.score':   'AI CV Score',
      'footer.link.cover':   'Cover letter',
      'footer.link.interview': 'Interview prep',
      'footer.link.tracking': 'Application tracker',
      'footer.link.tracker': 'Application tracker',
      'footer.link.dashboard': 'My dashboard',
      'footer.link.free':    'Free',
      'footer.link.credit':  'AI Credit — $2',
      'footer.link.pro':     'Pro — $7/mo',
      'footer.link.max':     'Max — $12/mo',
      'footer.link.compare': 'Compare plans',
      'footer.link.about':   'About',
      'footer.link.support': 'Support',
      'footer.link.tos':     'Terms',
      'footer.link.privacy': 'Privacy',
      'footer.copy':         '© 2026 ExoCV. All rights reserved.',

      /* AUTH */
      'auth.tab.login':       'Sign in',
      'auth.tab.register':    'Sign up',
      'auth.login.title':     'Welcome back 👋',
      'auth.login.sub':       'Sign in to access your CVs.',
      'auth.register.title':  'Create an account',
      'auth.register.sub':    'Free to start — no credit card required.',
      'auth.label.name':      'First name',
      'auth.label.email':     'Email address',
      'auth.label.password':  'Password',
      'auth.label.confirm':   'Confirm password',
      'auth.forgot':          'Forgot password?',
      'auth.btn.login':       'Sign in',
      'auth.btn.register':    'Create my account',
      'auth.google.login':    'Continue with Google',
      'auth.google.register': 'Sign up with Google',
      'auth.tos.text':        'I agree to the',
      'auth.tos.link':        'Terms of Service',
      'auth.switch.login':    'Already have an account?',
      'auth.switch.signin':   'Sign in',
      'auth.switch.register': 'Don\'t have an account?',
      'auth.switch.signup':   'Sign up',
      'auth.verify.title':    'Check your email',
      'auth.verify.sub':      'A confirmation link has been sent to your address.',
      'auth.resend':          'Resend email',
      'auth.back':            '← Back to home',
      'auth.left.tag':        'Free to start',
      'auth.left.title':      'Your professional CV,<br/><em>in minutes</em>',
      'auth.left.sub':        'Create an ATS-optimized CV, generate a personalized cover letter, and land the job you deserve.',
      'auth.perk1':           '10 ATS-validated templates',
      'auth.perk2':           'AI score + cover letter',
      'auth.perk3':           'High-quality PDF export',
      'auth.perk4':           'First CV 100% free',

      /* SUPPORT */
      'support.title':         'How can we<br/><em>help you?</em>',
      'support.badge':         'Support · Response time < 24h',
      'support.sub':           'Find an answer quickly or contact our team.',
      'support.search.ph':     'Search for help...',
      'support.status':        'All systems operational',
      'support.cat1.name':     'Create a CV',
      'support.cat2.name':     'Templates & design',
      'support.cat3.name':     'Export & sharing',
      'support.cat4.name':     'Account & subscription',
      'support.cat5.name':     'AI & ATS score',
      'support.cat6.name':     'Interview & applications',
      'support.faq.title':     'Frequently asked questions',
      'support.contact.title': 'Contact us',
      'support.form.title':    'Send a message',
      'support.form.sub':      'Our team responds within 24h.',
      'support.form.name':     'First name',
      'support.form.email':    'Email',
      'support.form.subject':  'Subject',
      'support.form.msg':      'Your message',
      'support.form.submit':   'Send message',
      'support.form.note':     'Response within 24h',

      /* ABOUT */
      'about.eyebrow':         'About ExoCV',
      'about.hero.title':      'Putting talent back<br>at the <em>heart of job applications</em>',
      'about.hero.sub':        'ExoCV was born from a simple belief: every candidate deserves the same tools as professionals at top companies.',
      'about.hero.cta':        'Create my CV for free',
      'about.stat1.lbl':       'CVs generated',
      'about.stat2.lbl':       'Pro templates',
      'about.stat3.lbl':       'Supported languages',
      'about.stat4.lbl':       'ATS pass rate',
      'about.mission.label':   'Our mission',
      'about.mission.title':   'The job market has changed.<br>So have our <em>tools</em>.',
      'about.values.label':    'Our values',
      'about.values.title':    'What guides us<br>every <em>day</em>',
      'about.tech.label':      'Our technology',
      'about.tech.title':      'Built on the<br>best <em>foundations</em>',
      'about.history.label':   'Our journey',
      'about.history.title':   'From idea to<br><em>complete</em> product',
      'about.cta.title':       'Ready to transform<br>your job application?',
      'about.cta.sub':         'Join thousands of candidates who already created a CV that passes ATS filters.',
      'about.cta.btn1':        'Create my CV — it\'s free',
      'about.cta.btn2':        'View plans',

      /* ABOUT — mission body */
      'about.mission.p1':      'Recruiters receive an average of 250 applications per position. ATS systems reject 75% of them before a human ever reads them. Not because candidates lack skills — but because they lack tools.',
      'about.mission.p2':      'ExoCV is built to close that gap. Using artificial intelligence, we transform your experience into a structured, ATS-optimized CV tailored to the job you\'re targeting. In minutes, not hours.',
      'about.mission.p3':      'Our mission: make accessible to everyone what only the best-supported candidates could do before.',

      /* ABOUT — values */
      'about.val1.title':      'AI in service of people',
      'about.val1.desc':       'We don\'t use AI to replace your voice — but to amplify it. Every suggestion, every rephrasing remains yours, just improved.',
      'about.val2.title':      'Absolute privacy',
      'about.val2.desc':       'Your data belongs to you. We don\'t sell it, share it, or use it to train models without your explicit consent.',
      'about.val3.title':      'Accessibility first',
      'about.val3.desc':       'A professional CV shouldn\'t cost a fortune. Our free plan is designed so anyone can start — no credit card, no delay.',
      'about.val4.title':      'Technical excellence',
      'about.val4.desc':       'Templates designed by designers, optimized for ATS parsers, tested on thousands of real applications. Every pixel has a purpose.',
      'about.val5.title':      'Candidate-centered',
      'about.val5.desc':       'Every product decision is made with one person in mind: you, preparing your application on a Sunday evening before a Monday morning interview.',
      'about.val6.title':      'Continuous improvement',
      'about.val6.desc':       'ExoCV evolves every week. New templates, new languages, new AI features — guided by our community\'s feedback.',

      /* ABOUT — tech */
      'about.tech.body':       'ExoCV is built on a modern technology stack, designed for performance, security, and scalability.',
      'about.tech1.tag':       'AI',
      'about.tech1.sub':       'Content optimization, cover letter writing, interview preparation, ATS scoring.',
      'about.tech2.tag':       'Backend',
      'about.tech2.sub':       'Secure REST architecture, JWT authentication, rate limiting, injection protection.',
      'about.tech3.tag':       'Rendering',
      'about.tech3.sub':       'High-fidelity PDF export via headless Chromium — templates print exactly as they appear.',
      'about.tech4.tag':       'Payment',
      'about.tech4.sub':       'Secure transactions, subscription management, automatic billing in 200+ countries.',

      /* ABOUT — timeline */
      'about.tl1.year':        '2024 — Genesis',
      'about.tl1.event':       'A frustration, an idea',
      'about.tl1.desc':        'It all starts with a realization: existing CV tools are either too generic, too expensive, or oblivious to how ATS systems work. ExoCV is born from the desire to do better.',
      'about.tl2.year':        '2025 — Launch',
      'about.tl2.event':       'First AI-generated CV',
      'about.tl2.desc':        'Platform launch with 5 templates, GPT-4o mini integration, and PDF export. First users create their CVs in under 10 minutes.',
      'about.tl3.year':        '2025 — Growth',
      'about.tl3.event':       '10 templates, 5 languages, premium plans',
      'about.tl3.desc':        'Added ATS score, AI cover letter, application tracking, interview preparation, and a full subscription system with Lemon Squeezy.',
      'about.tl4.year':        '2026 — Today',
      'about.tl4.event':       '50,000 CVs generated and growing',
      'about.tl4.desc':        'ExoCV keeps evolving with its community. New AI features, template optimizations, extended multilingual support — the best is yet to come.',

      /* INTERVIEW PAGE */
      'interview.nav.mycv':     'My CV',
      'interviewpage.title':    'Prepare your interview<br/>with <em>AI</em>',
      'interviewpage.sub':      'Give the job title and company — AI generates 10 personalized questions with the best answers.',
      'interviewpage.badge':    '10 questions generated · Detailed answers · Free',
      'interviewpage.form.job': 'Target position',
      'interviewpage.form.co':  'Company',
      'interviewpage.form.jd':  'Job description (optional)',
      'interviewpage.generate': 'Generate questions',
      'interviewpage.sessions': 'My sessions',
      'interviewpage.copy':     'Copy all',
      'interviewpage.delete':   'Delete',
      'interviewpage.q.prefix': 'QUESTION',

      /* 404 */
      '404.title': 'Page not found',
      '404.sub':   'The page you\'re looking for doesn\'t exist or has been moved. No worries — your CV is waiting for you.',
      '404.home':  'Back to home',
      '404.cv':    'Create my CV',

      /* RESET */
      'reset.title':   'Reset your password',
      'reset.sub':     'Enter your email address to receive the reset link.',
      'reset.label':   'Email address',
      'reset.btn':     'Send reset link',
      'reset.back':    'Back to sign in',

      /* LEGAL */
      'legal.title':   'Terms of Service',
      'legal.privacy': 'Privacy Policy',

      /* PRICING PAGE — plans, FAQ, trust */
      'plan.popular':        '⭐ Most popular',
      'plan.free.name':      'Free',
      'plan.free.sub':       'To get started',
      'plan.free.period':    'forever',
      'plan.free.desc':      'Create your CV, export to PDF, 1 AI/24h (improve, letter, score).',
      'plan.free.f1':        '10 ATS templates + cloud sync',
      'plan.free.f2.html':   'PDF export <em>(1 every 4 min)</em>',
      'plan.free.f3.html':   '<strong>1 improve · letter · score / 24h</strong>',
      'plan.free.f4':        'Unlimited AI',
      'plan.free.f5':        'Interview · Application tracking',
      'plan.free.cta':       'Create my CV',
      'plan.credit.name':    'AI Credit',
      'plan.credit.sub':     'Pay per use',
      'plan.credit.period':  'per AI credit',
      'plan.credit.note':    'No subscription',
      'plan.credit.desc':    '1 credit = 1 AI improvement or 1 cover letter. Stackable.',
      'plan.credit.f1':      '1 full AI improvement',
      'plan.credit.f2':      '1 cover letter',
      'plan.credit.f3':      'Stack as many credits as you want',
      'plan.credit.f4':      'Continuous AI',
      'plan.credit.f5':      'Interview · Application tracking',
      'plan.credit.cta':     'Buy 1 credit — $2',
      'plan.pro.sub':        'For active job seekers',
      'plan.period.nocommit':'/ mo, no commitment',
      'plan.period.mo':      '/ mo',
      'plan.note.pro.yr':    'Billed $59/yr (-29%)',
      'plan.note.max.yr':    'Billed $102/yr (-29%)',
      'plan.pro.desc':       'AI always available to improve all your CVs and cover letters.',
      'plan.pro.f1.html':    'AI: <strong>15/day · 3 min cooldown</strong>',
      'plan.pro.f2':         'CV improvement + cover letter',
      'plan.pro.f3':         'AI CV score before/after',
      'plan.pro.f4':         'PDF 4 min · 10 templates',
      'plan.pro.f5':         'AI Interview · Application tracking',
      'plan.pro.cta':        'Go Pro',
      'plan.pro.manage':     'Manage subscription',
      'plan.pro.upgrade':    'Upgrade to Max',
      'plan.max.sub':        'All included',
      'plan.max.desc':       'All features: AI, interview prep, application tracking and stats.',
      'plan.max.f1':         'Everything in Pro',
      'plan.max.f2.html':    '<strong>AI interview prep</strong>',
      'plan.max.f3.html':    '<strong>Application tracking</strong>',
      'plan.max.f4':         'Stats &amp; dashboard',
      'plan.max.f5':         'AI every 5 min',
      'plan.max.cta':        'Go Max',
      'plan.max.manage':     'Manage subscription',
      'faq.title':           'Frequently asked questions',
      'faq.q1':              'Is it really free to start?',
      'faq.a1':              'Yes, no credit card needed. You create a full CV, pick a template and download it as PDF. 1 AI improvement, 1 cover letter and 1 score are free every 24h.',
      'faq.q2':              'Can I cancel my subscription?',
      'faq.a2':              'Yes, anytime from your dashboard → "Manage subscription". Cancellation takes effect at the end of the paid period. No penalty, no questions asked.',
      'faq.q3':              'Is my payment data secure?',
      'faq.a3':              '100%. Payments are processed by Lemon Squeezy — PCI-DSS certified payment provider. ExoCV never sees your banking details.',
      'faq.q4':              'What is the difference between plans?',
      'faq.a4':              'Free: 1 free AI improvement, PDF export (1/10 min). AI Credit $2: one-time purchase of 1 extra AI generation. Pro $7/mo: 15 AI generations/day, unlimited PDF. Max $12/mo: everything in Pro + AI interview, application tracking and stats.',
      'trust.ssl':           'Secure SSL payment',
      'trust.gdpr':          'GDPR-protected data',
      'trust.cancel':        'Cancel anytime',
      'trust.support':       '24h support available',

      /* INTERVIEW PAGE */
      'itv.unverified.title':    'Verify your email',
      'itv.unverified.sub':      'Confirm your email to use AI interview prep. Check your inbox.',
      'itv.unverified.back':     '← Back to CV',
      'itv.tab.prep':            'Prepare my interview',
      'itv.tab.apps':            'My applications',
      'itv.sessions.title':      'My interview sessions',
      'itv.eyebrow':             'AI Prep · Interview',
      'itv.hero.title.html':     'Land the role with<br>the <em>right answers</em>',
      'itv.hero.sub':            'AI generates 10 targeted questions for your role — technical, behavioral, experience — with expert HR advice.',
      'itv.upgrade.title':       'Max Feature',
      'itv.upgrade.msg':         'AI interview prep and application tracking are exclusive to the Max plan ($12/mo).',
      'itv.upgrade.cta':         'Upgrade to Max',
      'itv.form.job.label':      'Job title',
      'itv.form.company.label':  'Company',
      'itv.form.company.opt':    'optional',
      'itv.form.jd.label':       'Job offer',
      'itv.form.jd.opt':         'optional · for even more targeted questions',
      'itv.form.note.html':      '<strong>10 questions</strong> · Technical · Behavioral · Experience · Guided answers',
      'itv.form.cta':            'Generate my questions',
      'itv.form.job.ph':         'e.g. Full Stack Developer',
      'itv.form.company.ph':     'e.g. Google, startup...',
      'itv.form.jd.ph':          'Paste the job listing text here...',
      'itv.results.title':       'Interview questions',
      'itv.results.for':         'For',
      'itv.results.generic':     'Tailored for this role',
      'itv.results.expand':      'Expand all',
      'itv.results.regen':       'Regenerate',
      'itv.export.lbl':          'Export 10 questions and answers as text',
      'itv.export.copy':         'Copy all',
      'apps.stat.total':         'Total',
      'apps.stat.waiting':       'Waiting',
      'apps.stat.interviews':    'Interviews',
      'apps.stat.accepted':      'Accepted',
      'apps.filter.all':         'All',
      'apps.filter.waiting':     'Waiting',
      'apps.filter.scheduled':   'Scheduled interview',
      'apps.filter.done':        'Interview done',
      'apps.filter.offer':       'Offer received',
      'apps.filter.accepted':    'Accepted',
      'apps.filter.rejected':    'Rejected',
      'apps.btn.add':            'Add',
      'modal.title.new':         'New application',
      'modal.section.info':      'Job information',
      'modal.job.label':         'Job title',
      'modal.company.label':     'Company',
      'modal.platform.label':    'Platform',
      'modal.status.label':      'Status',
      'modal.opt.company.direct':'Company website',
      'modal.opt.referral':      'Referral',
      'modal.opt.other':         'Other',
      'modal.opt.waiting':       'Waiting',
      'modal.opt.scheduled':     'Scheduled interview',
      'modal.opt.done':          'Interview done',
      'modal.opt.offer':         'Offer received',
      'modal.opt.accepted':      'Accepted ✓',
      'modal.opt.rejected':      'Rejected ✗',
      'modal.opt.abandoned':     'Abandoned',
      'modal.location.label':    'Location',
      'modal.salary.label':      'Expected salary',
      'modal.url.label':         'Job link',
      'modal.section.dates':     'Dates',
      'modal.applied.label':     'Application date',
      'modal.followup.label':    'Follow-up date',
      'modal.section.contact.html': 'Recruiter contact',
      'modal.contact.name':      'Recruiter name',
      'modal.contact.email':     'Recruiter email',
      'modal.section.notes':     'Notes',
      'modal.notes.ph':          'Remarks, interview feedback, next steps...',
      'modal.btn.cancel':        'Cancel',
      'modal.btn.save':          'Save',
      'modal.btn.saving':        'Saving…',
      'del.title':               'Delete this application?',
      'del.sub':                 'This action is irreversible. The application will be permanently deleted from your tracker.',
      'del.cancel':              'Cancel',
      'del.confirm':             'Delete',

      /* DASHBOARD */
      'dash.breadcrumb':         'My account',
      'dash.back':               '← Generator',
      'dash.signout':            'Sign out',
      'dash.kicker':             'Dashboard',
      'dash.title':              'My account',
      'dash.loading':            'Loading...',
      'dash.plan.label':         'Current plan',
      'dash.plan.free':          'Free',
      'dash.plan.free.desc':     '1 AI/24h per action · +$2/credit',
      'dash.member.label':       'Member since',
      'dash.member.sub':         'Registration date',
      'dash.ai.label':           'AI usage',
      'dash.ai.sub.free':        '1/24h per action',
      'dash.quota.title':        'AI Quota',
      'dash.quota.improve':      'Improve · Letter · Score',
      'dash.quota.free.included':'1/24h free · +$2/credit',
      'dash.quota.used':         '0 used',
      'dash.quota.itv':          'AI Interview',
      'dash.quota.itv.rate':     '15 / day · 1 / 3 min',
      'dash.quota.itv.used':     '0 used today',
      'dash.apps.title':         'Application tracking',
      'dash.apps.seeall':        'See all',
      'dash.apps.empty':         'No applications yet',
      'dash.apps.empty.sub.html': 'Start tracking your applications from the <a href="interview-prep.html" style="color:var(--purple-lt)">Interview</a> page.',
      'dash.apps.total':         'Total',
      'dash.apps.interviews':    'Interviews',
      'dash.apps.offers':        'Offers received',
      'dash.apps.accepted':      'Accepted',
      'dash.funnel.title':       'Conversion funnel',
      'dash.rate.interview':     'Interview rate:',
      'dash.rate.offer':         'Offer rate:',
      'dash.rate.accept':        'Acceptance rate:',
      'dash.loading.text':       'Loading…',
      'dash.sub.title':          'Subscription',
      'dash.sub.upgrade.title':  'Upgrade to Pro or Max',
      'dash.sub.upgrade.sub':    'Continuous AI, cover letters, interview prep and application tracking.',

      /* RESET PASSWORD (extended) */
      'reset.forgot.title':  'Forgot password',
      'reset.forgot.sub':    'Enter your email address. You will receive a link to reset your password.',
      'reset.email.label':   'Email address',
      'reset.email.ph':      'you@example.com',
      'reset.btn.send':      'Send link',
      'reset.back.login':    '← Back to sign in',
      'reset.sent.title':    'Email sent',
      'reset.sent.sub':      'If an account exists with this address, you will receive a reset link in a few minutes. Also check your spam folder.',
      'reset.new.title':     'New password',
      'reset.new.sub':       'Choose a secure password of at least 8 characters.',
      'reset.newpwd.label':  'New password',
      'reset.newpwd.ph':     'minimum 8 characters',
      'reset.confirm.label': 'Confirm password',
      'reset.btn.reset':     'Reset password',
      'reset.success.title': 'Password updated',
      'reset.success.sub':   'Your password has been reset successfully. You can now sign in.',
      'reset.success.cta':   '→ Sign in',
      'reset.error.title':   'Invalid link',
      'reset.error.sub':     'This link is invalid or has expired (valid for 1 hour). Request a new one.',
      'reset.error.cta':     '→ Request a new link',
      'reset.topbar.back':   'Sign in',

      /* MODAL PLACEHOLDERS */
      'modal.job.ph':          'e.g. Full Stack Developer',
      'modal.company.ph':      'e.g. Google, startup...',
      'modal.location.ph':     'Paris, Lyon, Remote...',
      'modal.salary.ph':       'e.g. $60-80k/yr',
      'modal.url.ph':          'https://...',
      'modal.contact.name.ph': 'Jane Smith',
      'modal.contact.email.ph':'recruiter@company.com',

      /* DASHBOARD — password section */
      'dash.pwd.title':        'Change password',
      'dash.pwd.current':      'Current password',
      'dash.pwd.new':          'New password',
      'dash.pwd.confirm':      'Confirm new password',
      'dash.pwd.btn':          'Update password',
      'dash.pwd.ph.current':   '••••••••',
      'dash.pwd.ph.new':       'minimum 8 characters',
      'dash.pwd.ph.confirm':   '••••••••',

      /* DASHBOARD — notifications */
      'dash.notif.title':      'Email notifications',
      'dash.notif.cv.title':   'Unfinished CV reminder',
      'dash.notif.cv.desc':    'After 3 days of inactivity on a CV',
      'dash.notif.ats.title':  'Weekly ATS tips',
      'dash.notif.ats.desc':   'One tip per week to optimize your CV',
      'dash.notif.plan.title': 'Subscription expiry',
      'dash.notif.plan.desc':  'Alert before your Premium ends',
      'dash.notif.feat.title': 'New features',
      'dash.notif.feat.desc':  'Updates and improvements to ExoCV',

      /* DASHBOARD — danger zone */
      'dash.danger.title':     'Danger zone',
      'dash.danger.desc.html': 'Account deletion is <strong>irreversible</strong>. All your data and cloud-synced CVs will be permanently deleted.',
      'dash.danger.btn':       'Delete my account',

      /* DASHBOARD — subscription section */
      'dash.sub.viewplans':    'View plans',
      'dash.sub.manage':       'Manage subscription',

      /* LEGAL nav */
      'legal.nav.tos':       'Terms of use',
      'legal.nav.privacy':   'Privacy policy',
      'legal.nav.cookies':   'Cookies',
      'legal.back':          'Back',

      /* DASHBOARD — JS-generated quota strings */
      'dash.ai.limit.max':    '1 / 5 min (Max)',
      'dash.ai.limit.pro':    '15/day · 3 min (Pro)',
      'dash.quota.unlimited': 'Unlimited',
      'dash.quota.used.lbl':  'used',
      'dash.quota.today.lbl': 'used today',

      /* DASHBOARD — JS-generated plan descriptions */
      'dash.plan.max.desc':   'PDF 4 min · AI 5 min · interview · tracking',
      'dash.plan.pro.desc':   'PDF 4 min · 15 AI/day · 3 min cooldown',
      'dash.plan.max.active': '✦ Max plan active',
      'dash.plan.pro.active': '✦ Pro plan active',
      'dash.plan.max.sub.desc':'PDF 4 min, AI every 5 min, AI interview and tracking included.',
      'dash.plan.pro.sub.desc':'PDF 4 min, 15 AI/day, 3 min cooldown.',
      'dash.quota.itv.free':  'Available with Max plan',

      /* APP BUILDER */
      'app.workspace':         'Workspace',
      'app.mycvs':             'My CVs',
      'app.new':               'New',
      'app.localdata':         'Data stored locally',
      'app.activecv':          'Active CV',
      'app.prep':              'Prepare my interview',
      'app.account':           'Account',
      'app.theme':             'Theme',
      'app.legal':             'Terms · Privacy',
      'app.copy':              'Copy',
      'app.export.json':       'Export JSON',
      'app.export.json.title': 'Export CV to JSON',
      'app.import.json':       'Import JSON',
      'app.import.json.title': 'Import CV from JSON',
      'app.cleardata':         'Clear my data',
      'app.letter.title':      'AI Cover Letter',
      'app.letter.desc':       'Job description',
      'app.letter.ph':         'Paste the full job posting here (title, missions, profile…). The more precise, the better the letter.',
      'app.letter.lang':       'Language',
      'app.letter.gen':        'Generate',
      'app.letter.quota.title':'Free quota reached',
      'app.letter.quota.msg':  'Upgrade to <a href="pricing.html" style="color:#e8b84b">Premium</a> for unlimited cover letters.',
      'app.letter.review':     'Review and personalize before sending',
      'app.letter.copy':       'Copy',
      'app.letter.edit':       'Edit offer',
      'app.letter.err':        'Please paste the job description (at least 20 characters).',
      'app.letter.err.server': 'Unexpected error.',
      'app.letter.err.network':'Network error. Check your connection.',
      'app.letter.err.ai':     'AI error',
      'app.copied':            'Copied!',
      'app.search.ph':         'Search...',
      'app.score.title':       'CV Score',
      'app.score.loading':     'AI is analyzing your CV…',
      'app.score.before':      'Before AI',
      'app.score.after':       'After AI',
      'app.score.rescore':     'Rescore',
      'app.score.close':       'Close',
      'app.mbn.1':             'Info',
      'app.mbn.2':             'Exp.',
      'app.mbn.3':             'Edu.',
      'app.mbn.4':             'Skills',
      'app.mbn.5':             'Extras',
      'app.mbn.6':             'Preview',
      'app.mbn.more':          'More',
      'app.profiles.saved':    'CV saved',
      'app.profiles.saved.pl': 'CVs saved',
      'app.profiles.empty':    'No CV saved.',
      'app.profiles.empty.cta':'Create your first CV!',
      'app.profiles.nomatch':  'No CV matches',

      /* LANG */
      'lang.label': 'English',
    },

    /* ═══════════════════════════════════════════
       ARABIC (RTL)
    ═══════════════════════════════════════════ */
    ar: {
      /* NAV */
      'nav.interview':   'مقابلة ذكاء اصطناعي',
      'nav.pricing':     'الأسعار',
      'nav.login':       'تسجيل الدخول',
      'nav.create':      'إنشاء سيرتي الذاتية',
      'nav.dashboard':   'مساحتي',
      'nav.generator':   'منشئ السيرة الذاتية',
      'nav.mycvs':       'سيرتي الذاتية',
      'nav.upgrade':     'الترقية إلى Pro',
      'nav.logout':      'تسجيل الخروج',
      'nav.account':     'حسابي',
      'nav.help':        'المساعدة',
      'nav.about':       'عن ExoCV',

      /* HERO */
      'hero.badge':      'محسّن لـ ATS · ذكاء اصطناعي مدمج · مجاني تماماً للبدء',
      'hero.title':      'سيرتك الذاتية الاحترافية،<br/><em>جاهزة في 5 دقائق</em>',
      'hero.sub':        'ExoCV يُنشئ سيرة ذاتية محسّنة لـ ATS بالذكاء الاصطناعي. نقاط فورية، خطاب تغطية مخصص، تتبع طلبات التوظيف، تحضير المقابلة. أول سيرة ذاتية مجانية تماماً.',
      'hero.cta.primary':   'إنشاء سيرتي الذاتية مجاناً',
      'hero.cta.interview': 'التحضير للمقابلة',
      'hero.models.link':   'استعراض القوالب',
      'hero.live.text':     'مستخدم نشط الآن',
      'hero.stat1.lbl':  'قالب ATS',
      'hero.stat2.lbl':  'أدوات ذكاء اصطناعي',
      'hero.stat3.lbl':  'لغات السيرة الذاتية',
      'hero.stat4.lbl':  'للبدء',

      /* AI SECTION */
      'ai.kicker':       'الذكاء الاصطناعي',
      'ai.title':        'الذكاء الاصطناعي يُكيّف سيرتك الذاتية<br/><em>مع كل وظيفة</em>',
      'ai.sub':          'الصق إعلان الوظيفة في الخطوة الأولى. يُحسّن GPT-4o سيرتك الذاتية ويُنشئ خطاب تغطية مخصصاً ويمنحك <strong style="color:var(--purple-lt)">نقاط /100</strong> مع تحليل مفصّل.',
      'ai.item1':        'ملخص مهني محسّن بكلمات مفتاحية من الوظيفة',
      'ai.item2':        'أوصاف الخبرات معاد صياغتها بأفعال نشطة',
      'ai.item3':        'خطاب تغطية مخصص يُنشأ تلقائياً',
      'ai.item4':        'أول تحسين بالذكاء الاصطناعي مجاناً',
      'ai.demo.title':   '⚡ ExoCV AI — جارٍ التحسين...',
      'ai.label.before': 'قبل',
      'ai.label.after':  'بعد — محسّن للوظيفة',
      'ai.demo.before':  'مطور ويب بخبرة 4 سنوات. عمل على عدة مشاريع.',
      'ai.demo.after':   'مطور Full Stack React/Node.js بخبرة 4 سنوات، متخصص في بنية الخدمات المصغرة وواجهات APIs. أنجز 12 مشروعاً بمنهجية Agile، مما قلّص وقت الإطلاق بنسبة 35%.',
      'ai.tag.1':        'تمت إضافة React/Node.js',
      'ai.tag.2':        'مقياس +35%',
      'ai.tag.3':        'دُمج Agile',
      'ai.tag.4':        'كلمات ATS',

      /* INDEX — INTERVIEW MOCK */
      'im.qa.num1':      'السؤال 01',
      'im.qa.num2':      'السؤال 02',
      'im.qa.num3':      'السؤال 03',
      'im.qa.q1':        'اشرح الفرق بين useState وuseReducer. متى تختار أحدهما على الآخر؟',
      'im.qa.a1':        'استخدم useState للحالة البسيطة والمحلية. فضّل useReducer عندما تكون المنطق معقداً مع قيم فرعية متعددة أو انتقالات حالة مترابطة. كما أنه أسهل في الاختبار.',
      'im.qa.type1':     'تقني',
      'im.qa.q2':        'صف موقفاً اضطررت فيه إلى تحسين أداء تطبيق ويب.',
      'im.qa.q3':        'كيف تتعامل مع النزاعات التقنية داخل الفريق؟',
      'im.qa.more':      '+ 7 أسئلة أخرى…',

      /* INDEX — PRICING SECTION */
      'idx.pricing.tag':    'أسعار بسيطة',
      'idx.pricing.title':  'ابدأ <em>مجاناً</em>،<br/>طوّر حين تشاء',
      'idx.free.name':      'مجاني',
      'idx.free.sub':       'للبدء',
      'idx.free.period':    'للأبد',
      'idx.free.f1':        '10 قوالب ATS',
      'idx.free.f2':        'تصدير PDF (1/4 دق)',
      'idx.free.f3':        '1 ذكاء اصطناعي/24 ساعة · رسالة · نقاط',
      'idx.free.cta':       'إنشاء سيرتي',
      'idx.credit.name':    'رصيد ذكاء اصطناعي',
      'idx.credit.sub':     'بدون اشتراك',
      'idx.credit.period':  'لكل رصيد ذكاء اصطناعي',
      'idx.credit.f1':      'تحسين ذكاء اصطناعي كامل',
      'idx.credit.f2':      'خطاب تغطية واحد',
      'idx.credit.f3':      'رصيد قابل للتجميع',
      'idx.credit.cta':     'شراء رصيد',
      'idx.pro.name':       'Pro',
      'idx.pro.sub':        'للمرشحين النشطين',
      'idx.pro.period':     '/ شهر، بدون التزام',
      'idx.pro.badge':      'الأكثر شعبية',
      'idx.pro.save':       '✦ وفّر 29% مع الاشتراك السنوي',
      'idx.pro.f1':         'ذكاء اصطناعي: 15/يوم · cooldown 3 دق',
      'idx.pro.f2':         'سيرة ذاتية + خطابات تغطية',
      'idx.pro.f3':         'PDF 4 دق · 10 قوالب',
      'idx.pro.cta':        'الانتقال إلى Pro',
      'idx.max.name':       'Max',
      'idx.max.sub':        'كل شيء مشمول',
      'idx.max.period':     '/ شهر، بدون التزام',
      'idx.max.f1':         'كل ما في خطة Pro',
      'idx.max.f2':         'مقابلة ذكاء اصطناعي · 15/يوم · 3 دق',
      'idx.max.f3':         'تتبع الطلبات',
      'idx.max.cta':        'الانتقال إلى Max',
      'idx.trust.stripe':   'دفع آمن عبر Lemon Squeezy',
      'idx.trust.nocommit': 'بدون التزام — إلغاء في أي وقت',
      'idx.trust.immediate':'وصول فوري بعد الدفع',

      /* INDEX — CTA SECTION */
      'idx.cta.title':  'هل أنت مستعد لإنشاء سيرة ذاتية<br/><em>تُحدث الفرق</em>؟',
      'idx.cta.sub':    'مجاني للبدء. أول سيرة ذاتية بالذكاء الاصطناعي مشمولة. لا يلزم بطاقة ائتمان.',
      'idx.cta.btn':    'أنشئ سيرتي الآن — مجاناً',

      /* HOW IT WORKS */
      'how.kicker':      'كيف يعمل',
      'how.title':       'سيرتك الذاتية جاهزة<br/><em>في 3 خطوات</em>',
      'how.step1.title': 'أدخل معلوماتك',
      'how.step1.desc':  '6 خطوات موجّهة: المعلومات، الخبرات، التعليم، المهارات، المشاريع. اختر لغة السيرة الذاتية من 5 خيارات. نصائح ATS مدمجة.',
      'how.step2.title': 'اختر قالبك',
      'how.step2.desc':  '10 قوالب معتمدة لـ ATS مع معاينة فورية. خصّص الألوان والخطوط. غيّر القالب دون فقدان بياناتك.',
      'how.step3.title': 'حمّل وقدّم طلبك',
      'how.step3.desc':  'تصدير PDF عالي الجودة بحجم A4. شارك عبر رابط أو واتساب أو لينكدإن. سيرتك الذاتية متزامنة على جميع أجهزتك.',

      /* TEMPLATES */
      'tpl.kicker':      'القوالب',
      'tpl.title':       '10 قوالب ATS<br/><em>صُمِّمت بعناية</em>',
      'tpl.sub':         'كل قالب معتمد لـ ATS، مصمم بشكل احترافي، ومحسّن لاجتياز مرشّحات التوظيف الآلية.',
      'tpl.cta':         'استعراض جميع القوالب',

      /* INTERVIEW SECTION */
      'interview.kicker':      'أدوات البحث عن عمل',
      'interview.title':       'استعد، تقدّم،<br/><em style="color:#a78bfa">تابع طلباتك</em>',
      'interview.sub':         'يُنشئ الذكاء الاصطناعي 10 أسئلة مقابلة مخصصة مع أفضل الإجابات. تابع جميع طلباتك من لوحة تحكم مركزية.',
      'interview.step1.title': 'أضف إعلان الوظيفة',
      'interview.step1.desc':  'المسمى الوظيفي والشركة ووصف الوظيفة. يحلل الذكاء الاصطناعي السياق.',
      'interview.step2.title': 'الذكاء الاصطناعي يُنشئ 10 أسئلة مستهدفة',
      'interview.step2.desc':  'تقنية وسلوكية وخبرة — مُكيَّفة تماماً لهذا المنصب.',
      'interview.step3.title': 'تدرّب مع وضع الممارسة',
      'interview.step3.desc':  'أجب بصوت عالٍ، ثم اكشف الإجابة المثالية للمقارنة.',
      'interview.cta':         'ابدأ التحضير',

      /* PRICING */
      'pricing.kicker':    'الأسعار',
      'pricing.tag':       'الخطط والأسعار',
      'pricing.title':     'ابدأ مجاناً،<br/><em>طوّر حسب احتياجاتك</em>',
      'pricing.sub':       'أول سيرة ذاتية مجانية. انتقل إلى Pro أو Max في أي وقت.',
      'pricing.monthly':   'شهري',
      'pricing.yearly':    'سنوي',
      'pricing.back':      'العودة إلى المُنشئ',
      'pricing.trust1':    'إلغاء في أي وقت',
      'pricing.trust2':    'دفع آمن',
      'pricing.trust3':    'أول سيرة ذاتية مجانية',
      'pricing.plan.free': 'مجاني',
      'pricing.plan.pro':  'Pro',
      'pricing.plan.max':  'Max',
      'pricing.plan.team': 'الفريق',
      'pricing.cta.free':  'ابدأ مجاناً',
      'pricing.cta.pro':   'اختر Pro',
      'pricing.cta.max':   'اختر Max',
      'pricing.cta.team':  'تواصل معنا',
      'pricing.popular':   '⭐ الأكثر شعبية',
      'pricing.save':      'وفّر 20%',
      'pricing.period':    'شهرياً',

      /* TESTIMONIALS */
      'testi.kicker':  'شهادات المستخدمين',
      'testi.title':   'حصلوا على وظيفتهم<br/><em>مع ExoCV</em>',

      /* CTA */
      'cta.title':     'مستعد للحصول على<br/><em>وظيفتك التالية؟</em>',
      'cta.sub':       'انضم لآلاف المرشّحين الذين أنشأوا سيرتهم الذاتية مع ExoCV.',
      'cta.btn':       'إنشاء سيرتي الذاتية مجاناً',
      'cta.trust1':    'أول سيرة ذاتية مجانية',
      'cta.trust2':    'تصدير PDF مشمول',
      'cta.trust3':    'بدون بطاقة بنكية',

      /* FOOTER */
      'footer.tagline':      'أنشئ سيرة ذاتية تجتاز مرشّحات ATS وتُبهر المسؤولين عن التوظيف.',
      'footer.col.product':  'المنتج',
      'footer.col.plans':    'الخطط',
      'footer.col.pricing':  'الاشتراك',
      'footer.col.help':     'المساعدة',
      'footer.link.create':  'إنشاء سيرة ذاتية',
      'footer.link.score':   'نقاط السيرة الذاتية بالذكاء الاصطناعي',
      'footer.link.cover':   'خطاب التغطية',
      'footer.link.interview': 'تحضير المقابلة',
      'footer.link.tracking': 'تتبع الطلبات',
      'footer.link.tracker': 'تتبع الطلبات',
      'footer.link.dashboard': 'لوحتي',
      'footer.link.free':    'مجاني',
      'footer.link.credit':  'رصيد ذكاء اصطناعي — $2',
      'footer.link.pro':     'Pro — $7/شهر',
      'footer.link.max':     'Max — $12/شهر',
      'footer.link.compare': 'مقارنة الخطط',
      'footer.link.about':   'عن ExoCV',
      'footer.link.support': 'الدعم',
      'footer.link.tos':     'الشروط والأحكام',
      'footer.link.privacy': 'الخصوصية',
      'footer.copy':         '© 2026 ExoCV. جميع الحقوق محفوظة.',

      /* AUTH */
      'auth.tab.login':       'تسجيل الدخول',
      'auth.tab.register':    'إنشاء حساب',
      'auth.login.title':     'أهلاً بعودتك 👋',
      'auth.login.sub':       'سجّل الدخول للوصول إلى سيرتك الذاتية.',
      'auth.register.title':  'إنشاء حساب',
      'auth.register.sub':    'مجاني للبدء — لا بطاقة بنكية مطلوبة.',
      'auth.label.name':      'الاسم الأول',
      'auth.label.email':     'البريد الإلكتروني',
      'auth.label.password':  'كلمة المرور',
      'auth.label.confirm':   'تأكيد كلمة المرور',
      'auth.forgot':          'نسيت كلمة المرور؟',
      'auth.btn.login':       'تسجيل الدخول',
      'auth.btn.register':    'إنشاء حسابي',
      'auth.google.login':    'المتابعة مع Google',
      'auth.google.register': 'التسجيل مع Google',
      'auth.tos.text':        'أوافق على',
      'auth.tos.link':        'الشروط والأحكام',
      'auth.switch.login':    'لديك حساب بالفعل؟',
      'auth.switch.signin':   'تسجيل الدخول',
      'auth.switch.register': 'ليس لديك حساب؟',
      'auth.switch.signup':   'إنشاء حساب',
      'auth.verify.title':    'تحقق من بريدك الإلكتروني',
      'auth.verify.sub':      'تم إرسال رابط التأكيد إلى بريدك الإلكتروني.',
      'auth.resend':          'إعادة إرسال البريد',
      'auth.back':            '← العودة إلى الرئيسية',
      'auth.left.tag':        'مجاني للبدء',
      'auth.left.title':      'سيرتك الذاتية الاحترافية،<br/><em>في دقائق</em>',
      'auth.left.sub':        'أنشئ سيرة ذاتية محسّنة لـ ATS، وأنشئ خطاب تغطية مخصصاً، واحصل على الوظيفة التي تستحقها.',
      'auth.perk1':           '10 قوالب معتمدة لـ ATS',
      'auth.perk2':           'نقاط ذكاء اصطناعي + خطاب تغطية',
      'auth.perk3':           'تصدير PDF عالي الجودة',
      'auth.perk4':           'أول سيرة ذاتية مجانية 100%',

      /* SUPPORT */
      'support.title':         'كيف يمكننا<br/><em>مساعدتك؟</em>',
      'support.badge':         'الدعم · وقت الاستجابة < 24 ساعة',
      'support.sub':           'اعثر بسرعة على إجابة أو تواصل مع فريقنا.',
      'support.search.ph':     'البحث في المساعدة...',
      'support.status':        'جميع الأنظمة تعمل بشكل طبيعي',
      'support.cat1.name':     'إنشاء سيرة ذاتية',
      'support.cat2.name':     'القوالب والتصميم',
      'support.cat3.name':     'التصدير والمشاركة',
      'support.cat4.name':     'الحساب والاشتراك',
      'support.cat5.name':     'الذكاء الاصطناعي ونقاط ATS',
      'support.cat6.name':     'المقابلات والطلبات',
      'support.faq.title':     'الأسئلة الشائعة',
      'support.contact.title': 'تواصل معنا',
      'support.form.title':    'إرسال رسالة',
      'support.form.sub':      'يستجيب فريقنا في أقل من 24 ساعة.',
      'support.form.name':     'الاسم الأول',
      'support.form.email':    'البريد الإلكتروني',
      'support.form.subject':  'الموضوع',
      'support.form.msg':      'رسالتك',
      'support.form.submit':   'إرسال الرسالة',
      'support.form.note':     'رد خلال 24 ساعة',

      /* ABOUT */
      'about.eyebrow':         'عن ExoCV',
      'about.hero.title':      'إعادة الكفاءة إلى<br><em>مركز التوظيف</em>',
      'about.hero.sub':        'وُلدت ExoCV من قناعة بسيطة: كل مرشّح يستحق نفس الأدوات التي يمتلكها المحترفون في كبرى الشركات.',
      'about.hero.cta':        'إنشاء سيرتي الذاتية مجاناً',
      'about.stat1.lbl':       'سيرة ذاتية مُنشأة',
      'about.stat2.lbl':       'قالب احترافي',
      'about.stat3.lbl':       'لغات مدعومة',
      'about.stat4.lbl':       'نسبة اجتياز ATS',
      'about.mission.label':   'مهمتنا',
      'about.mission.title':   'سوق العمل تغيّر.<br>وكذلك <em>أدواتنا</em>.',
      'about.values.label':    'قيمنا',
      'about.values.title':    'ما يوجّهنا<br>كل <em>يوم</em>',
      'about.tech.label':      'تقنيتنا',
      'about.tech.title':      'مبني على<br>أفضل <em>الأسس</em>',
      'about.history.label':   'مسيرتنا',
      'about.history.title':   'من فكرة إلى<br>منتج <em>متكامل</em>',
      'about.cta.title':       'مستعد لتحويل<br>مسيرتك المهنية؟',
      'about.cta.sub':         'انضم لآلاف المرشّحين الذين أنشأوا سيرة ذاتية تجتاز مرشّحات ATS.',
      'about.cta.btn1':        'إنشاء سيرتي الذاتية — مجاناً',
      'about.cta.btn2':        'عرض الخطط',

      /* ABOUT — mission body */
      'about.mission.p1':      'يستقبل المسؤولون عن التوظيف ما معدله 250 طلباً لكل منصب. ترفض أنظمة ATS 75% منها قبل أن يقرأها أي إنسان. ليس لأن المرشّحين يفتقرون للكفاءة — بل لأنهم يفتقرون للأدوات.',
      'about.mission.p2':      'بُنيت ExoCV لسدّ هذه الفجوة. بفضل الذكاء الاصطناعي، نحوّل تجاربك إلى سيرة ذاتية منظّمة ومُحسَّنة لأنظمة ATS، مُكيَّفة مع الوظيفة التي تستهدفها. في دقائق لا ساعات.',
      'about.mission.p3':      'مهمتنا: جعل ما كان حكراً على المرشّحين الأكثر دعماً متاحاً للجميع.',

      /* ABOUT — values */
      'about.val1.title':      'الذكاء الاصطناعي في خدمة الإنسان',
      'about.val1.desc':       'لا نستخدم الذكاء الاصطناعي ليحلّ محلّ صوتك — بل ليُضخّمه. كل اقتراح وكل إعادة صياغة تبقى ملكك، لكنها أفضل.',
      'about.val2.title':      'خصوصية مطلقة',
      'about.val2.desc':       'بياناتك ملك لك. لا نبيعها ولا نشاركها ولا نستخدمها لتدريب النماذج دون موافقتك الصريحة.',
      'about.val3.title':      'إمكانية الوصول أولاً',
      'about.val3.desc':       'لا ينبغي أن تكلّف السيرة الذاتية الاحترافية ثروة. خطتنا المجانية مصمّمة لكي يبدأ الجميع — دون بطاقة بنكية، دون تأخير.',
      'about.val4.title':      'التميّز التقني',
      'about.val4.desc':       'قوالب صمّمها مصمّمون محترفون، مُحسَّنة لمحلّلات ATS، واختُبرت على آلاف الطلبات الحقيقية. كل تفصيل له هدفه.',
      'about.val5.title':      'تمحوّر حول المرشّح',
      'about.val5.desc':       'كل قرار في المنتج يُتّخذ بشخص واحد في الذهن: أنت، وأنت تُعدّ طلبك ليلة الأحد قبل مقابلة يوم الاثنين.',
      'about.val6.title':      'تحسين مستمر',
      'about.val6.desc':       'تتطوّر ExoCV كل أسبوع. قوالب جديدة، لغات جديدة، ميزات ذكاء اصطناعي جديدة — بتوجيه من ملاحظات مجتمعنا.',

      /* ABOUT — tech */
      'about.tech.body':       'تعتمد ExoCV على مجموعة تقنيات حديثة، مصمّمة للأداء والأمان وقابلية التوسّع.',
      'about.tech1.tag':       'ذكاء اصطناعي',
      'about.tech1.sub':       'تحسين المحتوى، كتابة خطابات التغطية، التحضير للمقابلات، تقييم ATS.',
      'about.tech2.tag':       'الخلفية',
      'about.tech2.sub':       'بنية REST آمنة، مصادقة JWT، تحديد معدل الطلبات، الحماية من الحقن.',
      'about.tech3.tag':       'التصيير',
      'about.tech3.sub':       'تصدير PDF عالي الجودة عبر Chromium بلا واجهة — تطبع القوالب تماماً كما تظهر.',
      'about.tech4.tag':       'الدفع',
      'about.tech4.sub':       'معاملات آمنة، إدارة اشتراكات، فوترة تلقائية في أكثر من 200 دولة.',

      /* ABOUT — timeline */
      'about.tl1.year':        '2024 — البداية',
      'about.tl1.event':       'إحباط وفكرة',
      'about.tl1.desc':        'كل شيء بدأ بملاحظة: أدوات السيرة الذاتية الموجودة إما عامة جداً، أو باهظة الثمن، أو تجهل واقع أنظمة ATS. وُلدت ExoCV من إرادة الارتقاء بها.',
      'about.tl2.year':        '2025 — الإطلاق',
      'about.tl2.event':       'أول سيرة ذاتية تُنشئها الذكاء الاصطناعي',
      'about.tl2.desc':        'إطلاق المنصة بـ 5 قوالب، وتكامل GPT-4o mini، وتصدير PDF. أول المستخدمين أنشأوا سيرتهم في أقل من 10 دقائق.',
      'about.tl3.year':        '2025 — النمو',
      'about.tl3.event':       '10 قوالب، 5 لغات، خطط مدفوعة',
      'about.tl3.desc':        'أضفنا تقييم ATS، وخطاب التغطية بالذكاء الاصطناعي، وتتبّع الطلبات، والتحضير للمقابلات، ونظام اشتراكات متكامل مع Lemon Squeezy.',
      'about.tl4.year':        '2026 — اليوم',
      'about.tl4.event':       '50,000 سيرة ذاتية ونموّ مستمر',
      'about.tl4.desc':        'تواصل ExoCV التطوّر مع مجتمعها. ميزات ذكاء اصطناعي جديدة، تحسينات للقوالب، دعم متعدد اللغات موسَّع — الأفضل لا يزال قادماً.',

      /* INTERVIEW PAGE */
      'interview.nav.mycv':     'سيرتي الذاتية',
      'interviewpage.title':    'استعد لمقابلتك<br/>مع <em>الذكاء الاصطناعي</em>',
      'interviewpage.sub':      'أدخل المسمى الوظيفي والشركة — يُنشئ الذكاء الاصطناعي 10 أسئلة مخصصة مع أفضل الإجابات.',
      'interviewpage.badge':    '10 أسئلة مُنشأة · إجابات مفصّلة · مجاني',
      'interviewpage.form.job': 'المنصب المطلوب',
      'interviewpage.form.co':  'الشركة',
      'interviewpage.form.jd':  'وصف الوظيفة (اختياري)',
      'interviewpage.generate': 'توليد الأسئلة',
      'interviewpage.sessions': 'جلساتي',
      'interviewpage.copy':     'نسخ الكل',
      'interviewpage.delete':   'حذف',
      'interviewpage.q.prefix': 'السؤال',

      /* 404 */
      '404.title': 'الصفحة غير موجودة',
      '404.sub':   'الصفحة التي تبحث عنها غير موجودة أو تم نقلها. لا داعي للقلق — سيرتك الذاتية في انتظارك.',
      '404.home':  'العودة إلى الرئيسية',
      '404.cv':    'إنشاء سيرتي الذاتية',

      /* RESET */
      'reset.title':   'إعادة تعيين كلمة المرور',
      'reset.sub':     'أدخل بريدك الإلكتروني لاستقبال رابط إعادة التعيين.',
      'reset.label':   'البريد الإلكتروني',
      'reset.btn':     'إرسال الرابط',
      'reset.back':    'العودة إلى تسجيل الدخول',

      /* LEGAL */
      'legal.title':   'شروط الاستخدام',
      'legal.privacy': 'سياسة الخصوصية',

      /* PRICING PAGE — plans, FAQ, trust */
      'plan.popular':        '⭐ الأكثر شعبية',
      'plan.free.name':      'مجاني',
      'plan.free.sub':       'للبدء',
      'plan.free.period':    'للأبد',
      'plan.free.desc':      'أنشئ سيرتك الذاتية وصدّرها إلى PDF مع 1 ذكاء اصطناعي/24 ساعة (تحسين، رسالة، نقاط).',
      'plan.free.f1':        '10 قوالب ATS + مزامنة سحابية',
      'plan.free.f2.html':   'تصدير PDF <em>(مرة كل 4 دقائق)</em>',
      'plan.free.f3.html':   '<strong>1 تحسين · رسالة · نقاط / 24 ساعة</strong>',
      'plan.free.f4':        'ذكاء اصطناعي غير محدود',
      'plan.free.f5':        'مقابلة · تتبع الطلبات',
      'plan.free.cta':       'إنشاء سيرتي الذاتية',
      'plan.credit.name':    'رصيد ذكاء اصطناعي',
      'plan.credit.sub':     'الدفع عند الاستخدام',
      'plan.credit.period':  'لكل رصيد',
      'plan.credit.note':    'بدون اشتراك',
      'plan.credit.desc':    'رصيد واحد = تحسين ذكاء اصطناعي واحد أو خطاب تغطية واحد. قابل للتراكم.',
      'plan.credit.f1':      'تحسين ذكاء اصطناعي كامل',
      'plan.credit.f2':      'خطاب تغطية واحد',
      'plan.credit.f3':      'أرصدة قابلة للتراكم',
      'plan.credit.f4':      'ذكاء اصطناعي مستمر',
      'plan.credit.f5':      'مقابلة · تتبع الطلبات',
      'plan.credit.cta':     'شراء رصيد — $2',
      'plan.pro.sub':        'للمتقدمين النشطين',
      'plan.period.nocommit':'/ شهر، بدون التزام',
      'plan.period.mo':      '/ شهر',
      'plan.note.pro.yr':    'يُفوتر 59$/سنة (-29%)',
      'plan.note.max.yr':    'يُفوتر 102$/سنة (-29%)',
      'plan.pro.desc':       'الذكاء الاصطناعي متاح دائماً لتحسين جميع سيرك الذاتية ورسائلك.',
      'plan.pro.f1.html':    'ذكاء اصطناعي: <strong>15/يوم · cooldown 3 دق</strong>',
      'plan.pro.f2':         'تحسين السيرة الذاتية + خطاب التغطية',
      'plan.pro.f3':         'نقاط السيرة الذاتية قبل/بعد',
      'plan.pro.f4':         'PDF 4 دق · 10 قوالب',
      'plan.pro.f5':         'مقابلة ذكاء اصطناعي · تتبع الطلبات',
      'plan.pro.cta':        'الترقية إلى Pro',
      'plan.pro.manage':     'إدارة الاشتراك',
      'plan.pro.upgrade':    'الترقية إلى Max',
      'plan.max.sub':        'كل شيء مشمول',
      'plan.max.desc':       'جميع الميزات: ذكاء اصطناعي، تحضير مقابلة، تتبع طلبات وإحصائيات.',
      'plan.max.f1':         'كل ما في خطة Pro',
      'plan.max.f2.html':    '<strong>تحضير مقابلة بالذكاء الاصطناعي</strong>',
      'plan.max.f3.html':    '<strong>تتبع الطلبات</strong>',
      'plan.max.f4':         'إحصائيات ولوحة تحكم',
      'plan.max.f5':         'ذكاء اصطناعي كل 5 دقائق',
      'plan.max.cta':        'الترقية إلى Max',
      'plan.max.manage':     'إدارة الاشتراك',
      'faq.title':           'الأسئلة الشائعة',
      'faq.q1':              'هل هو مجاني حقاً للبدء؟',
      'faq.a1':              'نعم، بدون بطاقة بنكية. تنشئ سيرة ذاتية كاملة وتختار قالباً وتحمّله بصيغة PDF. تحسين ذكاء اصطناعي 1 + رسالة 1 + نقاط 1 مجاناً كل 24 ساعة.',
      'faq.q2':              'هل يمكنني إلغاء اشتراكي؟',
      'faq.a2':              'نعم، في أي وقت من لوحة التحكم ← إدارة الاشتراك. يسري الإلغاء في نهاية الفترة المدفوعة. لا غرامات ولا أسئلة.',
      'faq.q3':              'هل بيانات الدفع الخاصة بي آمنة؟',
      'faq.a3':              '100%. تُعالَج المدفوعات عبر Lemon Squeezy — مزوّد دفع معتمد PCI-DSS. لا ترى ExoCV أبداً بياناتك البنكية.',
      'faq.q4':              'ما الفرق بين الخطط؟',
      'faq.a4':              'مجاني: تحسين ذكاء اصطناعي واحد، تصدير PDF. رصيد $2: شراء توليد إضافي. Pro $7/شهر: 15 توليداً/يوم، PDF غير محدود. Max $12/شهر: كل شيء في Pro + مقابلة وتتبع طلبات وإحصائيات.',
      'trust.ssl':           'دفع آمن SSL',
      'trust.gdpr':          'بيانات محمية RGPD',
      'trust.cancel':        'إلغاء في أي وقت',
      'trust.support':       'دعم متاح 24 ساعة',

      /* INTERVIEW PAGE */
      'itv.unverified.title':    'تحقق من بريدك الإلكتروني',
      'itv.unverified.sub':      'أكّد عنوان بريدك الإلكتروني لاستخدام تحضير المقابلة بالذكاء الاصطناعي. تحقق من صندوق الوارد.',
      'itv.unverified.back':     '← العودة إلى السيرة الذاتية',
      'itv.tab.prep':            'تحضير مقابلتي',
      'itv.tab.apps':            'طلباتي',
      'itv.sessions.title':      'جلسات مقابلتي',
      'itv.eyebrow':             'تحضير ذكاء اصطناعي · مقابلة',
      'itv.hero.title.html':     'احصل على الوظيفة<br>بـ<em>الإجابات الصحيحة</em>',
      'itv.hero.sub':            'يُنشئ الذكاء الاصطناعي 10 أسئلة مستهدفة لمنصبك — تقنية وسلوكية وخبرة — مع نصائح خبير موارد بشرية.',
      'itv.upgrade.title':       'ميزة Max',
      'itv.upgrade.msg':         'تحضير مقابلة الذكاء الاصطناعي وتتبع الطلبات حصريان لخطة Max ($12/شهر).',
      'itv.upgrade.cta':         'الترقية إلى Max',
      'itv.form.job.label':      'المسمى الوظيفي',
      'itv.form.company.label':  'الشركة',
      'itv.form.company.opt':    'اختياري',
      'itv.form.jd.label':       'إعلان الوظيفة',
      'itv.form.jd.opt':         'اختياري · لأسئلة أكثر دقة',
      'itv.form.note.html':      '<strong>10 أسئلة</strong> · تقنية · سلوكية · خبرة · إجابات موجّهة',
      'itv.form.cta':            'توليد أسئلتي',
      'itv.form.job.ph':         'مثال: مطور Full Stack',
      'itv.form.company.ph':     'مثال: Google، ناشئة...',
      'itv.form.jd.ph':          'الصق هنا نص إعلان الوظيفة...',
      'itv.results.title':       'أسئلة المقابلة',
      'itv.results.for':         'لـ',
      'itv.results.generic':     'مخصصة لهذا المنصب',
      'itv.results.expand':      'فتح الكل',
      'itv.results.regen':       'إعادة التوليد',
      'itv.export.lbl':          'تصدير 10 أسئلة وإجابات كنص',
      'itv.export.copy':         'نسخ الكل',
      'apps.stat.total':         'المجموع',
      'apps.stat.waiting':       'في الانتظار',
      'apps.stat.interviews':    'مقابلات',
      'apps.stat.accepted':      'مقبولة',
      'apps.filter.all':         'الكل',
      'apps.filter.waiting':     'في الانتظار',
      'apps.filter.scheduled':   'مقابلة مجدولة',
      'apps.filter.done':        'مقابلة منتهية',
      'apps.filter.offer':       'عرض مستلم',
      'apps.filter.accepted':    'مقبول',
      'apps.filter.rejected':    'مرفوض',
      'apps.btn.add':            'إضافة',
      'modal.title.new':         'طلب جديد',
      'modal.section.info':      'معلومات الوظيفة',
      'modal.job.label':         'المسمى الوظيفي',
      'modal.company.label':     'الشركة',
      'modal.platform.label':    'المنصة',
      'modal.status.label':      'الحالة',
      'modal.opt.company.direct':'موقع الشركة',
      'modal.opt.referral':      'توصية',
      'modal.opt.other':         'أخرى',
      'modal.opt.waiting':       'في الانتظار',
      'modal.opt.scheduled':     'مقابلة مجدولة',
      'modal.opt.done':          'مقابلة منتهية',
      'modal.opt.offer':         'عرض مستلم',
      'modal.opt.accepted':      'مقبول ✓',
      'modal.opt.rejected':      'مرفوض ✗',
      'modal.opt.abandoned':     'متروك',
      'modal.location.label':    'الموقع',
      'modal.salary.label':      'الراتب المتوقع',
      'modal.url.label':         'رابط الوظيفة',
      'modal.section.dates':     'التواريخ',
      'modal.applied.label':     'تاريخ التقديم',
      'modal.followup.label':    'تاريخ المتابعة',
      'modal.section.contact.html': 'تواصل مع المسؤول',
      'modal.contact.name':      'اسم المسؤول',
      'modal.contact.email':     'بريد المسؤول',
      'modal.section.notes':     'ملاحظات',
      'modal.notes.ph':          'ملاحظات، تغذية راجعة من المقابلة، الخطوات التالية...',
      'modal.btn.cancel':        'إلغاء',
      'modal.btn.save':          'حفظ',
      'modal.btn.saving':        'جارٍ الحفظ…',
      'del.title':               'حذف هذا الطلب؟',
      'del.sub':                 'هذا الإجراء لا رجعة فيه. سيُحذف الطلب نهائياً من متابعتك.',
      'del.cancel':              'إلغاء',
      'del.confirm':             'حذف',

      /* DASHBOARD */
      'dash.breadcrumb':         'حسابي',
      'dash.back':               '← المُنشئ',
      'dash.signout':            'تسجيل الخروج',
      'dash.kicker':             'لوحة التحكم',
      'dash.title':              'حسابي',
      'dash.loading':            'جارٍ التحميل...',
      'dash.plan.label':         'الخطة الحالية',
      'dash.plan.free':          'مجاني',
      'dash.plan.free.desc':     '1 ذكاء اصطناعي/24 ساعة · +$2/رصيد',
      'dash.member.label':       'عضو منذ',
      'dash.member.sub':         'تاريخ التسجيل',
      'dash.ai.label':           'استخدامات الذكاء الاصطناعي',
      'dash.ai.sub.free':        '1/24 ساعة لكل إجراء',
      'dash.quota.title':        'حصة الذكاء الاصطناعي',
      'dash.quota.improve':      'تحسين · رسالة · نقاط',
      'dash.quota.free.included':'1/24 ساعة مجاني · +$2',
      'dash.quota.used':         '0 مستخدم',
      'dash.quota.itv':          'مقابلة الذكاء الاصطناعي',
      'dash.quota.itv.rate':     '15 / يوم · 1 / 3 دقائق',
      'dash.quota.itv.used':     '0 مستخدم اليوم',
      'dash.apps.title':         'تتبع الطلبات',
      'dash.apps.seeall':        'عرض الكل',
      'dash.apps.empty':         'لا توجد طلبات بعد',
      'dash.apps.empty.sub.html': 'ابدأ بتتبع طلباتك من صفحة <a href="interview-prep.html" style="color:var(--purple-lt)">المقابلة</a>.',
      'dash.apps.total':         'المجموع',
      'dash.apps.interviews':    'مقابلات',
      'dash.apps.offers':        'عروض مستلمة',
      'dash.apps.accepted':      'مقبولة',
      'dash.funnel.title':       'قمع التحويل',
      'dash.rate.interview':     'معدل المقابلات:',
      'dash.rate.offer':         'معدل العروض:',
      'dash.rate.accept':        'معدل القبول:',
      'dash.loading.text':       'جارٍ التحميل…',
      'dash.sub.title':          'الاشتراك',
      'dash.sub.upgrade.title':  'الترقية إلى Pro أو Max',
      'dash.sub.upgrade.sub':    'ذكاء اصطناعي مستمر، خطابات تغطية، تحضير مقابلة وتتبع طلبات.',

      /* RESET PASSWORD (extended) */
      'reset.forgot.title':  'نسيت كلمة المرور',
      'reset.forgot.sub':    'أدخل عنوان بريدك الإلكتروني. ستتلقى رابطاً لإعادة تعيين كلمة مرورك.',
      'reset.email.label':   'البريد الإلكتروني',
      'reset.email.ph':      'أنت@مثال.com',
      'reset.btn.send':      'إرسال الرابط',
      'reset.back.login':    '← العودة إلى تسجيل الدخول',
      'reset.sent.title':    'تم إرسال البريد',
      'reset.sent.sub':      'إذا كان هناك حساب بهذا العنوان، ستتلقى رابط إعادة التعيين خلال دقائق. تحقق أيضاً من البريد العشوائي.',
      'reset.new.title':     'كلمة مرور جديدة',
      'reset.new.sub':       'اختر كلمة مرور آمنة من 8 أحرف على الأقل.',
      'reset.newpwd.label':  'كلمة المرور الجديدة',
      'reset.newpwd.ph':     '8 أحرف على الأقل',
      'reset.confirm.label': 'تأكيد كلمة المرور',
      'reset.btn.reset':     'إعادة تعيين كلمة المرور',
      'reset.success.title': 'تم تحديث كلمة المرور',
      'reset.success.sub':   'تم إعادة تعيين كلمة مرورك بنجاح. يمكنك الآن تسجيل الدخول.',
      'reset.success.cta':   '→ تسجيل الدخول',
      'reset.error.title':   'رابط غير صالح',
      'reset.error.sub':     'هذا الرابط غير صالح أو منتهي الصلاحية (مدة الصلاحية: ساعة واحدة). اطلب رابطاً جديداً.',
      'reset.error.cta':     '→ طلب رابط جديد',
      'reset.topbar.back':   'تسجيل الدخول',

      /* MODAL PLACEHOLDERS */
      'modal.job.ph':          'مثال: مطور Full Stack',
      'modal.company.ph':      'مثال: Google، ناشئة...',
      'modal.location.ph':     'باريس، ليون، عن بُعد...',
      'modal.salary.ph':       'مثال: 45-55k€/سنة',
      'modal.url.ph':          'https://...',
      'modal.contact.name.ph': 'اسم المسؤول',
      'modal.contact.email.ph':'مسؤول@شركة.com',

      /* DASHBOARD — password section */
      'dash.pwd.title':        'تغيير كلمة المرور',
      'dash.pwd.current':      'كلمة المرور الحالية',
      'dash.pwd.new':          'كلمة المرور الجديدة',
      'dash.pwd.confirm':      'تأكيد كلمة المرور الجديدة',
      'dash.pwd.btn':          'تحديث كلمة المرور',
      'dash.pwd.ph.current':   '••••••••',
      'dash.pwd.ph.new':       '8 أحرف على الأقل',
      'dash.pwd.ph.confirm':   '••••••••',

      /* DASHBOARD — notifications */
      'dash.notif.title':      'إشعارات البريد الإلكتروني',
      'dash.notif.cv.title':   'تذكير بالسيرة الذاتية غير المكتملة',
      'dash.notif.cv.desc':    'بعد 3 أيام بدون نشاط على سيرة ذاتية',
      'dash.notif.ats.title':  'نصائح ATS أسبوعية',
      'dash.notif.ats.desc':   'نصيحة أسبوعية لتحسين سيرتك الذاتية',
      'dash.notif.plan.title': 'انتهاء الاشتراك',
      'dash.notif.plan.desc':  'تنبيه قبل انتهاء Premium',
      'dash.notif.feat.title': 'ميزات جديدة',
      'dash.notif.feat.desc':  'تحديثات وتحسينات ExoCV',

      /* DASHBOARD — danger zone */
      'dash.danger.title':     'المنطقة الخطرة',
      'dash.danger.desc.html': 'حذف الحساب <strong>لا رجعة فيه</strong>. ستُحذف جميع بياناتك والسير الذاتية المتزامنة على السحابة نهائياً.',
      'dash.danger.btn':       'حذف حسابي',

      /* DASHBOARD — subscription section */
      'dash.sub.viewplans':    'عرض الخطط',
      'dash.sub.manage':       'إدارة الاشتراك',

      /* LEGAL nav */
      'legal.nav.tos':       'شروط الاستخدام',
      'legal.nav.privacy':   'سياسة الخصوصية',
      'legal.nav.cookies':   'ملفات تعريف الارتباط',
      'legal.back':          'رجوع',

      /* DASHBOARD — JS-generated quota strings */
      'dash.ai.limit.max':    '1 / 5 دقائق (Max)',
      'dash.ai.limit.pro':    '15/يوم · 3 دقائق (Pro)',
      'dash.quota.unlimited': 'غير محدود',
      'dash.quota.used.lbl':  'مستخدم',
      'dash.quota.today.lbl': 'مستخدم اليوم',

      /* DASHBOARD — JS-generated plan descriptions */
      'dash.plan.max.desc':   'PDF 4 دق · ذكاء اصطناعي 5 دق · مقابلة · تتبع',
      'dash.plan.pro.desc':   'PDF 4 دق · 15 ذكاء اصطناعي/يوم · 3 دق',
      'dash.plan.max.active': '✦ خطة Max نشطة',
      'dash.plan.pro.active': '✦ خطة Pro نشطة',
      'dash.plan.max.sub.desc':'PDF كل 4 دقائق، ذكاء اصطناعي كل 5 دقائق، مقابلة وتتبع مشمولة.',
      'dash.plan.pro.sub.desc':'PDF كل 4 دقائق، 15 ذكاء اصطناعي/يوم، cooldown 3 دقائق.',
      'dash.quota.itv.free':  'متاح مع خطة Max',

      /* APP BUILDER */
      'app.workspace':         'مساحة العمل',
      'app.mycvs':             'سيرتي الذاتية',
      'app.new':               'جديد',
      'app.localdata':         'البيانات محفوظة محلياً',
      'app.activecv':          'السيرة النشطة',
      'app.prep':              'التحضير للمقابلة',
      'app.account':           'الحساب',
      'app.theme':             'المظهر',
      'app.legal':             'الشروط · الخصوصية',
      'app.copy':              'نسخ',
      'app.export.json':       'تصدير JSON',
      'app.export.json.title': 'تصدير السيرة بصيغة JSON',
      'app.import.json':       'استيراد JSON',
      'app.import.json.title': 'استيراد السيرة من JSON',
      'app.cleardata':         'حذف بياناتي',
      'app.letter.title':      'خطاب تحفيزي بالذكاء الاصطناعي',
      'app.letter.desc':       'وصف الوظيفة',
      'app.letter.ph':         'الصق نص إعلان الوظيفة كاملاً هنا (المسمى، المهام، الملف…). كلما كان أدق، كانت الرسالة أفضل.',
      'app.letter.lang':       'اللغة',
      'app.letter.gen':        'توليد',
      'app.letter.quota.title':'تم استنفاد الحصة المجانية',
      'app.letter.quota.msg':  'انتقل إلى <a href="pricing.html" style="color:#e8b84b">Premium</a> لتوليد رسائل غير محدودة.',
      'app.letter.review':     'راجع وخصص قبل الإرسال',
      'app.letter.copy':       'نسخ',
      'app.letter.edit':       'تعديل العرض',
      'app.letter.err':        'يرجى لصق نص العرض الوظيفي (20 حرفاً على الأقل).',
      'app.letter.err.server': 'خطأ غير متوقع.',
      'app.letter.err.network':'خطأ في الشبكة. تحقق من اتصالك.',
      'app.letter.err.ai':     'خطأ في الذكاء الاصطناعي',
      'app.copied':            '!تم النسخ',
      'app.search.ph':         '...ابحث',
      'app.score.title':       'نقاط سيرتك الذاتية',
      'app.score.loading':     'يحلل الذكاء الاصطناعي سيرتك…',
      'app.score.before':      'قبل الذكاء الاصطناعي',
      'app.score.after':       'بعد الذكاء الاصطناعي',
      'app.score.rescore':     'إعادة التقييم',
      'app.score.close':       'إغلاق',
      'app.mbn.1':             'معلومات',
      'app.mbn.2':             'خبرة',
      'app.mbn.3':             'تعليم',
      'app.mbn.4':             'مهارات',
      'app.mbn.5':             'إضافات',
      'app.mbn.6':             'معاينة',
      'app.mbn.more':          'المزيد',
      'app.profiles.saved':    'سيرة ذاتية محفوظة',
      'app.profiles.saved.pl': 'سير ذاتية محفوظة',
      'app.profiles.empty':    'لا توجد سيرة ذاتية محفوظة.',
      'app.profiles.empty.cta':'أنشئ سيرتك الأولى!',
      'app.profiles.nomatch':  'لا يوجد CV يطابق',

      /* LANG */
      'lang.label': 'العربية',
    }
  };

  /* ─── LANGUAGE DETECTION ────────────────────────────── */
  var SUPPORTED = ['fr', 'en', 'ar'];
  var STORAGE_KEY = 'exocv-lang';

  function detectLang() {
    // 1. localStorage
    var stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED.indexOf(stored) !== -1) return stored;
    // 2. browser language
    var nav = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    if (nav.startsWith('fr')) return 'fr';
    if (nav.startsWith('ar')) return 'ar';
    // 3. default: English
    return 'en';
  }

  var _lang = detectLang();

  /* ─── PUBLIC API ─────────────────────────────────────── */
  function t(key) {
    var d = DICT[_lang] || DICT['en'];
    if (d[key] !== undefined) return d[key];
    // fallback to English
    var en = DICT['en'];
    if (en[key] !== undefined) return en[key];
    return key;
  }

  function get() { return _lang; }

  function set(lang) {
    if (SUPPORTED.indexOf(lang) === -1) return;
    _lang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    // Always sync UI lang key so ai-cv-builder.html picks it up even when set from index.html
    localStorage.setItem('exocv-ui-lang', lang);
    applyAll();
    // Sync CV-builder UI language (js/i18n.js globals) when present on ai-cv-builder.html
    if (typeof applyUILang === 'function') {
      if (typeof uiLang !== 'undefined') uiLang = lang;
      window.uiLang = lang;
      applyUILang();
      // Refresh dynamic cards
      if (typeof refreshDynamicCards === 'function') refreshDynamicCards();
      if (typeof renderColorPalette === 'function') { renderColorPalette(); renderFontPicker(); }
    }
    // Re-render header auth menu with translated strings
    if (typeof initHeaderAuth === 'function') initHeaderAuth();
    // Notifier le widget support du changement de langue
    window.dispatchEvent(new CustomEvent('exocv-lang-change', { detail: { lang: lang } }));
  }

  /* ─── DOM APPLICATION ───────────────────────────────── */
  function applyAll() {
    var lang = _lang;
    var dict = DICT[lang] || DICT['en'];

    // RTL
    var isRTL = (lang === 'ar');
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', isRTL ? 'rtl' : 'ltr');

    // data-i18n — set textContent
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      var val = dict[key] !== undefined ? dict[key] : (DICT['en'][key] || '');
      if (val) els[i].textContent = val;
    }

    // data-i18n-html — set innerHTML (allows <em>, <br>, <strong>)
    var htmlEls = document.querySelectorAll('[data-i18n-html]');
    for (var j = 0; j < htmlEls.length; j++) {
      var hkey = htmlEls[j].getAttribute('data-i18n-html');
      var hval = dict[hkey] !== undefined ? dict[hkey] : (DICT['en'][hkey] || '');
      if (hval) htmlEls[j].innerHTML = hval;
    }

    // data-i18n-placeholder — set placeholder attribute
    var phEls = document.querySelectorAll('[data-i18n-placeholder]');
    for (var k = 0; k < phEls.length; k++) {
      var pkey = phEls[k].getAttribute('data-i18n-placeholder');
      var pval = dict[pkey] !== undefined ? dict[pkey] : (DICT['en'][pkey] || '');
      if (pval) phEls[k].setAttribute('placeholder', pval);
    }

    // data-i18n-title — set title attribute
    var titleEls = document.querySelectorAll('[data-i18n-title]');
    for (var m = 0; m < titleEls.length; m++) {
      var tkey = titleEls[m].getAttribute('data-i18n-title');
      var tval = dict[tkey] !== undefined ? dict[tkey] : (DICT['en'][tkey] || '');
      if (tval) titleEls[m].setAttribute('title', tval);
    }

    // Update lang picker label
    updateLangPicker();

    // Re-apply billing toggle if present (pricing page)
    if (typeof setBilling === 'function' && typeof billingMode !== 'undefined') {
      setBilling(billingMode);
    }
  }

  /* ─── LANG PICKER ───────────────────────────────────── */
  function updateLangPicker() {
    var pickers = document.querySelectorAll('.lang-picker-label');
    var label = (DICT[_lang] || DICT['en'])['lang.label'] || _lang.toUpperCase();
    for (var i = 0; i < pickers.length; i++) {
      pickers[i].textContent = label;
    }
    // Mark active item
    var items = document.querySelectorAll('.lang-picker-item');
    for (var j = 0; j < items.length; j++) {
      var itemLang = items[j].getAttribute('data-lang');
      if (itemLang === _lang) {
        items[j].classList.add('active');
      } else {
        items[j].classList.remove('active');
      }
    }
  }

  function buildPickerCSS() {
    if (document.getElementById('lang-picker-style')) return;
    var s = document.createElement('style');
    s.id = 'lang-picker-style';
    s.textContent = [
      '.lang-picker{position:relative;display:inline-flex;align-items:center}',
      '.lang-picker-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;',
        'background:none;border:1px solid rgba(255,255,255,.12);border-radius:8px;',
        'color:rgba(255,255,255,.45);font-size:.75rem;font-weight:600;cursor:pointer;',
        'font-family:inherit;transition:all .18s;}',
      '.lang-picker-btn:hover{background:rgba(255,255,255,.07);color:rgba(255,255,255,.75);}',
      'html[data-theme="light"] .lang-picker-btn{border-color:rgba(15,23,42,.12);color:rgba(15,23,42,.45);}',
      'html[data-theme="light"] .lang-picker-btn:hover{background:rgba(15,23,42,.05);color:rgba(15,23,42,.75);}',
      '.lang-picker-dropdown{',
        'display:none;position:absolute;bottom:calc(100% + 8px);left:0;',
        'background:#0f1117;border:1px solid rgba(255,255,255,.1);border-radius:10px;',
        'padding:4px;min-width:160px;box-shadow:0 8px 32px rgba(0,0,0,.5);z-index:1000;',
        'animation:lpDropIn .18s ease;}',
      'html[data-theme="light"] .lang-picker-dropdown{background:#fff;border-color:rgba(15,23,42,.1);box-shadow:0 8px 24px rgba(15,23,42,.12);}',
      '@keyframes lpDropIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
      '.lang-picker.open .lang-picker-dropdown{display:block;}',
      '.lang-picker-item{',
        'display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px;',
        'background:none;border:none;border-radius:7px;font-size:.8rem;font-weight:500;',
        'color:rgba(255,255,255,.55);cursor:pointer;font-family:inherit;',
        'transition:all .15s;text-align:left;}',
      'html[data-theme="light"] .lang-picker-item{color:rgba(15,23,42,.55);}',
      '.lang-picker-item:hover{background:rgba(255,255,255,.07);color:#fff;}',
      'html[data-theme="light"] .lang-picker-item:hover{background:rgba(15,23,42,.06);color:#0d1117;}',
      '.lang-picker-item.active{color:#e8b84b;}',
      'html[data-theme="light"] .lang-picker-item.active{color:#6d28d9;}',
      '.lang-picker-item .lp-check{width:14px;height:14px;margin-left:auto;opacity:0;}',
      '.lang-picker-item.active .lp-check{opacity:1;}',
      'html[data-theme="light"] .lang-globe{color:rgba(15,23,42,.4);}',
      /* RTL adjustments */
      'html[dir="rtl"] .lang-picker-dropdown{left:auto;right:0;}',
      'html[dir="rtl"] .lang-picker-item{text-align:right;}',
      'html[dir="rtl"] .lang-picker-item .lp-check{margin-left:0;margin-right:auto;}',
    ].join('');
    document.head.appendChild(s);
  }

  /* Call this to inject a lang picker into any container element */
  function buildPickerHTML() {
    var langs = [
      { code: 'fr', flag: '🇫🇷', label: 'Français' },
      { code: 'en', flag: '🇬🇧', label: 'English' },
      { code: 'ar', flag: '🇸🇦', label: 'العربية' }
    ];
    var items = langs.map(function(l) {
      return '<button class="lang-picker-item" data-lang="' + l.code + '" onclick="ExoCVI18n.set(\'' + l.code + '\')">' +
               '<span>' + l.flag + '</span>' +
               '<span>' + l.label + '</span>' +
               '<svg class="lp-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' +
             '</button>';
    }).join('');

    return '<div class="lang-picker" id="langPicker">' +
      '<button class="lang-picker-btn" onclick="ExoCVI18n.togglePicker(event)" aria-label="Change language">' +
        '<svg class="lang-globe" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
          '<circle cx="12" cy="12" r="10"/>' +
          '<line x1="2" y1="12" x2="22" y2="12"/>' +
          '<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>' +
        '</svg>' +
        '<span class="lang-picker-label"></span>' +
        '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>' +
      '</button>' +
      '<div class="lang-picker-dropdown">' + items + '</div>' +
    '</div>';
  }

  function togglePicker(e) {
    e.stopPropagation();
    var picker = document.getElementById('langPicker');
    if (!picker) return;
    picker.classList.toggle('open');
    if (picker.classList.contains('open')) {
      document.addEventListener('click', closePicker, { once: true });
    }
  }

  function closePicker() {
    var pickers = document.querySelectorAll('.lang-picker');
    for (var i = 0; i < pickers.length; i++) {
      pickers[i].classList.remove('open');
    }
  }

  /* ─── INIT ───────────────────────────────────────────── */
  function init() {
    buildPickerCSS();
    // Inject picker into footer-bottom elements that have class 'footer-bottom'
    var footerBottoms = document.querySelectorAll('.footer-bottom');
    for (var i = 0; i < footerBottoms.length; i++) {
      if (!footerBottoms[i].querySelector('.lang-picker')) {
        var pickerEl = document.createElement('div');
        pickerEl.innerHTML = buildPickerHTML();
        footerBottoms[i].insertBefore(pickerEl.firstChild, footerBottoms[i].firstChild);
      }
    }
    applyAll();
  }

  // Run after DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ─── EXPORT ─────────────────────────────────────────── */
  window.ExoCVI18n = {
    set: set,
    get: get,
    t: t,
    togglePicker: togglePicker,
    applyAll: applyAll
  };
  window.t = t; // shorthand

})();
