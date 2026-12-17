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
