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
- **Tsumego** : 6 problèmes (atari vers le bord, double atari, deux filets, point vital, deux yeux). Une mauvaise réponse est réfutée par la meilleure défense blanche ; bouton **Solution**.
- **Règles** : 6 diagrammes (libertés, capture, suicide, ko, deux yeux, comptage).

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | Interface : goban SVG, onglets, logique de partie et de tsumego |
| `engine.js` | Moteur : règles, IA Monte-Carlo (MCTS + RAVE), estimation de territoire. Utilisable dans le navigateur et avec Node |
| `problems.js` | Problèmes de tsumego (généré, ne pas modifier à la main) |
| `tools/solver.js` | Solveur de problèmes de capture |
| `tools/generate.js` | Génère au hasard des filets et doubles ataris à solution unique → `tools/found.json` |
| `tools/build-problems.js` | Construit `problems.js` à partir de `tools/found.json` et des problèmes écrits à la main |
| `tools/test-engine.js` | Tests du moteur de règles |

## Commandes (Node 18+)

```bash
npm test             # tests du moteur
npm run generate     # cherche de nouvelles positions (≈ 5 min)
npm run problems     # reconstruit problems.js
```

## L'IA

Une recherche arborescente Monte-Carlo : pour chaque coup candidat, l'IA joue des milliers de fins de partie au hasard (environ 10 000 par seconde) et garde le coup qui gagne le plus souvent. La variante RAVE partage les statistiques entre coups joués au même endroit, ce qui accélère l'apprentissage. Les niveaux correspondent à 400, 2 500 et 9 000 simulations par coup. Elle abandonne quand elle se sait perdue.

Elle joue autour de 20 à 15 kyu sur 9×9, plus faiblement sur 13×13 : bien pour se remettre en jambes, très loin de KataGo.

## Limites connues

- L'estimation automatique des pierres mortes en fin de partie peut se tromper dans les positions compliquées (d'où la correction au clic).
- Le solveur de tsumego ne considère pour Blanc que les libertés du groupe visé et les captures de pierres noires voisines : suffisant pour les filets et ataris, pas pour des problèmes plus tactiques.
- Seulement 6 problèmes pour l'instant.

## Pistes

- Brancher KataGo (protocole GTP ou moteur d'analyse JSON) pour une vraie IA, avec ses modèles qui imitent un joueur d'un rang donné.
- Lire et écrire des fichiers SGF (parties, collections de problèmes).
- Générer plus de tsumego, ajouter des problèmes de vie et de mort.
- Suivi de progression.
