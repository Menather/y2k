# La démo : 50 fichiers

Le joueur est embauché en décembre 1999 pour traiter un million de fichiers. La démo s'arrête au 50e. Elle répond à une seule question : est-ce agréable d'examiner un fichier, de décider, d'être payé et d'améliorer son poste ?

Durée visée : 5 à 10 minutes. Navigateur sur ordinateur, à partir de 1280 × 720.

## Un fichier

1. Il s'ouvre dans l'inspecteur : nom, extension, taille, chemin.
2. L'analyse tourne 2,4 secondes, puis affiche le problème en une phrase claire.
3. Le joueur choisit : Valider, Corriger ou Supprimer.
4. Il est payé, le compteur avance, un message court répond, et il ouvre le suivant.

| Ce que dit l'analyse | Extensions | Bonne action |
| :- | :- | :- |
| Rien à signaler | toutes | Valider |
| Année sur deux chiffres | XLS, DOC | Corriger |
| Données abîmées (caractères illisibles, image endommagée) | TXT, JPG, DOC | Corriger |
| Copie inutile d'un fichier déjà traité | toutes | Supprimer |

Le pack d'origine ne donnait presque que des fichiers à corriger. La copie inutile a été ajoutée pour que les trois boutons servent. Viser environ un tiers de chaque action, jamais plus de trois fois la même de suite.

Les trois premiers fichiers sont des TXT, un par action, pour apprendre sans tutoriel.

Une erreur ne coûte rien : le fichier compte, rapporte 1 $, et un message explique gentiment.

## Les améliorations

| Achat | Prix | Effet visible | Moment attendu, joueur moyen |
| :- | -: | :- | :- |
| Barrette de mémoire | 18 $ | L'analyse passe de 2,4 à 1 seconde | 7e fichier, vers 1 minute |
| Inspecteur 1.1 | 45 $ | Le bouton conseillé est mis en évidence | 21e fichier, vers 3 minutes |
| Souris à molette | 60 $ | Le fichier suivant s'ouvre tout seul | 39e fichier, vers 6 minutes |

Moments tirés d'une simulation simple (trois temps de décision, 75 à 97 % de bonnes réponses) : à remesurer sur la vraie démo. Les valeurs vivent dans `data/balance.json`.

## Le déroulé

1. Démarrage bref du poste, puis un message d'accueil : « Votre mission : traiter 1 000 000 de fichiers. »
2. L'inspecteur s'ouvre sur le premier fichier.
3. Vers le 40e, un message annonce un budget d'automatisation, « en attente d'une autre approbation ».
4. Au 50e, la direction félicite sans augmenter. Bilan (temps, bonnes réponses, argent), « 999 950 fichiers restants », la mention d'une suite à venir, un lien pour donner son avis et un bouton pour recommencer.

## Au programme

- Bureau, icônes, menu Démarrer, barre des tâches, horloge.
- Fenêtres qui se déplacent, se réduisent, s'agrandissent et se ferment.
- Inspecteur, boutique d'améliorations, messagerie avec un seul message, « Non installé » pour le reste.
- Sauvegarde locale, remise à zéro avec confirmation.
- Anglais et français, selon la langue du navigateur, avec un choix dans les réglages.
- Mention « prototype » visible, numéro de version, lien vers les issues GitHub.

## Hors de la démo

Éditeur de règles, automatisation réelle, plusieurs ordinateurs, progression hors ligne, chapitres, comptes, serveur, statistiques envoyées, téléphone, ZIP et EXE. Les sons viennent en dernier, avec un bouton muet, et seulement si le reste est bon.

## Réussite

- Un nouveau joueur traite son premier fichier en moins de 30 secondes, sans aide.
- Il remarque l'effet de chaque achat.
- Il arrive au 50e et veut continuer.

## À trancher par le directeur créatif

- Le nom du système d'exploitation inventé. En attendant : « Panes 98 ».
- Le nom de l'entreprise et du responsable.
- La licence du code. Aucun fichier de licence tant que ce n'est pas choisi.
