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

## Connexion : e-mail ou WhatsApp (code, sans mot de passe)
L'écran de connexion propose deux onglets. Un même producteur qui utilise les deux aura deux comptes distincts.

### E-mail (gratuit pour tester)
1. Supabase > Authentication > Sign In / Providers : le fournisseur **Email** est actif par défaut.
2. Authentication > Email Templates : dans **Magic link** ET dans **Confirm sign up**, ajoute `{{ .Token }}`, par ex. `<h2>Votre code Suuf</h2><p>{{ .Token }}</p>`. Sans cela, l'e-mail contient un lien au lieu d'un code.
3. L'e-mail intégré de Supabase n'écrit qu'aux membres de ton organisation (toi) et est limité à 2 e-mails/heure : suffisant pour tester seul. Pour de vrais utilisateurs, configure ton SMTP (Authentication > SMTP Settings : Brevo, Resend…).
4. Le code fait 6 ou 8 chiffres selon le projet : le champ accepte les deux.

### WhatsApp (Twilio, à brancher plus tard)
1. Compte Twilio + expéditeur WhatsApp (le Sandbox sert aux tests ; la production demande un expéditeur approuvé).
2. Supabase > Authentication > Sign In / Providers > Phone : active Phone, choisis Twilio (ou Twilio Verify), colle les identifiants.
3. Test gratuit sans envoi : « Test Phone Numbers and OTPs », par ex. `221771234567=123456` (à supprimer avant la mise en ligne).
Tant que Twilio n'est pas configuré, l'onglet WhatsApp affiche un message d'erreur et invite à utiliser l'e-mail.

## Réglages Supabase à faire dans le dashboard
- Authentication > Attack Protection : activer le captcha.
- Authentication > Rate Limits : limiter les envois (e-mails / messages) par heure.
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

## Design v4
- Nouveau système de design : polices Fraunces (titres) + Plus Jakarta Sans (texte), palette vert forêt / or, mode sombre automatique.
- Hero plein écran, étapes illustrées, cartes d'annonces avec bloc prix, icônes SVG, tableau des prix, pied de page complet.
- Logique (Supabase, connexion, publication) inchangée.

## Design v4.1
- Nouveau logo (pousse et sillons), favicon intégré, balises de partage.
- Menu mobile, bandeau des cultures, pastille « Appel direct », puces de filtre par produit, badge « Aujourd’hui », FAQ, animations d’apparition.
