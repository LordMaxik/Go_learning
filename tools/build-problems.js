/* Construit problems.js à partir des positions trouvées par tools/generate.js
   (tools/found/<thème>.json) : choisit des problèmes répartis du plus simple au plus
   long, leur donne un niveau, un titre et des explications. */
const fs = require('fs'), path = require('path');

const THEMES = [
  { kind: 'capture1', level: 1, take: 5, name: 'Capturer',
    goal: 'Un groupe blanc n’a plus qu’une liberté. Capture-le.',
    win: 'Une pierre sans liberté est retirée du plateau : elle devient ton prisonnier.',
    miss: 'Ce coup ne capture rien. Cherche le groupe blanc qui n’a plus qu’une seule liberté.' },
  { kind: 'bord', level: 1, take: 4, name: 'Vers le bord',
    goal: 'Noir joue et capture la pierre blanche.',
    win: 'En faisant atari du côté du centre, tu pousses Blanc contre le bord, où il manque de libertés.',
    miss: 'Blanc s’échappe vers le centre. Fais atari de l’autre côté.' },
  { kind: 'double', level: 1, take: 4, name: 'Double atari',
    goal: 'Noir joue et capture une pierre blanche.',
    win: 'Un seul coup met deux pierres en atari : Blanc ne peut en sauver qu’une.',
    miss: 'Cherche un coup qui menace les deux pierres à la fois.' },
  { kind: 'echelle', level: 2, take: 4, name: 'Échelle',
    goal: 'Noir joue et capture la pierre blanche.',
    win: 'C’est une échelle (shicho) : chaque atari force Blanc à fuir en zigzag jusqu’à ce qu’il soit pris.',
    miss: 'Blanc s’échappe. Fais atari du côté qui le pousse vers tes pierres et le bord.' },
  { kind: 'filet', level: 2, take: 5, name: 'Filet',
    goal: 'Noir joue et capture la pierre blanche.',
    win: 'C’est un filet (geta) : au lieu de faire atari, tu fermes la sortie. Blanc est pris quoi qu’il fasse.',
    miss: 'Un atari direct laisse Blanc courir. Essaie de bloquer sa sortie sans le toucher.' },
  { kind: 'snap', level: 2, take: 3, name: 'Prise en retour',
    goal: 'Noir joue et capture des pierres blanches.',
    win: 'Tu sacrifies une pierre : Blanc la prend, mais il se retrouve lui-même en atari et tu reprends tout.',
    miss: 'Un atari ordinaire ne suffit pas. Ose sacrifier une pierre là où Blanc devra la prendre.' },
  { kind: 'tuer', level: 3, take: 6, name: 'Tuer',
    goal: 'Noir joue et tue le groupe blanc.',
    win: 'Blanc ne peut plus faire deux yeux : son groupe est mort.',
    miss: 'Blanc se fait deux yeux. Cherche le point vital de son espace.' },
  { kind: 'vivre', level: 3, take: 6, name: 'Vivre',
    goal: 'Noir joue et fait vivre son groupe.',
    win: 'Ton groupe aura forcément deux yeux : il est vivant.',
    miss: 'Blanc occupe le point vital et ton groupe n’aura qu’un œil.' }
];
const LEVELS = ['', 'Débutant', 'Intermédiaire', 'Vie et mort'];

const hash = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
function windowOf(rows, extra) {
  let x0 = 9, y0 = 9, x1 = -1, y1 = -1;
  const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') add(x, y); }));
  (extra || []).forEach(([x, y]) => add(x, y));
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(8, x1 + 1); y1 = Math.min(8, y1 + 1);
  while (x1 - x0 < 4) { if (x0 > 0) x0--; if (x1 - x0 < 4 && x1 < 8) x1++; }
  while (y1 - y0 < 4) { if (y0 > 0) y0--; if (y1 - y0 < 4 && y1 < 8) y1++; }
  return [x0, y0, x1, y1];
}
/* every point that appears in the answer tree, so that the crop shows all of them */
function treePoints(node, out = []) {
  const add = k => { if (k && k !== 'pass') out.push(k.split(',').map(Number)); };
  for (const [k, nx] of Object.entries(node.ok)) { add(k); add(nx.r); if (nx.n) treePoints(nx.n, out); }
  for (const [k, w] of Object.entries(node.bad)) { add(k); add(w); }
  return out;
}
/* pick `take` items spread over the list sorted from simplest to longest */
function spread(list, take) {
  const sorted = list.slice().sort((a, b) => a.depth - b.depth || Object.keys(a.tree.bad).length - Object.keys(b.tree.bad).length);
  if (sorted.length <= take) return sorted;
  const out = [];
  for (let k = 0; k < take; k++) out.push(sorted[Math.round(k * (sorted.length - 1) / (take - 1))]);
  return out;
}

const probs = [];
for (const th of THEMES) {
  const file = path.join(__dirname, 'found', th.kind + '.json');
  if (!fs.existsSync(file)) { console.warn('manquant : ' + file); continue; }
  const chosen = spread(JSON.parse(fs.readFileSync(file)), th.take);
  chosen.forEach((c, k) => probs.push({
    id: th.kind + '-' + hash(c.rows.join('')),
    theme: th.kind, themeName: th.name, level: th.level, levelName: LEVELS[th.level],
    title: th.name + ' ' + (k + 1), goal: th.goal, win_msg: th.win, miss: th.miss,
    rows: c.rows, win: windowOf(c.rows, (c.zone || []).concat(treePoints(c.tree))), depth: c.depth, tree: c.tree
  }));
}
fs.writeFileSync(path.join(__dirname, '..', 'problems.js'),
  '/* Généré par tools/build-problems.js — ne pas modifier à la main. */\nwindow.PROBLEMS = ' + JSON.stringify(probs) + ';\n' +
  'window.THEMES = ' + JSON.stringify(THEMES.map(t => ({ kind: t.kind, name: t.name, level: t.level }))) + ';\n');
const byLevel = [1, 2, 3].map(l => probs.filter(p => p.level === l).length);
console.log(`${probs.length} problèmes écrits dans problems.js (niveaux : ${byLevel.join(' / ')})`);
