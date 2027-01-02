/* Vérifie les explications : chaque coup de chaque solution a un texte, la fin de la
   solution annonce le résultat, et chaque mauvais premier coup a une explication.
   node tools/test-explain.js */
const assert = require('assert');
const X = require('../explain.js');
global.window = {};
require('../problems.js');
const P = window.PROBLEMS;
let steps = 0, misses = 0;
for (const pr of P) {
  const line = X.line(pr, X.mainLine(pr));
  assert.ok(line.length >= 1, pr.id + ' : une solution');
  for (const st of line) { assert.ok(st.text && st.text.length > 10, `${pr.id} : texte du coup ${st.i}`); steps++; }
  const end = line[line.length - 1].text;
  if (pr.theme === 'tuer') assert.ok(/mort/.test(end), pr.id + ' : la fin dit que le groupe est mort');
  else if (pr.theme === 'vivre') assert.ok(/vivant/.test(end), pr.id + ' : la fin dit que le groupe vit');
  else assert.ok(/captur/.test(end), pr.id + ' : la fin annonce la capture');
  for (const [k, w] of Object.entries(pr.tree.bad)) {
    const [x, y] = k.split(',').map(Number), [a, b] = w.split(',').map(Number);
    const t = X.miss(pr, [], y * 9 + x, b * 9 + a);
    assert.ok(t && t.length > 10, `${pr.id} : explication du coup ${k}`); misses++;
  }
  assert.ok(X.lesson(pr.theme).length > 80, pr.theme + ' : idée à retenir');
  X.traps(pr).forEach(t => assert.ok(t.text.length > 10));
}
console.log(`Explications : ${steps} coups et ${misses} mauvais coups expliqués, sur ${P.length} problèmes.`);
