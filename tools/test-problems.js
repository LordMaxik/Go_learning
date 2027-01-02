/* Vérifie problems.js : chaque problème a une seule bonne première réponse, tous les
   coups des arbres sont légaux, et les problèmes de capture finissent par une capture.
   node tools/test-problems.js */
const assert = require('assert');
const { Pos, play, PASS } = require('../engine.js');
global.window = {};
require('../problems.js');
const P = window.PROBLEMS;
const pt = k => { const [x, y] = k.split(',').map(Number); return y * 9 + x; };
const CAPTURE = new Set(['capture1', 'bord', 'double', 'echelle', 'filet', 'snap', 'capture', 'semeai']);
let leaves = 0;
assert.strictEqual(new Set(P.map(p => p.id)).size, P.length, 'identifiants uniques');
for (const pr of P) {
  const pos = new Pos(9);
  pr.rows.forEach((r, y) => [...r].forEach((c, x) => { pos.s[y * 9 + x] = c === 'X' ? 1 : c === 'O' ? 2 : 0; }));
  assert.strictEqual(Object.keys(pr.tree.ok).length, 1, pr.id + ' : une seule bonne réponse');
  const whiteBefore = [...pos.s].filter(v => v === 2).length;
  (function walk(p, node) {
    for (const [k, nx] of Object.entries(node.ok)) {
      const q = p.clone();
      assert.ok(play(q, pt(k), 1) >= 0, `${pr.id} : coup noir ${k} légal`);
      if (!nx.r) {
        leaves++;
        if (CAPTURE.has(pr.theme)) assert.ok(q.caps[1] > 0, `${pr.id} : la ligne ${k} finit par une capture`);
        continue;
      }
      assert.ok(play(q, nx.r === 'pass' ? PASS : pt(nx.r), 2) >= 0, `${pr.id} : réponse blanche ${nx.r} légale`);
      walk(q, nx.n);
    }
    for (const [k, w] of Object.entries(node.bad)) {
      const q = p.clone();
      assert.ok(play(q, pt(k), 1) >= 0 && play(q, pt(w), 2) >= 0, `${pr.id} : réfutation ${k} → ${w} légale`);
    }
  })(pos, pr.tree);
  assert.ok(whiteBefore > 0);
}
console.log(`${P.length} problèmes vérifiés, ${leaves} fins de ligne correctes.`);
