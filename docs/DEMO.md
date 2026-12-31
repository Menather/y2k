# La démo : 50 fichiers

Le joueur est embauché en décembre 1999 pour traiter un million de fichiers. La démo s'arrête au 50e, et les 50 sont traités à la main. Elle répond à une seule question : est-ce agréable d'examiner un fichier, de décider, d'être payé et d'améliorer son poste ?

Durée visée : 5 à 10 minutes. Navigateur sur ordinateur, à partir de 1280 × 720.

## Les dossiers

Les 50 fichiers sont rangés dans une arborescence, sur le disque C:, de 3 à 6 fichiers par dossier. MillenniOS Explorer la montre.

1. Le joueur commence dans le dossier le plus profond, avec les trois fichiers d'apprentissage. Il peut aller où il veut.
2. Un double-clic ouvre un fichier dans File Inspector. Le suivant du même dossier s'ouvre ensuite depuis File Inspector.
3. Un dossier fini est coché, et l'explorateur remonte jusqu'au premier dossier où il reste du travail.
4. Chaque dossier affiche le nombre de fichiers à traiter, sous-dossiers compris. La démo est finie quand tout est coché.

Une copie est toujours dans le même dossier que son original, et cet original n'a pas de problème : l'ordre choisi ne piège jamais le joueur.

Ce sera la boucle de chaque chapitre du jeu complet.

## Un fichier

1. Il s'ouvre dans File Inspector : nom, extension, taille, chemin.
2. Un aperçu montre son contenu, comme un vrai fichier : texte numéroté, page, feuille de calcul ou photo.
3. L'analyse tourne 2,4 secondes, puis affiche le problème en une phrase claire et le marque en rouge dans le fichier. Lire l'aperçu n'est jamais nécessaire pour décider.
4. Le joueur choisit : Valider, Corriger ou Supprimer.
5. Il est payé, le compteur avance, un message court répond, et il ouvre le suivant du dossier.

| Ce que dit l'analyse | Extensions | Bonne action |
| :- | :- | :- |
| Rien à signaler | toutes | Valider |
| Année sur deux chiffres | XLS, DOC | Corriger |
| Données abîmées (caractères illisibles, image endommagée) | TXT, JPG, DOC | Corriger |
| Copie inutile d'un autre fichier du dossier | toutes | Supprimer |

Le pack d'origine ne donnait presque que des fichiers à corriger. La copie inutile a été ajoutée pour que les trois boutons servent. Viser environ un tiers de chaque action, jamais plus de trois fois la même de suite.

Les quatre premiers fichiers remplissent le premier dossier et servent de tutoriel : un fichier sain, un abîmé, une copie, une année sur deux chiffres. Ils font partie des 50.

Une erreur ne coûte rien : le fichier compte, rapporte 1 $, et un message explique gentiment.

## Les améliorations

| Achat | Prix | Effet visible | Moment attendu, joueur moyen |
| :- | -: | :- | :- |
| Barrette de mémoire | 18 $ | L'analyse passe de 2,4 à 1 seconde | 7e fichier, vers 1 minute |
| File Inspector 1.1 | 45 $ | Le bouton conseillé est mis en évidence | 21e fichier, vers 3 minutes |
| Souris à molette | 60 $ | Le fichier suivant du même dossier s'ouvre tout seul | 39e fichier, vers 6 minutes |

Moments tirés d'une simulation simple (trois temps de décision, 75 à 97 % de bonnes réponses) : à remesurer sur la vraie démo. Les valeurs vivent dans `data/balance.json`.

## Le déroulé

1. Écran de démarrage bref, « MillenniOS — Making the future compatible. », puis Mr Sylvester accueille le joueur dans MillenniOS Explorer. Il est à côté de lui et parle dans une bulle : ce n'est pas un message.
2. Il guide les quatre premiers fichiers, en entourant ce qu'il faut regarder ou cliquer, montre les améliorations, puis laisse le joueur se débrouiller. « Skip training » passe le tutoriel. Le message de bienvenue reste à lire dans la messagerie.
3. Vers le 40e, un message annonce un budget d'automatisation, « pending further approval ».
4. Au 50e, la direction félicite sans augmenter. Bilan (temps, bonnes réponses, argent), « 999,950 files remaining », la mention d'une suite à venir, un lien pour donner son avis et un bouton pour recommencer.

Mr Sylvester est un grand patron pour qui le profit passe avant tout, même avant l'indécent, avec un calme parfait. Il reste poli avec le joueur, et c'est de lui qu'on rit, jamais des victimes. Personnage original : ni portrait d'une personne réelle, ni reprise d'un personnage existant.

## Au programme

- MillenniOS 99 : bureau, icônes, menu Démarrer, barre des tâches, horloge.
- Fenêtres qui se déplacent, se réduisent, s'agrandissent et se ferment.
- MillenniOS Explorer et l'arborescence des 50 fichiers.
- File Inspector, boutique d'améliorations, messagerie qui garde seulement le dernier message de la direction, « Not installed » pour le reste, dont Task Manager.
- MillenniAmp : trois thèmes originaux de deux à trois minutes, au choix du joueur. Le morceau choisi tourne en boucle, sans jamais passer tout seul au suivant. La musique est de fond : elle démarre avec le bureau, au premier clic ou à la première touche, sauf si le joueur l'avait arrêtée avec Stop. Elle se coupe sans couper les sons, et continue quand la fenêtre est fermée.
- Sauvegarde locale, remise à zéro avec confirmation.
- Textes en anglais seulement.
- Mention « prototype » visible, numéro de version, lien vers les issues GitHub.

## Hors de la démo

Toute automatisation jouable, même une seule règle : elle est seulement évoquée. Éditeur de règles, plusieurs ordinateurs, progression hors ligne, chapitres, comptes, serveur, statistiques envoyées, téléphone, ZIP et EXE. Les sons viennent en dernier, avec un bouton muet, et seulement si le reste est bon.

## Réussite

- Un nouveau joueur traite son premier fichier en moins de 30 secondes, sans aide.
- Il remarque l'effet de chaque achat.
- Il arrive au 50e et veut continuer.

## À trancher par le directeur créatif

- La licence du code. Aucun fichier de licence tant que ce n'est pas choisi.
