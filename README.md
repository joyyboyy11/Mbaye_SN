# Ndaw Mbay v3 – site web (HTML / CSS / JS + Supabase)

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

## Connexion par e-mail (code)
Le producteur entre son e-mail et reçoit un code à saisir (pas de mot de passe).
1. Supabase > Authentication > Sign In / Providers : le fournisseur **Email** est actif par défaut.
2. Supabase > Authentication > Email Templates : dans **Magic link** ET dans **Confirm sign up**, ajoute `{{ .Token }}`, par ex. `<h2>Votre code Ndaw Mbay</h2><p>{{ .Token }}</p>`. Sans cela, l'e-mail contient un lien au lieu d'un code.
3. Envoi : l'e-mail intégré de Supabase n'écrit qu'aux membres de ton organisation (toi) et est limité à 2 e-mails/heure : suffisant pour tester seul. Pour de vrais utilisateurs, configure ton propre SMTP (Authentication > SMTP Settings : Brevo, Resend…).
4. Le code fait 6 ou 8 chiffres selon le projet : le champ accepte les deux.

## Réglages Supabase à faire dans le dashboard
- Authentication > Attack Protection : activer le captcha.
- Authentication > Rate Limits : limiter les e-mails par heure.
- Authentication > Sign In / Providers > Email : durée de validité du code courte (ex. 300 s).

## Structure
- `index.html` : accueil (hero, étapes, annonces filtrables avec icônes, prix du jour)
- `publier.html` : connexion par e-mail, publication, prix du marché, mes annonces
- `sql/schema_v2.sql`, `sql/schema_v3.sql`
- `css/style.css`, `js/app.js`, `js/supabase.min.js`

## Prochaines étapes
1. Photos des produits, météo (API Open-Meteo)
2. Statut « vendu » sur les annonces
3. Héberger sur Netlify, Vercel ou GitHub Pages
