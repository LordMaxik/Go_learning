/* Tests rapides du moteur de règles : node tools/test-engine.js */
const assert = require('assert');
const { Pos, play, PASS, Search, areaScore, shouldPass, estimateScore } = require('../engine.js');
const xy = (x, y) => y * 9 + x;

// Capture d'une pierre et ko
let p = new Pos(9);
[[1, 0, 1], [0, 1, 1], [1, 2, 1], [2, 0, 2], [3, 1, 2], [2, 2, 2], [2, 1, 1]].forEach(([x, y, c]) => (p.s[xy(x, y)] = c));
assert.strictEqual(play(p, xy(1, 1), 2), 1, 'Blanc capture une pierre');
assert.strictEqual(p.ko, xy(2, 1), 'le point de ko est marqué');
assert.strictEqual(play(p, xy(2, 1), 1), -1, 'reprise immédiate du ko interdite');
play(p, xy(8, 8), 1); play(p, xy(8, 7), 2);
assert.ok(play(p, xy(2, 1), 1) >= 0, 'reprise autorisée après un échange ailleurs');

// Suicide interdit
let q = new Pos(9);
q.s[xy(1, 0)] = 2; q.s[xy(0, 1)] = 2;
assert.strictEqual(play(q, xy(0, 0), 1), -1, 'suicide interdit');

// Coup qui capture n'est pas un suicide
let r = new Pos(9);
r.s[xy(1, 0)] = 2; r.s[xy(0, 1)] = 2; r.s[xy(2, 0)] = 1; r.s[xy(1, 1)] = 1; r.s[xy(0, 2)] = 1;
assert.strictEqual(play(r, xy(0, 0), 1), 2, 'remplir la dernière liberté en capturant est permis');

// Comptage par aire sur un plateau vide : 0 - komi
assert.strictEqual(areaScore(new Pos(9), 7.5), -7.5);

// Deux passes terminent la partie
let s = new Pos(9); play(s, PASS, 1); play(s, PASS, 2);
assert.strictEqual(s.passes, 2);

// L'IA produit un coup légal sur plateau vide
const search = new Search(new Pos(9), 7.5);
for (let i = 0; i < 500; i++) search.step();
const best = search.best()[0];
assert.ok(best.move >= 0 && best.move < 81, 'coup de l’IA sur le plateau');

// Fin de partie : l'IA passe quand l'adversaire a passé et qu'elle gagne,
// même s'il reste des pierres mortes dans son territoire ; jamais quand elle perd.
const END = ['X...XX...', '..XX.OX..', 'OOOXXOOO.', '...OOOX..', '.OOX.OO..', '.O.OOXO..', 'OO.XXXO..', 'XO....X..', '.........'];
const endPos = toPlay => { const p = new Pos(9); END.forEach((r, y) => [...r].forEach((c, x) => { p.s[y * 9 + x] = c === 'X' ? 1 : c === 'O' ? 2 : 0; })); p.toPlay = toPlay; p.passes = 1; return p; };
for (let k = 0; k < 3; k++) {
  const d = shouldPass(endPos(2), 7.5);
  assert.ok(d.pass, 'Blanc gagne et Noir a passé : Blanc passe');
  assert.ok(d.est.dead.size > 0, 'les pierres noires mortes sont repérées');
  assert.ok(!shouldPass(endPos(1), 7.5).pass, 'Noir perd : il ne passe pas');
}
const big = new Pos(9);
for (let y = 0; y < 9; y++) { big.s[y * 9 + 5] = 1; big.s[y * 9 + 6] = 2; }
big.toPlay = 2; big.passes = 1;
assert.ok(!shouldPass(big, 7.5).pass, 'Blanc perd nettement : il continue');
assert.ok(estimateScore(big, 7.5).diff > 0);

console.log('Tous les tests passent.');
