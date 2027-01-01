# Audit de Y2K : The Million File Project

Version 0.20.0, commit `40fe622`, identique à ce qui est en ligne sur `gh-pages`. Phase 1 seulement : aucun code modifié.

## Les 5 actions les plus rentables

1. **Trancher le périmètre (D1).** Ta consigne dit « 50 fichiers, automatisation seulement évoquée ». Le jeu en ligne enchaîne après le 50e fichier sur dix disques, dont les scripts et sept stagiaires, jusqu'à 999 950 fichiers. Rien à coder avant ta réponse.
2. **Ne plus perdre une partie quand l'équilibrage change (S1).** Raccourcir l'analyse ou accélérer un script dans `data/balance.json` suffit à effacer des parties en cours chez les joueurs. Effort S.
3. **Garder tout File Inspector à l'écran sur un petit portable (I1).** En 1366 × 625, la barre qui affiche l'argent est coupée, et la fenêtre ne peut pas remonter. Effort S.
4. **Plafonner le temps après une mise en veille (L1).** Trois heures de pause peuvent compter comme trois heures de travail. Effort S.
5. **Laisser les messages de la direction devant (B1).** Un double-clic sur Validate au 40e fichier cache aussitôt l'annonce de l'automatisation, seul moment où la démo l'évoque. Effort S.

Aucun problème **bloquant** trouvé : la démo se finit toujours dans mes essais.

## Architecture

1. Vite, React et TypeScript strict. Un seul écran, sans serveur ni dépendance autre que React.
2. `data/*.json` contient l'équilibrage, tous les textes, les sons et les musiques.
3. `src/game/` contient les règles en fonctions pures : un état entre, un nouvel état sort. Il n'importe ni React ni le bureau.
4. Les fichiers ne sont pas écrits un par un : ils sont tirés d'une graine (`files.ts`), avec leur aperçu (`preview.ts`).
5. `src/desktop/` gère les fenêtres, la barre des tâches et le menu Démarrer, sans connaître les règles.
6. `src/apps/` contient une application par dossier. `session.ts` tient la partie, l'horloge (100 ms) et la sauvegarde.
7. `Story.tsx` et `Guide.tsx` déroulent l'histoire et le tutoriel de Mr Sylvester.
8. Sauvegarde dans `localStorage`, clé `y2k.save`, version 7, avec reprise des versions 1 à 6.
9. Sons et musiques calculés dans le navigateur, sans fichier audio.
10. `tests/` joue des parties simulées ; `tools/` fait les captures et la mise en ligne.

## Ce qui a été essayé

| Essai | Résultat |
| :- | :- |
| `npm run check` et build | 16 fichiers de tests sur 16 réussis, build correct |
| Démo complète dans Chromium, à vitesse réelle, à la souris | 50 sur 50 en 71 s (sans temps de lecture), aucune erreur console |
| Démo complète dans Firefox 162 et WebKitGTK (moteur de Safari), horloge accélérée | 50 bonnes réponses sur 50 dans les deux, aucune erreur |
| Démo complète en émulation iPhone 13, sous Chromium | 50 sur 50, aucune erreur |
| Robots qui cliquent au hasard : double-clics, fermetures, réductions, désordre, environ 11 400 gestes | 4 parties finies, aucune bloquée |
| 81 rechargements de page pendant ces parties | Aucune perte de progression |
| Contenu de 2 000 parties, soit 100 000 fichiers | Voir « Contenu » |
| Sauvegardes cassées, stockage refusé ou plein | Nouvelle partie, aucune erreur |

Non essayé : le vrai Safari sur Mac et iPhone, Edge, un vrai téléphone, le son à l'oreille, et les disques D: à M: joués en entier à la main. Les tests simulés couvrent leurs règles.

## Écarts avec les documents

### D1. Le jeu dépasse la démo de 50 fichiers — important, vérifié

- **Où** : `src/game/game.ts:135` (`canContinue`), `src/apps/report/Report.tsx:39`, `data/balance.json` (`disks`).
- **Reproduire** : finir les 50 fichiers, ouvrir le bilan, cliquer « Come back on Monday ». Le disque D: et AutoExec 2000 s'ouvrent.
- **Contradiction** : ta consigne et `docs/design/PROTOTYPE_MVP.md:34` veulent une automatisation seulement annoncée. `docs/DEMO.md` décrit pourtant ces dix disques, et `CLAUDE.md` dit que c'est lui qui gagne.
- **Correction, au choix** :
  - **A.** Garder le jeu tel quel : le tutoriel est la démo, la suite est voulue. Rien à coder.
  - **B.** Arrêter la version publique au 50e fichier par un réglage dans `data/balance.json`. Il faut alors un texte de fin, et décider du sort des parties déjà au-delà. Effort M.

### D2. README dépassé — mineur, vérifié

- **Où** : `README.md:5` annonce « about 30 minutes » et « 998,950 files will remain ». Le jeu en ligne dure plus de 5 heures et s'arrête à 50 fichiers restants.
- **Reproduire** : comparer avec `docs/DEMO.md`, disque M:.
- **Correction** : mettre la phrase à jour selon ta réponse à D1. Effort S.

### D3. `docs/DEMO.md` se contredit — mineur, vérifié

- **Où** : la ligne 17 parle des « trois fichiers d'apprentissage », la ligne 43 de quatre. Le code en a quatre.
- **Reproduire** : lire les deux lignes.
- **Correction** : écrire « quatre » à la ligne 17. Effort S.

Deux autres écarts avec le pack d'origine sont assumés par `docs/DEMO.md` ou `CLAUDE.md`, sans rien à faire : la version téléphone, exclue par `PROTOTYPE_MVP.md:52`, et `localStorage` à la place d'IndexedDB.

## Blocages

Sain : analyse interrompue, ouverture dans le désordre, copie ouverte avant l'original, mauvaise réponse, fenêtre fermée en pleine action, rechargement. Mr Sylvester propose « Show me » quand sa cible est cachée.

### B1. Un double-clic cache le message qui vient d'arriver — important, vérifié

- **Où** : `src/apps/Story.tsx:22` ouvre la fenêtre, puis `src/desktop/Window.tsx:84` ramène File Inspector devant au second clic.
- **Reproduire** : avec 39 fichiers traités, double-cliquer sur Validate, Correct ou Delete. « Automation budget » s'ouvre, puis passe derrière : 4 fois sur 4. Vu aussi au 50e avec « Congratulations ». Le message compte alors comme lu et ne revient pas.
- **Conséquence** : rien n'est bloqué. Le message reste dans la barre des tâches, et « Open report » mène toujours au bilan.
- **Correction** : ignorer le second appui d'un double-clic pour le premier plan quand une fenêtre vient de s'ouvrir, sans changer l'apparence. Effort S.

## Contenu

Les 50 fichiers ne sont pas une liste fixe : chaque partie tire les siens de 64 modèles. Sur 2 000 parties, j'ai vérifié :

- toujours 50 fichiers, sans deux noms identiques dans un même dossier ;
- une seule bonne action par fichier, d'accord avec le message d'analyse et avec l'aperçu ;
- chaque copie dans le dossier de son original, qui est sain, avec le même contenu ;
- jamais plus de trois fois la même action de suite.

Pas de faute d'anglais franche dans les textes de la démo.

### C1. Des documents datés d'après le jour du jeu — mineur, vérifié

- **Où** : `src/game/preview.ts:172` tire toute date entre 1997 et 1999, décembre compris. La démo se passe le 1er décembre 1999.
- **Reproduire** : avec la graine 1, `fax_cover_sheet.doc` dit « Sent on 09/12/1999 ». Environ 4 parties sur 10 ont au moins un TXT ou un DOC de ce genre (816 sur 2 000).
- **Correction** : arrêter ces dates au jour du disque. Cela change des dates affichées dans les parties en cours, pas leur progression. Effort S.

### C2. Des archives plus récentes que leur dossier — mineur, vérifié

- **Où** : `data/text.json`, `game.folders` (`C:\ARCHIVE\1997` et `C:\ARCHIVE\1998`), avec la même fonction que C1.
- **Reproduire** : avec la graine 0, `printer_instructions_3.txt`, dans `ARCHIVE\1997`, est daté du 12/05/1999. Le joueur peut y voir un indice, alors que l'analyse n'en parle pas.
- **Correction** : limiter l'année à celle du dossier, ou renommer les deux dossiers. À toi de choisir. Effort S.

### C3. « Copy already processed. » est ambigu — mineur, vérifié

- **Où** : `data/text.json:2843`. C'est l'original qui est déjà traité, pas la copie. La ligne suivante le précise.
- **Reproduire** : ouvrir le 3e fichier du tutoriel après le premier.
- **Correction** : reprendre « Unneeded copy. », déjà utilisé dans l'autre cas. Changement de texte, à valider. Effort S.

### C4. Anglais américain et britannique mélangés — mineur, vérifié

- **Où** : « Car park » et « Lift » (`data/text.json:1628`, `1630`, `1734`) à côté de « parking lot », « elevator », « color » et « Traveler ».
- **Reproduire** : ouvrir `lost_and_found.txt` ou `travel_costs.xls`.
- **Correction** : « Parking lot » et « Elevator ». L'alignement des colonnes est à refaire. Effort S.

## Logique de dates

### L1. Le temps de veille compte comme du temps joué — important, vérifié par simulation

- **Où** : `src/apps/session.ts:96`. Le plafond de 90 secondes (ligne 9) ne sert que si l'onglet est caché au moment du calcul. Au réveil, l'onglet est déjà visible et toute la pause passe d'un coup.
- **Reproduire** : avancer `performance.now()` de 3 heures, onglet visible. Le temps joué passe de 3 s à 10 804 s, et le bilan l'affiche. Sur les disques suivants, la même fonction fait aussi avancer les scripts, alors que rien ne doit tourner ordinateur éteint.
- **Supposé** : la fréquence réelle. Elle dépend du système et du navigateur, car certains arrêtent cette horloge en veille.
- **Correction** : plafonner aussi l'onglet visible. Effort S.

Sain : les 11 dates annoncées par le jeu tombent sur le bon jour de la semaine. Aucun calcul n'utilise `Date`, sauf l'heure de la barre des tâches, qui est celle de l'ordinateur du joueur. Il n'y a donc aucun risque de fuseau horaire. Les jours générés vont de 1 à 28, donc pas de date impossible ni de piège bissextile en 2000. Les années sur deux chiffres sont du texte affiché, jamais relu.

## Sauvegarde

### S1. Un changement d'équilibrage efface des parties — important, vérifié

- **Où** : `src/game/save.ts:171`, `174`, `212` et `225` comparent les durées gardées aux durées actuelles. La ligne 156 refuse toute amélioration inconnue. Un seul écart rejette la partie entière.
- **Reproduire** :
  - sauvegarder pendant une analyse, puis passer `analysisMs` de 2400 à 2000 ;
  - ou sauvegarder pendant un script, puis réduire sa durée de 10 % ;
  - ou renommer une amélioration déjà achetée.

  Les trois donnent une nouvelle partie. La première action du joueur écrase ensuite l'ancienne.
- **Correction** : ramener les durées trop longues à la nouvelle limite au lieu de tout refuser, ignorer les achats inconnus, et copier toute sauvegarde refusée sous `y2k.save.refused`. Effort S.

### S2. Deux onglets s'écrasent — mineur, vérifié

- **Où** : `src/apps/session.ts:11` et `34`. Chaque onglet garde sa partie en mémoire et réécrit tout.
- **Reproduire** : ouvrir deux onglets, traiter deux fichiers dans le premier, puis un dans le second. La sauvegarde retombe de 2 fichiers à 1.
- **Correction** : écouter l'évènement `storage` et reprendre la partie la plus récente. Effort S.

### S3. Un stockage refusé reste silencieux — mineur, vérifié

- **Où** : `src/game/save.ts:12` rend `false`, mais `src/apps/session.ts:34` et `127` l'ignorent.
- **Reproduire** : bloquer le stockage du site et jouer. Tout marche, puis un rechargement perd la partie sans prévenir.
- **Correction** : un avertissement unique dans une boîte de message. Texte à valider. Effort S.

Sain : JSON cassé, version inconnue, état vide, réglages de musique illisibles, stockage refusé ou plein. Le jeu n'efface que `y2k.save`, jamais les clés des autres jeux.

## Interface

### I1. File Inspector dépasse sur les écrans bas — important, vérifié

- **Où** : `src/desktop/desktop.css:18` ne limite pas la hauteur d'une fenêtre ; `src/desktop/windows.ts:83` la colle alors en haut, d'où elle ne peut plus monter.
- **Reproduire** : ouvrir File Inspector dans une zone de 1366 × 625, courante sur un portable 1366 × 768 une fois les barres du navigateur retirées. La fenêtre mesure 603 px pour 587 disponibles : il manque 16 px, puis 41 px à 600 de haut. La ligne « Files processed / Money » est coupée.
- **Contournement** : agrandir la fenêtre, qui défile alors.
- **Attention** : `docs/DEMO.md:11` promet 1280 × 720, où tout tient. Ce cas est juste en dessous.
- **Correction** : limiter la hauteur des fenêtres à la zone disponible, avec défilement seulement si nécessaire. Aucun changement à partir de 720 px. Effort S.

### I2. Une fenêtre déjà ouverte peut grandir sous la barre des tâches — mineur, vérifié

- **Où** : `src/desktop/Desktop.tsx:33`. La place se calcule à l'ouverture, pas quand le contenu change.
- **Reproduire** : en 1280 × 720, laisser Messages ouvert au 40e fichier et finir la démo. « Congratulations » est plus long, et le bas du bouton « Open my report » passe sous la barre.
- **Correction** : la même que I1, plus un replacement quand la hauteur change. Effort S.

Sous 900 px de large, les boutons de File Inspector sortent à droite. C'est hors de la taille promise : je ne propose rien.

Sain : focus, ordre des fenêtres, clavier et déplacement. Une fenêtre poussée dans un coin garde toujours un bout de barre de titre à attraper.

## Performance

Aucun problème à corriger.

- **Chargement** : 190 Ko compressés en deux fichiers, sans image, police ni son à télécharger.
- **Mémoire** : après 240 ouvertures et fermetures de fenêtres, 5,8 Mo contre 4,6 Mo, et autant d'écouteurs (201 contre 202).
- **Timers** : tous nettoyés à la fermeture.
- **Longue partie** : sur le disque M:, avec sept stagiaires, la mémoire reste stable vers 24 Mo et la sauvegarde pèse 47 Ko. Un cœur de ma machine est occupé à 42 %, sans augmentation sur 36 secondes de mesure.

## Publication

### P1. La licence de React manque — mineur, vérifié

- **Où** : `ASSET_CREDITS.md:3` dit « No third-party asset », et le fichier publié ne contient aucune mention. React est sous licence MIT, qui demande de garder son texte dans les copies.
- **Reproduire** : chercher « license » ou « copyright » dans `assets/index-zARLew1i.js`.
- **Correction** : publier un fichier de licences tierces et le citer dans `ASSET_CREDITS.md`. Effort S.

Sain : chemins relatifs, testés sous `/y2k/` ; aucune erreur console ; aucun appel vers un autre site. Seuls le HTML, le JS, le CSS et `.nojekyll` sont publiés. Aucun secret trouvé dans les fichiers ni l'historique. Sons, musiques et icônes sont faits pour le jeu, et aucune police n'est distribuée. Le script de mise en ligne s'arrête si un test échoue.

À savoir : `index.html` demande aux moteurs de recherche de ne pas référencer le jeu (`noindex`). La licence de ton propre code reste à choisir, comme le note `docs/DEMO.md`.

## Structure

### T1. Ajouter une photo sans son dessin casse tout le jeu — important, vérifié

- **Où** : `src/apps/inspector/Picture.tsx:116` lit un dessin qui n'existe pas, et rien ne rattrape l'erreur.
- **Reproduire** : ajouter un nom dans `game.files.JPG` de `data/text.json`. Types, tests des fichiers et build passent. À l'ouverture de cette photo, l'écran devient vide, et le reste après un rechargement.
- **Portée** : aucune photo actuelle n'est touchée. C'est un piège pour le prochain ajout.
- **Correction** : un test qui exige un dessin pour chaque photo, et les dessins déplacés dans `data/`. Effort S pour le test, M avec le déplacement.

### T2. Ajouter un disque demande de toucher au moteur — mineur, vérifié par lecture

- **Où** : messages et répliques sont listés dans `src/game/game.ts:18-42`, `src/game/guide.ts:10` et `38-70`, `src/apps/guide/Guide.tsx:34-53`, `src/apps/Story.tsx:24` et `src/apps/workplace.ts:7`.
- **Reproduire** : chercher `"armchair"` ou `"eve"` dans `src/`.
- **Correction** : décrire ces étapes une seule fois dans `data/`. Utile seulement si tu ajoutes d'autres disques : sinon, à laisser. Effort M.

Sain : ajouter un TXT se fait dans `data/text.json` seul (essayé, 49 tests sur 49). D'après le code, DOC et XLS suivent le même chemin. Ajouter un nom redistribue toutefois les noms dans les parties en cours, sans perdre leur progression. Aucune fonction exportée inutilisée, aucun texte d'amélioration orphelin.

## À valider

Réponds avec les numéros à corriger, et **A** ou **B** pour D1.

Je conseille **A**, puis S1, I1, L1, B1 et le test de T1. C3, C4 et S3 changent des textes, C1 et C2 des dates affichées : ils attendent ton accord explicite.
