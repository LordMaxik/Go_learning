/* Généré par tools/build-problems.js — ne pas modifier à la main. */
window.PROBLEMS = [
 {
  "id": "edge",
  "tag": "Capture · facile",
  "title": "Vers le bord",
  "goal": "Noir joue et capture la pierre blanche.",
  "rows": [
   ".........",
   "..XO.....",
   "...X.....",
   ".........",
   ".........",
   ".........",
   ".........",
   ".........",
   "........."
  ],
  "win": [
   0,
   0,
   5,
   4
  ],
  "tree": {
   "ok": {
    "4,1": {
     "r": "3,0",
     "n": {
      "ok": {
       "2,0": {
        "r": "4,0",
        "n": {
         "ok": {
          "5,0": {
           "r": null
          }
         },
         "bad": {
          "6,0": "5,0",
          "5,1": "5,0",
          "6,1": "5,0"
         }
        }
       },
       "4,0": {
        "r": "2,0",
        "n": {
         "ok": {
          "1,0": {
           "r": null
          }
         },
         "bad": {
          "0,0": "1,0",
          "1,1": "1,0",
          "0,1": "1,0"
         }
        }
       }
      },
      "bad": {
       "1,0": "4,0",
       "5,0": "2,0",
       "1,1": "2,0",
       "5,1": "2,0"
      }
     }
    }
   },
   "bad": {
    "3,0": "4,1",
    "5,1": "4,1",
    "4,0": "4,1",
    "4,2": "4,1",
    "2,0": "4,1",
    "5,0": "4,1",
    "5,2": "4,1"
   }
  },
  "win_msg": "En faisant atari du côté du centre, tu pousses Blanc contre le bord, où il manque de libertés.",
  "miss": "Blanc s’échappe vers le centre : fais atari de l’autre côté."
 },
 {
  "id": "double",
  "tag": "Capture · facile",
  "title": "Double atari",
  "goal": "Noir joue et capture au moins une pierre blanche.",
  "rows": [
   ".........",
   ".........",
   "...X.X...",
   "..XO.OX..",
   ".........",
   ".........",
   ".........",
   ".........",
   "........."
  ],
  "win": [
   1,
   0,
   7,
   4
  ],
  "tree": {
   "ok": {
    "4,3": {
     "r": "3,4",
     "n": {
      "ok": {
       "5,4": {
        "r": null
       }
      },
      "bad": {
       "2,4": "4,4",
       "4,4": "2,4",
       "3,5": "2,4",
       "1,4": "2,4",
       "2,5": "2,4",
       "4,5": "2,4",
       "3,6": "2,4",
       "6,4": "2,4",
       "5,5": "2,4",
       "1,3": "2,4",
       "1,5": "2,4",
       "2,6": "2,4",
       "4,6": "2,4",
       "6,5": "2,4"
      }
     }
    }
   },
   "bad": {
    "3,4": "4,3",
    "5,4": "4,3",
    "4,2": "4,3",
    "4,4": "4,3",
    "2,4": "4,3",
    "3,5": "4,3",
    "6,4": "4,3",
    "5,5": "4,3",
    "2,5": "4,3",
    "4,5": "4,3",
    "6,5": "4,3"
   }
  },
  "win_msg": "Un seul coup met deux pierres en atari : Blanc ne peut en sauver qu’une.",
  "miss": "Cherche un coup qui menace les deux pierres à la fois."
 },
 {
  "id": "net1",
  "tag": "Capture · moyen",
  "title": "Le filet",
  "goal": "Noir joue et capture la pierre blanche.",
  "rows": [
   ".........",
   ".........",
   ".........",
   "....X....",
   "...XO.X..",
   "...X.....",
   ".........",
   ".........",
   "........."
  ],
  "win": [
   2,
   2,
   7,
   6
  ],
  "tree": {
   "ok": {
    "5,5": {
     "r": "5,4",
     "n": {
      "ok": {
       "5,3": {
        "r": "4,5",
        "n": {
         "ok": {
          "4,6": {
           "r": null
          }
         },
         "bad": {
          "3,6": "4,6",
          "5,6": "4,6",
          "4,7": "4,6",
          "3,7": "4,6",
          "5,7": "4,6"
         }
        }
       }
      },
      "bad": {
       "4,5": "5,3",
       "4,6": "5,3",
       "6,3": "4,5",
       "5,2": "4,5",
       "3,6": "4,5",
       "5,6": "4,5",
       "4,2": "4,5",
       "6,2": "4,5"
      }
     }
    }
   },
   "bad": {
    "5,4": "4,5",
    "4,5": "5,4",
    "5,3": "4,5",
    "4,6": "5,4",
    "6,3": "5,4",
    "6,5": "5,4",
    "3,6": "5,4",
    "5,6": "5,4"
   }
  },
  "win_msg": "C’est un filet (geta) : au lieu de faire atari, tu fermes la sortie en diagonale. Blanc est pris quoi qu’il fasse.",
  "miss": "Un atari direct laisse Blanc courir. Essaie de bloquer sa sortie sans le toucher."
 },
 {
  "id": "net2",
  "tag": "Capture · moyen",
  "title": "Filet, deuxième essai",
  "goal": "Noir joue et capture la pierre blanche.",
  "rows": [
   ".........",
   ".........",
   ".........",
   "....X....",
   "..X.OX...",
   ".........",
   ".....X...",
   ".........",
   "........."
  ],
  "win": [
   1,
   2,
   6,
   7
  ],
  "tree": {
   "ok": {
    "3,5": {
     "r": "3,4",
     "n": {
      "ok": {
       "3,3": {
        "r": "4,5",
        "n": {
         "ok": {
          "4,6": {
           "r": "5,5",
           "n": {
            "ok": {
             "6,5": {
              "r": null
             }
            },
            "bad": {
             "7,5": "6,5",
             "6,4": "6,5",
             "6,6": "6,5",
             "7,4": "6,5",
             "7,6": "6,5"
            }
           }
          }
         },
         "bad": {
          "5,5": "4,6",
          "6,5": "4,6",
          "3,6": "5,5",
          "4,7": "5,5",
          "6,4": "5,5",
          "6,6": "5,5",
          "3,7": "5,5",
          "5,7": "5,5"
         }
        }
       }
      },
      "bad": {
       "4,5": "3,3",
       "5,5": "4,5",
       "4,6": "3,3",
       "2,3": "4,5",
       "3,2": "4,5",
       "3,6": "4,5",
       "2,2": "4,5",
       "4,2": "4,5"
      }
     }
    }
   },
   "bad": {
    "3,4": "4,5",
    "4,5": "3,4",
    "3,3": "4,5",
    "5,5": "3,4",
    "4,6": "3,4",
    "2,3": "3,4",
    "2,5": "3,4",
    "3,6": "3,4"
   }
  },
  "win_msg": "Encore un filet : le bon coup ne touche pas la pierre blanche, mais toutes ses fuites sont coupées.",
  "miss": "Blanc s’en sort. Regarde dans quelle direction il veut fuir."
 },
 {
  "id": "kill3",
  "tag": "Vie et mort · facile",
  "title": "Le point vital",
  "goal": "Noir joue et tue le groupe blanc.",
  "rows": [
   "...OX....",
   "OOOOX....",
   "XXXXX....",
   ".........",
   ".........",
   ".........",
   ".........",
   ".........",
   "........."
  ],
  "win": [
   0,
   0,
   5,
   4
  ],
  "tree": {
   "ok": {
    "1,0": {
     "r": null
    }
   },
   "bad": {
    "0,0": "1,0",
    "2,0": "1,0"
   }
  },
  "win_msg": "Le milieu d’un « trois en ligne » est son point vital : Blanc ne pourra plus faire qu’un seul œil.",
  "miss": "Blanc prend le milieu et se fait deux yeux."
 },
 {
  "id": "live3",
  "tag": "Vie et mort · facile",
  "title": "Deux yeux",
  "goal": "Noir joue et fait vivre son groupe.",
  "rows": [
   ".........",
   "OO.......",
   "XXO......",
   ".XO......",
   ".XO......",
   ".XO......",
   "XXO......",
   "OO.......",
   "........."
  ],
  "win": [
   0,
   0,
   4,
   8
  ],
  "tree": {
   "ok": {
    "0,4": {
     "r": null
    }
   },
   "bad": {
    "0,3": "0,4",
    "0,5": "0,4"
   }
  },
  "win_msg": "En jouant au milieu, Noir divise son espace en deux yeux : le groupe est vivant.",
  "miss": "Blanc joue au point vital : Noir n’aura qu’un œil."
 }
];
