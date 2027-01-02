# Go_learning

Prototype d'un petit logiciel pour (ré)apprendre le jeu de go, dans le navigateur, sans serveur ni dépendance.

## Lancer

Ouvre `index.html` dans un navigateur (double-clic). Tout tourne en local.

## Ce qu'il y a dedans

- **Partie contre l'IA** sur 9×9 ou 13×13, en Noir ou en Blanc, trois niveaux.
  - Règles complètes : captures, suicide interdit, ko, comptage chinois par aire, komi 7,5.
  - **Indice** : les 3 coups préférés de l'IA avec leur pourcentage de victoire estimé.
  - **Territoires** : estimation de qui possède chaque zone.
  - Jauge de chances de gagner, **Annuler**, et en fin de partie un clic sur un groupe le déclare mort ou vivant.
- **Tsumego** : 335 problèmes sur 10 thèmes et 4 niveaux (Débutant, Intermédiaire, Avancé, Expert), tous vérifiés par solveur.
  - **Choix du niveau et du type d'exercice** : coche un ou plusieurs niveaux et un ou plusieurs thèmes ; la série du jour, l'entraînement et la liste ne proposent que ces problèmes. Le choix est gardé.
  - **Série du jour** : 10 problèmes par jour. Les révisions dues passent en premier, puis les nouveaux problèmes, du plus simple au plus dur, en alternant les thèmes. Un problème raté revient en fin de série, puis le lendemain. Quand la série est finie, **Encore 10** en propose une autre.
  - **Entraînement libre** : autant de problèmes que tu veux, les jamais vus d'abord, puis les révisions ; jamais deux fois de suite le même.
  - **Liste** : tous les problèmes du choix, par niveau puis par thème, avec un point vert (réussi la dernière fois) ou rouge (raté).
  - **Explications** : après chaque problème (réussi, raté ou solution demandée), un panneau s'ouvre sans quitter la page. Il montre la ligne coup par coup sur un petit plateau que l'on fait défiler, avec pour chaque coup ce qu'il fait (atari, libertés restantes, capture, sacrifice, œil, point vital…). Il explique aussi pourquoi un mauvais coup échoue, donne l'idée à retenir pour le thème et montre les pièges les plus tentants. Le bouton **Suivant** est dans le panneau ; on peut le réduire pour revoir le plateau.
  - **Répétition espacée** (boîtes de Leitner) : un problème réussi revient dans 1, 3, 7, 14 puis 30 jours ; un problème raté retourne à zéro et revient le lendemain. Seul le premier essai de la journée compte ; « Solution » compte comme un échec.
  - **Progression** : jours d'affilée, problèmes réussis, taux de réussite par thème. Tout reste dans le navigateur (localStorage).
- **Règles** : 6 diagrammes (libertés, capture, suicide, ko, deux yeux, comptage).

## Les thèmes de tsumego

| Thème | Niveaux | Nombre | Ce qu'on apprend |
|---|---|---|---|
| Capturer | Débutant | 34 | Repérer un groupe en atari |
| Vers le bord | Débutant | 28 | Faire atari du bon côté |
| Double atari | Débutant | 8 | Menacer deux pierres d’un coup |
| Échelle | Intermédiaire | 28 | La chasse en zigzag (shicho) |
| Filet | Intermédiaire | 21 | Bloquer la sortie sans toucher (geta) |
| Prise en retour | Intermédiaire | 24 | Sacrifier pour reprendre plus (snapback) |
| Capture en plusieurs coups | Avancé, Expert | 48 | Réduire les libertés dans le bon ordre |
| Course aux libertés | Intermédiaire à Expert | 42 | Compter et remplir les bonnes libertés (semeai) |
| Tuer | Intermédiaire à Expert | 47 | Le point vital, réduire l’espace d’yeux |
| Vivre | Intermédiaire à Expert | 55 | Se faire deux yeux, miai |

Le niveau dépend du thème et, pour les thèmes longs, du nombre de coups noirs de la solution : par exemple, en vie et mort, 1 coup = Intermédiaire, 2 coups = Avancé, 3 coups ou plus = Expert.

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | Interface : goban SVG, onglets, partie, tsumego, règles |
| `engine.js` | Moteur : règles, IA Monte-Carlo (MCTS + RAVE), estimation de territoire. Utilisable dans le navigateur et avec Node |
| `srs.js` | Répétition espacée, série du jour et choix du problème suivant en entraînement (fonctions pures, testées avec Node) |
| `explain.js` | Explications : décrit chaque coup d'une ligne à partir de la position (libertés, atari, capture, yeux), dit pourquoi un mauvais coup échoue, idée à retenir par thème |
| `problems.js` | Problèmes de tsumego (généré, ne pas modifier à la main) |
| `tools/solver.js` | Solveur de problèmes de capture (ataris, échelles, filets, prises en retour, captures en plusieurs coups, courses aux libertés) |
| `tools/ld-solver.js` | Solveur de vie et de mort : recherche exhaustive dans une zone fermée, jusqu'à la capture ou deux vrais yeux ; les positions qui dépendent d'un ko sont rejetées |
| `tools/generate.js` | Génère des positions par thème et ne garde que celles à solution unique → `tools/found/<thème>.json` |
| `tools/build-problems.js` | Trie les problèmes, leur donne niveau, titre et textes, et écrit `problems.js` |
| `tools/test-*.js` | Tests : moteur, arbres de solution des problèmes, explications, répétition espacée |

## Commandes (Node 18+)

```bash
npm test                                  # tous les tests
node tools/generate.js filet 14 42 90     # thème, nombre de nouveaux problèmes, graine, durée max en secondes
GEN_MIN_DEPTH=2 GEN_MINSZ=4 GEN_MAXSZ=8 node tools/generate.js tuer 20 7 600   # vie et mort plus longue
npm run problems                          # reconstruit problems.js à partir de tools/found/
```

Le générateur complète `tools/found/<thème>.json` sans effacer les problèmes déjà trouvés, pour que la progression enregistrée reste valable. Un problème n'est gardé que s'il a **une seule** bonne première réponse, s'il n'est pas déjà résolu sans jouer, et s'il n'est pas une rotation ou un décalage d'un problème déjà trouvé. Pour la vie et la mort, les murs extérieurs doivent être solides (deux libertés hors de la zone de recherche). Pour les courses aux libertés, il faut que Blanc gagne si Noir ne joue pas : la course est réelle. `build-problems.js` écarte les lignes de plus de 6 coups noirs.

## L'IA

Une recherche arborescente Monte-Carlo : pour chaque coup candidat, l'IA joue des milliers de fins de partie au hasard (environ 10 000 par seconde) et garde le coup qui gagne le plus souvent. La variante RAVE partage les statistiques entre coups joués au même endroit, ce qui accélère l'apprentissage. Les niveaux correspondent à 400, 2 500 et 9 000 simulations par coup. Elle abandonne quand elle se sait perdue.

Pour passer, elle estime le score final : elle devine les pierres mortes à partir de centaines de fins de partie simulées, les retire, puis compte l'aire. Si tu viens de passer et qu'elle gagne selon cette estimation, elle passe aussi et la partie se termine ; elle peut aussi passer la première quand tout est joué. Sinon elle continue.

Elle joue autour de 20 à 15 kyu sur 9×9, plus faiblement sur 13×13 : bien pour se remettre en jambes, très loin de KataGo.

## Limites connues

- L'estimation automatique des pierres mortes en fin de partie peut se tromper dans les positions compliquées (d'où la correction au clic).
- Le solveur de capture ne considère pour Blanc que les libertés du groupe visé et celles des pierres noires voisines faibles (toutes, dans les courses aux libertés) : suffisant pour ces thèmes, pas pour des combinaisons plus larges.
- Les explications sont calculées à partir de la position (libertés, captures, yeux) : elles disent toujours ce qui se passe, mais restent plus simples que le commentaire d'un professeur.
- Les problèmes sont générés automatiquement : justes, mais moins élégants que des problèmes classiques composés à la main.
- Le double atari n'a qu'une dizaine de formes différentes : une fois les pierres inutiles retirées, les positions se ressemblent.
- La progression est liée au navigateur : elle n'est pas partagée entre ton téléphone et ton ordinateur.

## Pistes

- Brancher KataGo (protocole GTP ou moteur d'analyse JSON) pour une vraie IA, avec ses modèles qui imitent un joueur d'un rang donné.
- Lire et écrire des fichiers SGF (parties, collections de problèmes).
- Ajouter des thèmes (connexions et coupes, ko, seki).
- Synchroniser la progression entre appareils.
