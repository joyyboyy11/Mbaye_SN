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

## Réglages Supabase à faire dans le dashboard
- Authentication > Attack Protection : activer le captcha.
- Authentication > Rate Limits : limiter les SMS par heure.
- Authentication > Providers > Phone : durée de validité du code courte (ex. 300 s).

## Structure
- `index.html` : accueil, annonces filtrables, prix du jour
- `publier.html` : connexion par SMS, publication, prix du marché, mes annonces
- `sql/schema_v2.sql`, `sql/schema_v3.sql`
- `css/style.css`, `js/app.js`, `js/supabase.min.js`

## Prochaines étapes
1. Photos des produits, météo (API Open-Meteo)
2. Statut « vendu » sur les annonces
3. Héberger sur Netlify, Vercel ou GitHub Pages
