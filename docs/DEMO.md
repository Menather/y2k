# La démo : 50 fichiers

Le joueur est embauché en décembre 1999 pour traiter un million de fichiers. La démo s'arrête au 50e, et les 50 sont traités à la main. Elle répond à une seule question : est-ce agréable d'examiner un fichier, de décider, d'être payé et d'améliorer son poste ?

Durée visée : 5 à 10 minutes. Navigateur sur ordinateur, à partir de 1280 × 720.

## Un fichier

1. Il s'ouvre dans File Inspector : nom, extension, taille, chemin.
2. Un aperçu montre son contenu, comme un vrai fichier : texte numéroté, page, feuille de calcul ou photo.
3. L'analyse tourne 2,4 secondes, puis affiche le problème en une phrase claire et le marque en rouge dans le fichier. Lire l'aperçu n'est jamais nécessaire pour décider.
4. Le joueur choisit : Valider, Corriger ou Supprimer.
5. Il est payé, le compteur avance, un message court répond, et il ouvre le suivant.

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
| File Inspector 1.1 | 45 $ | Le bouton conseillé est mis en évidence | 21e fichier, vers 3 minutes |
| Souris à molette | 60 $ | Le fichier suivant s'ouvre tout seul | 39e fichier, vers 6 minutes |

Moments tirés d'une simulation simple (trois temps de décision, 75 à 97 % de bonnes réponses) : à remesurer sur la vraie démo. Les valeurs vivent dans `data/balance.json`.

## Le déroulé

1. Écran de démarrage bref, « MillenniOS — Making the future compatible. », puis un message d'accueil : « Your assignment: process 1,000,000 files. »
2. File Inspector s'ouvre sur le premier fichier.
3. Vers le 40e, un message annonce un budget d'automatisation, « pending further approval ».
4. Au 50e, la direction félicite sans augmenter. Bilan (temps, bonnes réponses, argent), « 999,950 files remaining », la mention d'une suite à venir, un lien pour donner son avis et un bouton pour recommencer.

## Au programme

- MillenniOS 99 : bureau, icônes, menu Démarrer, barre des tâches, horloge.
- Fenêtres qui se déplacent, se réduisent, s'agrandissent et se ferment.
- File Inspector, boutique d'améliorations, messagerie qui garde seulement le dernier message de la direction, « Not installed » pour le reste, dont MillenniOS Explorer et Task Manager.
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
