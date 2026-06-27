# Projet BANANDI IMMOBILIER

Ce dossier contient le code du site immobilier prêt à être publié sur GitHub puis déployé sur Vercel.

## Contenu principal
- index.html : page d'accueil
- publier.html : formulaire de publication
- admin.html : tableau de bord admin
- script.js : affichage des annonces approuvées depuis Supabase
- publier.js : envoi des demandes de publication
- admin.js : validation/refus des demandes
- supabase-config.js : configuration Supabase
- supabase-service.js : logique de lecture/écriture Supabase
- supabase-schema.sql : schéma SQL à exécuter dans Supabase
- vercel.json : configuration Vercel
- .gitignore : fichiers à ignorer

## Important
- Le site utilise Supabase comme base de données.
- Les annonces factices ont été supprimées.
- Les annonces visibles sur la page d'accueil proviennent uniquement des demandes approuvées dans Supabase.

## Étapes côté développeur pro
1. Initialiser un dépôt GitHub
2. Pousser ce dossier sur GitHub
3. Connecter le dépôt à Vercel
4. Déployer le site
5. Vérifier la connexion Supabase

## Commande Git à exécuter
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/VOTRE_NOM/VOTRE_REPO.git
git push -u origin main
```
