# Suuf v4 (design pro) – site web (HTML / CSS / JS + Supabase)

Mise en relation directe entre agriculteurs et acheteurs, région de Thiès.

## Lancer le site
Ouvre `index.html` dans ton navigateur. La librairie Supabase est incluse (`js/supabase.min.js`, v2.45.0) : plus de dépendance à un CDN.

## Mise à jour de la base (obligatoire)
Dans Supabase > SQL Editor, exécute **`sql/schema_v3.sql`** (après `schema_v2.sql`). Il est relançable sans erreur. Il :
- active RLS et recrée les policies de `annonces` (annonces expirées masquées au public) ;
- ajoute des contraintes (longueurs, prix > 0, téléphone 9–15 chiffres) ;
- nettoie les données (casse, espaces, indicatif 221) ;
- limite : 50 annonces / utilisateur, 1 signalement de prix / jour / produit / marché, 20 signalements / jour ;
- crée la vue `prix_du_jour` (médiane des signalements des 48 dernières heures).

## Connexion : numéro de téléphone ou e-mail + mot de passe (aucun code à recevoir)
Le producteur crée son compte avec **son numéro de téléphone ou son e-mail** et **un mot de passe** (6 caractères minimum), puis se reconnecte de la même façon. Aucun code, aucun SMS, aucun lien n'est envoyé. Pour un numéro, le site fabrique en coulisses un identifiant technique (`221771234567@<domaine>`) : le producteur ne le voit jamais.

### Réglage obligatoire dans Supabase (une seule fois)
1. Authentication > Sign In / Providers > **Email** : le fournisseur doit être actif.
2. Dans le même écran, **désactiver « Confirm email »**. Sans cela, les comptes créés restent inactifs tant que l'e-mail n'est pas confirmé (le site l'affiche).
3. Laisser la longueur minimale du mot de passe à 6 (réglage par défaut).

### Si Supabase refuse l'identifiant technique d'un numéro
Si la création de compte par numéro échoue avec une erreur « invalid email » dans la console du navigateur, remplacez la ligne `var LOGIN_DOMAIN = …` dans `js/app.js` par un domaine que vous possédez, par ex. `var LOGIN_DOMAIN = "suuf.sn";`. Aucun e-mail n'y sera jamais envoyé. (Les comptes créés avec un vrai e-mail ne sont pas concernés.)

### Limites à connaître
- **Mot de passe oublié** : pas de récupération automatique pour l'instant. Dans Supabase > Authentication > Users, l'administrateur peut définir un nouveau mot de passe. Ajoutez un numéro WhatsApp de contact dans le texte « Mot de passe oublié ? » de `publier.html`. Plus tard, la réinitialisation par e-mail pourra être ajoutée (elle demande un service d'envoi d'e-mails).
- Les numéros et e-mails ne sont pas vérifiés : activez le captcha (ci-dessous) pour limiter les abus.
- Les comptes créés avec la version « code à 6 chiffres » continuent de marcher : leur code est leur mot de passe.

## Réglages Supabase à faire dans le dashboard
- Authentication > Attack Protection : activer le captcha.
- Authentication > Rate Limits : limiter les envois (e-mails / messages) par heure.

## Structure
- `index.html` : accueil (hero, étapes, annonces filtrables avec icônes, prix du jour)
- `publier.html` : connexion par numéro ou e-mail + mot de passe, publication, prix du marché, mes annonces
- `sql/schema_v2.sql`, `sql/schema_v3.sql`
- `css/style.css`, `js/app.js`, `js/supabase.min.js`

## Prochaines étapes
1. Photos des produits, météo (API Open-Meteo)
2. Statut « vendu » sur les annonces
3. Héberger sur Netlify, Vercel ou GitHub Pages

## Design v4
- Nouveau système de design : polices Fraunces (titres) + Plus Jakarta Sans (texte), palette vert forêt / or, mode sombre automatique.
- Hero plein écran, étapes illustrées, cartes d'annonces avec bloc prix, icônes SVG, tableau des prix, pied de page complet.
- Logique (Supabase, connexion, publication) inchangée.

## Design v4.1
- Nouveau logo (pousse et sillons), favicon intégré, balises de partage.
- Menu mobile, bandeau des cultures, pastille « Appel direct », puces de filtre par produit, badge « Aujourd’hui », FAQ, animations d’apparition.

## Langues : français, wolof, arabe, anglais
- Un sélecteur de langue est dans l'en-tête des deux pages. Le choix est mémorisé sur l'appareil. À la première visite, la langue du téléphone est utilisée si elle est disponible, sinon le français.
- On peut aussi partager un lien dans une langue précise : `index.html?lang=wo`, `?lang=ar`, `?lang=en`, `?lang=fr`.
- L'arabe passe automatiquement en écriture de droite à gauche, avec des polices arabes (chargées uniquement en arabe).
- **Tous les textes sont dans `js/i18n.js`**, un dictionnaire par langue. Pour corriger une phrase, modifiez-la à cet endroit ; un texte manquant retombe sur le français.
- Les noms de produits, de zones et de marchés saisis par les producteurs ne sont pas traduits (ils s'affichent tels quels).
- Les messages envoyés par la base de données (règles anti-abus) restent en français.

### À faire relire (important)
Le **wolof** a été rédigé avec des phrases volontairement simples, mais sans relecture par un locuteur natif : faites-le relire (orthographe, tournures, mots pour « annonce », « mot de passe », « prix du jour »…) avant le lancement public. L'arabe (standard) et l'anglais sont plus sûrs, une relecture rapide reste conseillée.

## Pages légales (`legal.html`)
Mentions légales, politique de confidentialité et conditions d'utilisation, en français, anglais et arabe (le wolof affiche le français avec une note). Elles sont liées dans le pied de page et au moment de la création de compte.
- **À compléter avant la mise en ligne : `js/site.js`** (nom de l'éditeur, e-mail de contact, hébergeur, date). Tant que ce n'est pas fait, des crochets `[… à compléter]` restent visibles sur la page.
- **Ce texte est un modèle de départ, pas un avis juridique.** Faites-le relire par un juriste : il décrit ce que fait réellement le site (données collectées, numéro public pendant 30 jours, Supabase, Google Fonts, stockage local) et cite la loi sénégalaise n° 2008-12 du 25 janvier 2008 et la CDP. Vérifiez aussi si une déclaration auprès de la CDP est nécessaire pour votre activité. Si vous changez le fonctionnement du site, mettez ces textes à jour (dans `js/i18n.js`, clés `legal.*`).

## WhatsApp prérempli et partage
- Le bouton WhatsApp d'une annonce ouvre la conversation avec un message déjà écrit (produit et zone), dans la langue de l'acheteur.
- Le bouton de partage (en haut à droite de chaque carte) ouvre le partage du téléphone ; sur ordinateur, il ouvre WhatsApp. Le lien partagé garde la langue : `index.html?lang=wo#annonces`.

## Application installable et mode hors connexion
- Fichiers : `manifest.webmanifest`, `sw.js`, dossier `icons/`.
- **L'installation et le mode hors connexion ne fonctionnent que si le site est servi en HTTPS** (Netlify, Cloudflare Pages, etc.), pas en ouvrant le fichier directement.
- Sur Android/Chrome, un bouton « Installer l'application » apparaît dans le pied de page. Sur iPhone, une astuce s'affiche (Partager > Sur l'écran d'accueil).
- Sans connexion, les pages s'ouvrent, et les dernières annonces et prix vus sur l'appareil s'affichent avec un bandeau d'avertissement.
- **À chaque mise en ligne d'une nouvelle version, changez `var CACHE = "suuf-v1"` dans `sw.js` (v2, v3…)** pour que les téléphones récupèrent les nouveaux fichiers.

## Espace administration (`admin.html`)
Une page réservée à l'équipe pour surveiller et modérer le site. **Elle n'est liée nulle part sur le site public.** Pour l'ouvrir : **appuyez 5 fois rapidement sur le logo Suuf** en haut de la page d'accueil (ou ouvrez directement `admin.html`). Ce geste ne fait qu'ouvrir la page de connexion : il ne donne aucun droit, c'est le compte administrateur qui est vérifié par la base de données. Un lien « Administration » apparaît aussi dans l'espace producteur, mais seulement pour un administrateur.

### Mise en place (une seule fois)
1. Dans Supabase > SQL Editor, exécutez **`sql/schema_v4_admin.sql`** (après `schema_v3.sql`). Si vous relancez un jour `schema_v3.sql`, relancez ensuite ce fichier.
2. Créez votre compte normalement sur le site (page « Espace producteur »).
3. Toujours dans le SQL Editor, déclarez-vous administrateur avec **l'une** des deux lignes données à la fin de `schema_v4_admin.sql` (selon que votre compte a été créé avec un e-mail ou un numéro). Pour retirer un administrateur : `delete from admins where user_id = '…';`
4. Ouvrez `admin.html` et connectez-vous.

### Ce que permet l'administration
- **Vue d'ensemble** : annonces en ligne, nouvelles annonces et comptes sur 7 jours, prix signalés, annonces masquées/expirées, comptes suspendus.
- **Annonces** : recherche, filtres (actives / masquées / expirées), **masquer** (réversible, l'annonce disparaît du site sans être supprimée), supprimer, export CSV.
- **Prix** : liste des signalements avec alerte automatique sur les **prix suspects** (3 fois au-dessus ou en dessous de la médiane du produit), suppression (les prix du jour se recalculent).
- **Comptes** : liste avec numéro lisible, dates, nombre d'annonces ; **suspendre** (masque toutes ses annonces et l'empêche de publier ou de signaler un prix), réactiver, **supprimer le compte et toutes ses données** (demande d'effacement, voir la page légale), export CSV.
- **Journal** : chaque action d'administration est enregistrée (qui, quoi, quand).

### Sécurité (ce qui est garanti par la base de données)
- Les droits viennent de la table `admins`, jamais de la page : sans cette ligne, Supabase refuse chaque action, même si quelqu'un contourne la page.
- Un producteur ne peut plus se démasquer, prolonger son annonce au-delà de 30 jours, ni antidater un signalement de prix (protections ajoutées par ce schéma).
- Un administrateur ne peut ni se suspendre, ni se supprimer, ni suspendre un autre administrateur.
- Les contenus saisis par les utilisateurs sont affichés comme du texte (pas de code exécuté) et neutralisés dans les exports CSV.
- Limite à connaître : un compte suspendu peut toujours se connecter et voir ses propres annonces (marquées « Masquée par l'équipe »), mais ne peut plus rien publier.
- Utilisez un mot de passe solide pour le compte administrateur, et activez le captcha de Supabase.
