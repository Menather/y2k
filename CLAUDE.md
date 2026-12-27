# Conventions

Y2K : The Million File Project. Jeu incrémental dans un faux bureau de décembre 1999. Vite, React, TypeScript strict, CSS simple. Textes en anglais et en français, commentaires en français, code en anglais.

## À lire avant de travailler

- `docs/DEMO.md` : ce qu'est la démo de 50 fichiers. En cas de désaccord avec `docs/design/`, c'est lui qui gagne.
- `ROADMAP.md` : l'avancement. Cocher ce qui est livré, dans la même pull request.
- `docs/design/` : le pack de game design d'origine, la vision du jeu complet. Ne pas le modifier.

## Où va quoi

- `src/game/` : règles, fichiers, économie, sauvegarde. N'importe jamais React ni rien de `src/desktop/` ou `src/apps/`.
- `src/desktop/` : bureau, fenêtres, barre des tâches, menu Démarrer. Ne connaît pas les règles du jeu.
- `src/apps/` : une application par dossier. Agit sur la partie seulement par les fonctions publiques de `src/game/`.
- `data/balance.json` : tout l'équilibrage. Aucune valeur de jeu dans le code.
- `data/en/` et `data/fr/` : tous les textes, mêmes clés dans les deux. Aucun texte visible dans le code.

## Règles

- Génération des fichiers à partir d'une graine, pour rejouer une partie à l'identique.
- Jamais de liste d'un million d'objets : un compteur, le fichier ouvert et une petite file.
- Sauvegarde dans `localStorage`, sous la clé `y2k.save`, avec un numéro de version. Tous les jeux de menather.github.io partagent le même stockage : ne jamais appeler `localStorage.clear()`, ne jamais lire ni effacer une clé qui ne commence pas par `y2k.`. Une sauvegarde absente, illisible ou refusée par le navigateur donne une nouvelle partie, sans erreur.
- Aucune dépendance ajoutée sans l'expliquer au directeur créatif et avoir son accord.
- Aucun bouton factice. Une application absente répond par une vraie boîte « Non installé ».
- Tout se fait aussi au clavier, avec un focus visible.
- Aucun nom, logo, son, icône, police ou fond d'écran de Microsoft, ni d'une autre marque. Le système et ses logiciels ont des noms inventés. Icônes en SVG ou en pixels, dessinées pour le jeu.
- Tout élément venu d'ailleurs est noté dans `ASSET_CREDITS.md` avec sa licence.

## Commandes

    npm ci                          # installer, au début de chaque fil
    npm run dev                     # jouer en local
    npm run check                   # types et tests
    npm run build && npm run shots  # build, captures en trois tailles dans build/shots, console sans erreur
    sh tools/publish.sh --essai     # prépare la mise en ligne sans rien envoyer
    sh tools/publish.sh             # met en ligne sur https://menather.github.io/y2k/

- Augmenter `version` dans `package.json` à chaque publication : le jeu l'affiche, pour savoir quelle version tourne.
- `build/` et `node_modules/` ne vont jamais dans Git.
- Chrome est déjà dans l'environnement cloud (`/usr/bin/google-chrome`) : ne pas télécharger de navigateur.
