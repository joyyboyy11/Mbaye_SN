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

## Connexion : numéro de téléphone + code secret (sans e-mail, sans SMS)
Le producteur crée son compte avec son **numéro** et un **code secret à 6 chiffres**, puis se reconnecte de la même façon. Rien n'est envoyé : pas de lien, pas de SMS, pas de WhatsApp. En coulisses, le numéro devient un identifiant technique (`221771234567@<domaine>`) et le code sert de mot de passe.

### Réglage obligatoire dans Supabase (une seule fois)
1. Authentication > Sign In / Providers > **Email** : le fournisseur doit être actif.
2. Dans le même écran, **désactiver « Confirm email »**. Sans cela, le compte est créé mais jamais activé (le site l'affiche).
3. Laisser la longueur minimale du mot de passe à 6 (réglage par défaut).

### Si Supabase refuse l'identifiant technique
Si la création de compte échoue avec une erreur « invalid email » dans la console du navigateur, remplacez la ligne `var LOGIN_DOMAIN = …` dans `js/app.js` par un domaine que vous possédez, par ex. `var LOGIN_DOMAIN = "suuf.sn";`. Aucun e-mail n'y sera jamais envoyé.

### Limites à connaître
- **Code oublié** : pas de récupération automatique. Dans Supabase > Authentication > Users, l'administrateur peut définir un nouveau code (mot de passe) pour l'utilisateur. Ajoutez un numéro WhatsApp de contact dans le texte « Code oublié ? » de `publier.html`.
- Le numéro n'est pas vérifié par SMS : activez le captcha (ci-dessous) pour limiter les abus.
- Les anciens comptes créés par e-mail ne peuvent plus se connecter depuis l'écran actuel.

## Réglages Supabase à faire dans le dashboard
- Authentication > Attack Protection : activer le captcha.
- Authentication > Rate Limits : limiter les envois (e-mails / messages) par heure.

## Structure
- `index.html` : accueil (hero, étapes, annonces filtrables avec icônes, prix du jour)
- `publier.html` : connexion par téléphone + code, publication, prix du marché, mes annonces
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
