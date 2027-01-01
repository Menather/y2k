# Conventions

Y2K : The Million File Project. Jeu incrémental dans un faux bureau de décembre 1999. Vite, React, TypeScript strict, CSS simple. Textes du jeu en anglais seulement, commentaires en français, code en anglais.

## À lire avant de travailler

- `docs/DEMO.md` : ce qui est jouable, le tutoriel de 50 fichiers puis les disques D: à M:. En cas de désaccord avec `docs/design/`, c'est lui qui gagne.
- `ROADMAP.md` : l'avancement. Cocher ce qui est livré, dans la même pull request.
- `docs/design/` : le pack de game design d'origine, la vision du jeu complet. Ne pas le modifier.

## Où va quoi

- `src/game/` : règles, fichiers, économie, sauvegarde. N'importe jamais React ni rien de `src/desktop/` ou `src/apps/`.
- `src/desktop/` : bureau, fenêtres, barre des tâches, menu Démarrer. Ne connaît pas les règles du jeu ; `src/main.tsx` lui donne la liste des applications, tenue dans `src/apps/index.tsx`.
- `src/apps/` : une application par dossier. Agit sur la partie seulement par les fonctions publiques de `src/game/`.
- `src/phone.ts` : dit si le jeu est sur un téléphone, et pose la classe `phone` sur la page. Les règles de style du téléphone commencent toutes par `.phone`, à la fin de chaque feuille.
- `public/THIRD_PARTY_LICENSES.txt` : les licences du code venu d'ailleurs, publiées avec le jeu. À compléter avec chaque dépendance ajoutée, un test le vérifie.
- `data/balance.json` : tout l'équilibrage. Aucune valeur de jeu dans le code.
- `data/sounds.json` : les notes et le volume de chaque son, joués par `src/sound.ts`. Aucun fichier audio.
- `data/music.json` : les instruments et les partitions des musiques, lus par `src/synth.ts` (la notation y est expliquée) et joués par `src/music.ts`. Aucun fichier audio.
- `data/text.json` : tous les textes du jeu, en anglais. Aucun texte visible dans le code.

## Noms, choisis par le directeur créatif

À écrire exactement ainsi, sans variante :

- Système d'exploitation : MillenniOS 99
- Explorateur de fichiers : MillenniOS Explorer
- Gestionnaire des tâches : Task Manager
- Logiciel principal : File Inspector
- Logiciel de scripts : AutoExec 2000
- Lecteur de musique : MillenniAmp 1.0
- Messagerie des stagiaires : MillenniChat
- Premier stagiaire : Kevin
- Entreprise : Worldwide Company
- Responsable, qui signe les messages : Mr Sylvester
- Écran de démarrage : « MillenniOS — Making the future compatible. »

MillenniOS 99 est un système fictif inspiré de Windows 98, pas une interface Windows modernisée : fenêtres grises, barres de titre bleues, boutons en relief, barre des tâches, menu Démarrer, icônes rétro. Ces noms remplacent ceux de `docs/design/`. Un autre nom à inventer se propose d'abord au directeur créatif.

## Règles

- Génération des fichiers à partir d'une graine, pour rejouer une partie à l'identique.
- Jamais de liste d'un million d'objets : un compteur, le fichier ouvert et une petite file. Les fichiers traités d'un disque tiennent en un bit chacun (`src/game/done.ts`), et ce qui reste par dossier se compte au fil des fichiers (`src/game/left.ts`).
- Sauvegarde dans `localStorage`, sous la clé `y2k.save`, avec un numéro de version. Tous les jeux de menather.github.io partagent le même stockage : ne jamais appeler `localStorage.clear()`, ne jamais lire ni effacer une clé qui ne commence pas par `y2k.`. Une sauvegarde absente, illisible ou refusée par le navigateur donne une nouvelle partie, sans erreur ; refusée, elle est d'abord copiée sous `y2k.save.refused`. Une durée raccourcie ou un achat disparu ne fait pas refuser une partie.
- Aucune dépendance ajoutée sans l'expliquer au directeur créatif et avoir son accord.
- Aucun bouton factice. Une application absente répond par une vraie boîte « Not installed ».
- Tout se fait aussi au clavier, avec un focus visible.
- Aucun nom, logo, son, icône, police ou fond d'écran de Microsoft, ni d'une autre marque. Icônes en SVG ou en pixels, dessinées pour le jeu.
- Tout élément venu d'ailleurs est noté dans `ASSET_CREDITS.md` avec sa licence.

## Commandes

    npm ci                          # installer, au début de chaque fil
    npm run dev                     # jouer en local
    npm run check                   # types et tests
    npm run simulate                # durée, argent et achats de parties simulées
    npm run build && npm run shots  # build, captures en trois tailles dans build/shots, console sans erreur
    sh tools/publish.sh --essai     # prépare la mise en ligne sans rien envoyer
    sh tools/publish.sh             # met en ligne sur https://menather.github.io/y2k/

- Augmenter `version` dans `package.json` à chaque publication : le jeu l'affiche, pour savoir quelle version tourne.
- `build/` et `node_modules/` ne vont jamais dans Git.
- Chrome est déjà dans l'environnement cloud (`/usr/bin/google-chrome`) : ne pas télécharger de navigateur.
