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
- **Tsumego** : 37 problèmes sur 8 thèmes et 3 niveaux, tous vérifiés par solveur.
  - **Série du jour** : 10 problèmes par jour. Les révisions dues passent en premier, puis les nouveaux problèmes, du niveau Débutant au niveau Vie et mort, en alternant les thèmes. Un problème raté revient en fin de série, puis le lendemain. Quand la série est finie, **Encore 10 problèmes** en propose une autre.
  - **Répétition espacée** (boîtes de Leitner) : un problème réussi revient dans 1, 3, 7, 14 puis 30 jours ; un problème raté retourne à zéro et revient le lendemain. Seul le premier essai de la journée compte ; « Solution » compte comme un échec.
  - **Bibliothèque** : tous les problèmes par niveau, avec un point vert (réussi la dernière fois) ou rouge (raté).
  - **Progression** : jours d'affilée, problèmes réussis, taux de réussite par thème. Tout reste dans le navigateur (localStorage).
  - Une mauvaise réponse est réfutée par la meilleure défense blanche ; bouton **Solution**.
- **Règles** : 6 diagrammes (libertés, capture, suicide, ko, deux yeux, comptage).

## Les thèmes de tsumego

| Niveau | Thème | Nombre | Ce qu'on apprend |
|---|---|---|---|
| Débutant | Capturer | 5 | Repérer un groupe en atari |
| Débutant | Vers le bord | 4 | Faire atari du bon côté |
| Débutant | Double atari | 4 | Menacer deux pierres d'un coup |
| Intermédiaire | Échelle | 4 | La chasse en zigzag (shicho) |
| Intermédiaire | Filet | 5 | Bloquer la sortie sans toucher (geta) |
| Intermédiaire | Prise en retour | 3 | Sacrifier pour reprendre plus (snapback) |
| Vie et mort | Tuer | 6 | Le point vital, réduire l'espace d'yeux |
| Vie et mort | Vivre | 6 | Se faire deux yeux |

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | Interface : goban SVG, onglets, partie, tsumego, règles |
| `engine.js` | Moteur : règles, IA Monte-Carlo (MCTS + RAVE), estimation de territoire. Utilisable dans le navigateur et avec Node |
| `srs.js` | Répétition espacée et série du jour (fonctions pures, testées avec Node) |
| `problems.js` | Problèmes de tsumego (généré, ne pas modifier à la main) |
| `tools/solver.js` | Solveur de problèmes de capture (ataris, échelles, filets, prises en retour) |
| `tools/ld-solver.js` | Solveur de vie et de mort : recherche exhaustive dans une zone fermée, jusqu'à la capture ou deux vrais yeux ; les positions qui dépendent d'un ko sont rejetées |
| `tools/generate.js` | Génère des positions par thème et ne garde que celles à solution unique → `tools/found/<thème>.json` |
| `tools/build-problems.js` | Choisit les problèmes, leur donne niveau, titre et explications, et écrit `problems.js` |
| `tools/test-*.js` | Tests : moteur, arbres de solution des problèmes, répétition espacée |

## Commandes (Node 18+)

```bash
npm test                                  # tous les tests
node tools/generate.js filet 14 42 90     # thème, nombre voulu, graine, durée max en secondes
npm run problems                          # reconstruit problems.js à partir de tools/found/
```

Un problème n'est gardé que s'il a **une seule** bonne première réponse, s'il n'est pas déjà résolu sans jouer, et s'il n'est pas une rotation ou un décalage d'un problème déjà trouvé. Pour la vie et la mort, les murs extérieurs doivent être solides (deux libertés hors de la zone de recherche).

## L'IA

Une recherche arborescente Monte-Carlo : pour chaque coup candidat, l'IA joue des milliers de fins de partie au hasard (environ 10 000 par seconde) et garde le coup qui gagne le plus souvent. La variante RAVE partage les statistiques entre coups joués au même endroit, ce qui accélère l'apprentissage. Les niveaux correspondent à 400, 2 500 et 9 000 simulations par coup. Elle abandonne quand elle se sait perdue.

Pour passer, elle estime le score final : elle devine les pierres mortes à partir de centaines de fins de partie simulées, les retire, puis compte l'aire. Si tu viens de passer et qu'elle gagne selon cette estimation, elle passe aussi et la partie se termine ; elle peut aussi passer la première quand tout est joué. Sinon elle continue.

Elle joue autour de 20 à 15 kyu sur 9×9, plus faiblement sur 13×13 : bien pour se remettre en jambes, très loin de KataGo.

## Limites connues

- L'estimation automatique des pierres mortes en fin de partie peut se tromper dans les positions compliquées (d'où la correction au clic).
- Le solveur de tsumego ne considère pour Blanc que les libertés du groupe visé et les captures de pierres noires voisines : suffisant pour les filets et ataris, pas pour des problèmes plus tactiques.
- Les problèmes sont générés automatiquement : justes, mais moins élégants que des problèmes classiques composés à la main.
- Le double atari n'a que 4 formes différentes : une fois les pierres inutiles retirées, les positions se ressemblent toutes.
- La progression est liée au navigateur : elle n'est pas partagée entre ton téléphone et ton ordinateur.

## Pistes

- Brancher KataGo (protocole GTP ou moteur d'analyse JSON) pour une vraie IA, avec ses modèles qui imitent un joueur d'un rang donné.
- Lire et écrire des fichiers SGF (parties, collections de problèmes).
- Ajouter des thèmes (connexions et coupes, ko, seki) et des problèmes de vie et de mort plus longs.
- Synchroniser la progression entre appareils.
