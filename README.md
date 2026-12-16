# Ndaw Mbay – site web (HTML / CSS / JS)

Mise en relation directe entre agriculteurs et acheteurs, région de Thiès.

## Lancer le site
Ouvre `index.html` dans ton navigateur (double-clic). Aucun outil à installer.

## Structure
- `index.html`   : accueil, annonces filtrables, prix du jour
- `publier.html` : formulaire de publication d’annonce
- `css/style.css`: styles (mode clair et sombre automatique)
- `js/app.js`    : données, affichage, filtres, formulaire

## Limites actuelles
Les annonces sont enregistrées dans le navigateur (localStorage) et les prix sont des exemples.

## Prochaines étapes
1. Créer un projet Supabase (table `annonces`) et remplacer `loadMine` / `saveMine` dans `js/app.js`
2. Connexion par numéro de téléphone
3. Photos des produits, météo (API Open-Meteo)
4. Héberger sur Netlify, Vercel ou GitHub Pages
