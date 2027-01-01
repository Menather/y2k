# Le jeu : le tutoriel, puis des disques

Le joueur est embauché en décembre 1999 pour traiter un million de fichiers. Il n'y a pas de chapitres : un tutoriel de 50 fichiers traités à la main, puis des disques, de plus en plus gros. On reçoit un disque, on le nettoie, on passe au suivant.

Jouable aujourd'hui : le tutoriel (disque C:, mercredi 1er décembre 1999), le premier disque (D:, lundi 6 décembre, 1 000 fichiers), le deuxième (E:, jeudi 9 décembre, 2 500 fichiers), le troisième (F:, lundi 13 décembre, 5 000 fichiers), le quatrième (G:, jeudi 16 décembre, 10 000 fichiers), le cinquième (H:, lundi 20 décembre, 20 000 fichiers), le sixième (I:, jeudi 23 décembre, 40 000 fichiers), le septième (J:, lundi 27 décembre, 75 000 fichiers), le huitième (K:, mercredi 29 décembre, 125 000 fichiers), le neuvième (L:, jeudi 30 décembre, 225 000 fichiers) et le dixième (M:, vendredi 31 décembre, 496 400 fichiers). Il reste alors 50 fichiers, pour la disquette finale. Le jeu complet doit durer au moins 5 heures ; la liste des disques est dans le document du directeur créatif.

# Le tutoriel : 50 fichiers

Il répond à une seule question : est-ce agréable d'examiner un fichier, de décider, d'être payé et d'améliorer son poste ?

Durée visée : 5 à 10 minutes. Navigateur sur ordinateur, à partir de 1280 × 720, ou sur téléphone tenu debout.

## Les dossiers

Les 50 fichiers sont rangés dans une arborescence, sur le disque C:, de 3 à 6 fichiers par dossier. MillenniOS Explorer la montre.

1. Le joueur commence dans le dossier le plus profond, avec les quatre fichiers d'apprentissage. Il peut aller où il veut.
2. Un double-clic ouvre un fichier dans File Inspector. Le suivant du même dossier s'ouvre ensuite depuis File Inspector.
3. Un dossier fini est coché, et l'explorateur remonte jusqu'au premier dossier où il reste du travail.
4. Chaque dossier affiche le nombre de fichiers à traiter, sous-dossiers compris. Le disque est fini quand tout est coché.

Une copie est toujours dans le même dossier que son original, et cet original n'a pas de problème : l'ordre choisi ne piège jamais le joueur.

C'est la boucle de chaque disque.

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

1. Écran de démarrage bref, « MillenniOS — Making the future compatible. », puis écran de connexion : « Login » reprend la partie, « Settings » permet de la recommencer. Il ne revient qu'à la prochaine ouverture du jeu. Mr Sylvester accueille ensuite le joueur dans MillenniOS Explorer. Il est à côté de lui et parle dans une bulle : ce n'est pas un message.
2. Il guide les quatre premiers fichiers, en entourant ce qu'il faut regarder ou cliquer, montre les améliorations, puis laisse le joueur se débrouiller. « Skip training » passe le tutoriel. Le message de bienvenue reste à lire dans la messagerie.
3. Vers le 40e, un message annonce un budget d'automatisation, « pending further approval ».
4. Au 50e, la direction félicite sans augmenter. Bilan (temps, bonnes réponses, argent), « 999,950 files remaining », un lien pour donner son avis, et « Come back on Monday » pour recevoir le premier disque.

Mr Sylvester est un grand patron pour qui le profit passe avant tout, même avant l'indécent, avec un calme parfait. Il reste poli avec le joueur, et c'est de lui qu'on rit, jamais des victimes. Personnage original : ni portrait d'une personne réelle, ni reprise d'un personnage existant.

# Le premier disque : D:, 1 000 fichiers

L'ordinateur redémarre le lundi 6. L'argent repart de zéro, les améliorations de File Inspector restent. Les fichiers sont rangés dans 20 dossiers, par service. Deux problèmes nouveaux, à corriger : une mise en page abîmée (DOC) et une taille d'image fausse dans les métadonnées (JPG).

## AutoExec 2000

1. Mr Sylvester offre le premier script, TXT_CLEANUP_v1.0, guide sa réparation et montre comment changer de dossier. Les cinq autres s'achètent : DOC, XLS, JPG, copies inutiles, fichiers sains.
2. Un script a un à trois blocs manquants. Le joueur choisit chaque bloc parmi trois, enregistre, choisit un dossier et lance.
3. Un bloc faux n'est jamais puni : « Error: 0 files processed », puis le bloc est grisé et ne se choisit plus.
4. Le script traite les fichiers un par un : mosaïque des tailles, journal, temps restant. Il paie comme le travail à la main, moins 8 % de frais.
5. Le joueur peut continuer à la main pendant ce temps.
6. La durée dépend du type de fichier : 2 secondes pour un TXT, 2,5 pour un JPG, 3 pour un XLS, 3,5 pour un DOC.
7. Dix améliorations de scripts, petites et peu chères : quatre fois « 25% faster » pour tous les scripts, « 50% faster » pour chaque type de fichier, la licence des sous-dossiers et celle d'un second script à la fois. Avec les scripts, le joueur a quelque chose à acheter toutes les minutes environ, jusqu'à la 17e.
8. Les améliorations du travail à la main sont dans File Inspector, celles des scripts dans AutoExec 2000. Deux accélèrent l'analyse à la main sur D:.
9. Dans chacun, scripts et améliorations se vendent un par un : seuls le prochain script et la prochaine amélioration sont visibles, avec ce qui est déjà acheté. Dès que le joueur a de quoi, le nom passe en gras et le prix en vert.
10. Dès que deux scripts peuvent tourner ensemble, chaque script réparé a une case à cocher. « Run (3) » lance d'un coup les scripts cochés sur le dossier choisi, tant qu'il y a de la place. On en coche au plus autant que les licences en autorisent ensemble ; les autres cases sont alors grisées. Ils restent cochés pour le dossier suivant.

Un script qui tourne continue quand le joueur change d'onglet. Rien ne tourne quand le jeu est fermé.

## Les plantages

Au hasard, environ une fois par minute de script, un script plante sur un fichier. Il passe au suivant et rien n'est perdu. Le fichier rejoint la liste « Crashed files », et seul le joueur peut le traiter, payé sans frais. De l'un, on passe au suivant même s'il est dans un autre dossier. Le disque n'est fini que quand la liste est vide.

Durée simulée : 19 à 27 minutes, dont environ 220 fichiers à la main. Prix, durées et fréquence des plantages vivent dans `data/balance.json`.

# Le deuxième disque : E:, 2 500 fichiers

Le joueur garde son argent, ses scripts et ses améliorations. Les fichiers sont rangés dans 30 dossiers, par service. Nouveauté : les ZIP, environ un tiers des fichiers.

1. Mr Sylvester présente le disque, puis les ZIP, en deux bulles. Rien n'est bloqué.
2. L'aperçu d'un ZIP montre les fichiers qu'il contient. Son en-tête annonce un nombre de fichiers : s'il est faux, il faut corriger.
3. Au début, aucun script du joueur ne corrige les ZIP. Il les traite à la main jusqu'à pouvoir acheter ZIP_HEADER_CHECK_v1.0, trois blocs à poser, qui valide les bons et corrige les autres.
4. Treize améliorations de scripts suivent celles de D:, avec les mêmes effets : vitesse, vitesse par type, troisième script à la fois.
5. Dans File Inspector, trois améliorations accélèrent l'analyse, et deux font chercher un autre dossier : quand celui du joueur est fini, File Inspector cherche 4 secondes, puis 2, et ouvre le premier fichier à traiter du dossier suivant. Ouvrir l'explorateur ou un fichier arrête la recherche. La souris à molette, elle, reste dans le dossier.
6. Un script plante moins souvent par fichier, pour rester vers un plantage par minute.

Durée simulée : 15 à 25 minutes, 20 pour un joueur moyen, dont environ 230 fichiers à la main. Un achat toutes les minutes environ, le dernier vers la 17e.

# Le troisième disque : F:, 5 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 40 dossiers, par service. Nouveauté : les EXE, environ un tiers des fichiers.

1. Mr Sylvester présente le disque, puis les EXE, en deux bulles.
2. L'aperçu d'un EXE montre ses octets, où se lisent quelques phrases, puis qui l'a signé et jusqu'à quand. Signature de la Worldwide Company encore valable : valider. Expirée : corriger. Signé par un inconnu : supprimer, sans que ce soit une copie.
3. EXE_SIG_SCAN_v1.0, trois blocs à poser, fait ces trois actions.
4. Dix-huit améliorations de scripts, dont un quatrième script à la fois, et une dernière pour la recherche d'un autre dossier, qui passe à 0,8 seconde.
5. Aucun script ne corrige les années d'un DOC. Elles sont plus rares ici, pour que les fichiers à la main n'augmentent pas avec la taille du disque.

Durée simulée : 16 à 26 minutes, 21 pour un joueur moyen, dont environ 210 fichiers à la main. Un achat toutes les minutes environ, le dernier vers la 17e.

# Le quatrième disque : G:, 10 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 50 dossiers, par service. Nouveauté : les DLL, presque la moitié des fichiers.

1. Mr Sylvester présente le disque, puis les DLL, en deux bulles.
2. L'aperçu d'une DLL montre les fichiers dont elle a besoin, trouvés ou non sur le disque. Tous là : valider. Un ou deux manquent : corriger, ce qui les restaure.
3. DLL_DEP_CHECK_v1.0, trois blocs à poser, compte les fichiers manquants, puis valide ou corrige.
4. Dix-neuf améliorations de scripts, dont un cinquième script à la fois.
5. Sept améliorations dans File Inspector : un fichier bien traité à la main y paie 100 % de plus, trois fois, puis 25 % de plus, quatre fois. Une mauvaise réponse paie toujours 1 $. Elles gardent un achat à attendre quand les scripts ont fini.
6. Un script plante encore moins souvent par fichier, pour rester vers un plantage par minute.

Durée simulée : 21 à 31 minutes, 25 pour un joueur moyen, dont environ 220 fichiers à la main. Un achat toutes les 30 secondes environ jusqu'à la 13e minute, puis toutes les 2 à 3 minutes, le dernier 2 à 3 minutes avant la fin.

# Le cinquième disque : H:, 20 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 60 dossiers, par service. Nouveauté : les DAT, presque la moitié des fichiers.

1. Mr Sylvester présente le disque, puis les DAT, en deux bulles.
2. L'aperçu d'un DAT montre ses premiers octets. Ils révèlent un autre type : corriger, ce qui donne au fichier sa vraie extension. Il est vide, 0 KB : supprimer. Ce sont de simples données : valider.
3. DAT_FILE_ANALYSIS_v1.0, trois blocs à poser, fait ces trois choses. Le journal dit le type retrouvé : « Renamed to JPG ».
4. Quelques DAT ne ressemblent à rien de connu. Comme l'annonce le script, ils sont laissés au joueur, qui les valide. Ils remplacent les DOC à deux chiffres, absents de ce disque.
5. Vingt améliorations de scripts, dont un sixième script à la fois, et sept de la paie à la main, 20 % chacune.
6. Six dernières améliorations de la paie à la main, 10 % chacune, pour que le joueur rapide ait aussi de quoi acheter. Un joueur plus lent ne les achète pas toutes ici : elles restent en vente sur le disque suivant.

Durée simulée : 23 à 31 minutes, 26 pour un joueur moyen, dont environ 205 fichiers à la main. Un achat toutes les 40 secondes environ jusqu'à la 17e minute, puis au plus 3 à 4 minutes entre deux achats, le dernier dans la dernière minute.

# Le sixième disque : I:, 40 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 80 dossiers, par service. Pas de nouveau type de fichier : la nouveauté est un stagiaire, Kevin.

1. Mr Sylvester présente le disque, puis annonce le stagiaire, en deux bulles. MillenniChat apparaît sur le bureau.
2. Kevin s'embauche dans MillenniChat. Le joueur lui confie un dossier ; il y passe tous les scripts réparés, l'un après l'autre, puis le dit dans la discussion. La messagerie propose le dossier suivant : un clic suffit pour l'envoyer. Il n'en change jamais seul.
3. Il travaille deux fois moins vite que le joueur, un script à la fois, sans prendre de place parmi les siens. Il paie comme eux, moins les frais. Un script qui plante chez lui laisse aussi le fichier au joueur.
4. Ses neuf améliorations se vendent dans la discussion, une par une : huit fois 15 % plus vite, et le badge, qui lui ouvre les services entiers. Chaque achat le fait réagir.
5. Dans File Inspector, une carte dit s'il attend un dossier, et s'il y a de quoi l'embaucher ou le former.
6. Seize améliorations de scripts, dont un septième script à la fois, et six de la paie à la main, 10 % chacune.
7. Ce qu'aucun script ne sait faire : quelques DAT inconnus, à valider, et quelques DOC avec une année sur deux chiffres, à corriger.

Les règles et la messagerie acceptent plusieurs stagiaires, chacun avec ses améliorations et sa discussion.

Durée simulée : 19 à 35 minutes, 25 pour un joueur moyen, dont environ 190 fichiers à la main, 110 lancements et 15 dossiers confiés. L'embauche vers la 4e minute, puis un achat toutes les 50 secondes environ, le dernier dans la dernière minute.

# Le septième disque : J:, 75 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 100 dossiers, par service. Pas de nouveau type de fichier, mais plus de DLL que du reste. La nouveauté : Kevin change de dossier tout seul.

1. Mr Sylvester présente le disque, puis annonce la leçon, en deux bulles.
2. Avec la leçon « Initiative », Kevin cherche lui-même un dossier dès qu'il n'a plus rien à faire. Il y met 3 minutes. Six autres leçons ramènent la recherche à 120, 75, 40, 20, 8, puis 2 secondes.
3. Un joueur pressé peut toujours lui confier un dossier pendant qu'il cherche. Stop lui demande d'attendre : il ne cherche plus avant d'avoir fini un autre dossier confié.
4. Sa recherche se voit dans la discussion, avec son temps restant, et dans File Inspector. Elle continue fenêtres fermées, et dans un autre onglet. Sur un disque suivant, il s'y met dès l'arrivée.
5. Six leçons, une sur deux, le rendent 15 % plus rapide.
6. Seize améliorations de scripts, et six de la paie à la main, 10 % chacune. Un joueur moyen ou lent n'achète pas tout ici : le reste passe en vente sur le disque suivant. Toujours sept scripts à la fois.
7. Un seul stagiaire : les suivants arrivent sur K:.

Durée simulée : 17 à 33 minutes, 23 pour un joueur moyen, dont environ 185 fichiers à la main, 90 lancements et seulement 4 dossiers confiés. « Initiative » dans la première minute, la dernière leçon de recherche vers la 15e, un achat toutes les 45 secondes environ.

# Le huitième disque : K:, 125 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 125 dossiers, par service. Pas de nouveau type de fichier, mais une grande part de DLL. La nouveauté : une équipe. Trois stagiaires rejoignent Kevin. Leurs noms, leurs caractères et leurs leçons sont proposés au directeur créatif, pas encore validés.

1. Mr Sylvester présente le disque, puis les candidats, en deux bulles.
2. Le disque a pris l'eau : tous les scripts, ceux du joueur et ceux des stagiaires, y prennent deux fois plus de temps.
3. Les candidats se présentent un par un dans MillenniChat : l'embauche du premier montre le suivant.
4. Ils arrivent déjà formés : ils prennent un service entier, et trouvent seuls le suivant. Tiffany, très organisée, cherche 30 secondes. Walter, retraité revenu au bureau, est le plus lent et cherche 90 secondes. Brad, le sportif, est le plus rapide et cherche 60 secondes.
5. Chacun a son visage, sa façon d'écrire et ses six leçons : quatre fois 25 % plus vite, et la recherche raccourcie, à 5 secondes environ à la fin. Walter a trois leçons de chaque.
   À partir de deux stagiaires embauchés, chacun a une case à cocher. « Send (3) » envoie d'un coup ceux qui sont cochés : chacun reçoit un dossier différent, ou tous le même si le joueur en a choisi un.
6. Deux stagiaires ne prennent jamais le même service, tant qu'il en reste un libre. Ensuite, ils aident un collègue dans le dossier où il reste le plus à faire.
7. Dans la liste des contacts, un $ signale celui qu'il y a de quoi embaucher ou former. Un stagiaire qui enchaîne seul ses dossiers ne fait plus de bruit.
8. Seize améliorations de scripts, et six de la paie à la main, 5 % chacune, de plus en plus chères : elles occupent les joueurs rapides, et restent en vente sur le disque suivant. Toujours sept scripts à la fois.

Durée simulée : 21 à 40 minutes, 31 pour un joueur moyen, dont environ 350 fichiers à la main, 50 lancements et 3 dossiers confiés. Tiffany dans la première minute, Walter vers la 3e, Brad vers la 12e, puis un achat toutes les 40 secondes environ, le dernier dans la dernière minute.

# Le neuvième disque : L:, 225 000 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 150 dossiers, par service de 7 500 fichiers environ. Pas de nouveau type de fichier. La nouveauté : les trois derniers stagiaires, qui portent l'équipe à sept. Leurs noms, leurs caractères et leurs leçons sont proposés au directeur créatif, pas encore validés.

1. Mr Sylvester présente le disque, puis les candidats, en deux bulles.
2. Le disque est venu à pied, il est épuisé : tous les scripts y prennent cinq fois plus de temps.
3. Crystal, voyante, cherche son service en 20 secondes. Gary, persuadé que l'an 2000 est un complot, est rapide mais cherche 100 secondes. Biscuit est une chienne, la plus rapide de tous, et cherche 60 secondes.
4. Ils s'embauchent un par un et arrivent déjà formés, comme sur K:. Chacun a six leçons : quatre fois 25 % plus vite, deux fois une recherche raccourcie.
5. Dans MillenniChat, au-delà de quatre contacts, chacun tient sur une ligne. Sur téléphone, les sept visages restent de front.
6. Seize améliorations de scripts, et six de la paie à la main, 3 % chacune et de plus en plus chères, pour les joueurs rapides. Toujours sept scripts à la fois.
7. Les fichiers que seul le joueur sait traiter sont plus rares en proportion que sur K:, environ 80, pour que le disque ne finisse pas par une longue série à la main.

Durée simulée : 37 à 53 minutes, 45 pour un joueur moyen, dont environ 600 fichiers à la main, 40 lancements et 3 dossiers confiés. Crystal dans la première minute, Gary vers la 9e, Biscuit vers la 21e, un achat toutes les 55 secondes environ, le dernier 5 minutes avant la fin.

# Le dixième disque : M:, 496 400 fichiers

Le joueur garde tout. Les fichiers sont rangés dans 330 dossiers, par service de 7 500 fichiers environ. Ni nouveau type de fichier, ni nouveau stagiaire : on regarde l'équipe finir, et on traite les plantages. L'attente est voulue.

1. Mr Sylvester présente le disque, puis le fauteuil d'où regarder, en deux bulles.
2. Le disque tourne lentement, comme les gens importants : tous les scripts y prennent sept fois plus de temps.
3. Une dernière leçon pour chacun des sept stagiaires, 10 % plus vite. Seize améliorations de scripts, 2 % chacune, et six de la paie à la main, 2 % chacune et de plus en plus chères, pour les joueurs rapides.
4. Un plantage par minute environ. Dans File Inspector, quand il n'y a rien à acheter dans AutoExec 2000, sa carte devient « Crashed files » : un clic ouvre le premier fichier planté, et les autres suivent. Cela vaut pour tous les disques, comme la règle suivante.
5. La recherche automatique d'un autre dossier mène d'abord aux fichiers plantés.
6. Ce qu'aucun script ne sait faire se limite aux plantages et à quelques DAT inconnus, environ 100 fichiers en tout.
7. Au bilan, « 50 files remaining ». Mr Sylvester les garde dans un tiroir fermé à clé : la disquette n'est pas encore jouable. Le bilan propose de donner son avis ou de recommencer.

Durée simulée : 80 à 87 minutes, 83 pour un joueur moyen, dont environ 1 250 fichiers à la main et 47 lancements. Un achat toutes les 2 minutes environ jusqu'à la 40e, puis toutes les 5 à 10 minutes.

Jeu complet, du tutoriel à M: : 5 h 20 à 5 h 35 pour un joueur moyen, 4 h 35 pour un joueur rapide, 6 h 10 pour un joueur lent, sans compter la lecture des messages.

# Sur téléphone

Les règles, les textes et le rythme sont les mêmes ; la version ordinateur ne change pas.

1. Le téléphone se tient debout. Couché, un message demande de le redresser, et la partie continue dessous.
2. Un programme à la fois, en plein écran. La barre des tâches passe de l'un à l'autre, par leurs icônes.
3. Un appui ouvre une icône, un dossier, un fichier ou un morceau, au lieu d'un double-clic.
4. File Inspector a deux onglets, « File » et « Upgrades ». AutoExec 2000 en a trois, « Scripts », « Upgrades » et « Run ». Un $ sur un onglet : il y a de quoi y acheter.
5. MillenniOS Explorer montre un dossier à la fois, sans l'arborescence.
6. L'aperçu d'un fichier va tout seul jusqu'au problème, une fois l'analyse finie.
7. MillenniChat montre les contacts, la discussion, puis les boutons. Pas d'onglets. Dès trois contacts, leurs visages se rangent de front.
8. Mr Sylvester parle sous ce qu'il montre, ou au-dessus, et ouvre le bon onglet.

# Au programme

- MillenniOS 99 : bureau, icônes, menu Démarrer, barre des tâches, horloge.
- Fenêtres qui se déplacent, se réduisent, s'agrandissent et se ferment. Un programme s'ouvre à côté des autres quand il y a la place, sinon décalé, jamais parfaitement aligné.
- MillenniOS Explorer et l'arborescence du disque.
- File Inspector, boutique d'améliorations, messagerie qui garde seulement le dernier message de la direction, « Not installed » pour le reste, dont Task Manager.
- MillenniAmp : trois thèmes originaux de deux à trois minutes, au choix du joueur. Le morceau choisi tourne en boucle, sans jamais passer tout seul au suivant. La musique est de fond : elle démarre avec le bureau, au premier clic ou à la première touche, sauf si le joueur l'avait arrêtée avec Stop. Elle se coupe sans couper les sons, et continue quand la fenêtre est fermée.
- Sauvegarde locale, remise à zéro avec confirmation.
- Textes en anglais seulement.
- Mention « prototype » visible, numéro de version, lien vers les issues GitHub.

# Pas encore, ou jamais

Pas encore : la disquette finale. Jamais : progression quand le jeu est fermé, chapitres, comptes, serveur, statistiques envoyées.

# Réussite

- Un nouveau joueur traite son premier fichier en moins de 30 secondes, sans aide.
- Il remarque l'effet de chaque achat.
- Il arrive au 50e et veut continuer.

# À trancher par le directeur créatif

- La licence du code. Aucun fichier de licence tant que ce n'est pas choisi.
