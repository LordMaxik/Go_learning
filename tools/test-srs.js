/* Tests de la répétition espacée : node tools/test-srs.js */
const assert = require('assert');
const S = require('../srs.js');
global.window = {};
require('../problems.js');
const P = window.PROBLEMS;

assert.strictEqual(S.addDays('2026-12-31', 1), '2027-01-01');
assert.strictEqual(S.addDays('2026-03-01', -1), '2026-02-28');

// premier jour : 10 nouveaux problèmes, du niveau 1, en alternant les thèmes
let st = S.empty();
const d0 = '2026-12-17';
let s = S.buildSeries(st, P, d0);
assert.strictEqual(s.ids.length, 10);
const first = s.ids.map(id => P.find(p => p.id === id));
assert.ok(first.every(p => p.level === 1), 'débutant d’abord');
assert.notStrictEqual(first[0].theme, first[1].theme, 'thèmes alternés');

// un raté revient en fin de série, une seule fois
S.seriesResult(s, s.ids[0], false); S.seriesResult(s, s.ids[0], false);
assert.strictEqual(s.ids.length, 11);
assert.strictEqual(s.results[s.ids[0]], false, 'le premier essai compte');

// boîtes : réussi → revu dans 1, 3, 7 jours ; raté → demain et retour à la boîte 0
const id = P[0].id;
let c = S.record(st, id, true, d0); assert.strictEqual(c.box, 1); assert.strictEqual(c.due, '2026-12-18');
c = S.record(st, id, true, '2026-12-18'); assert.strictEqual(c.box, 2); assert.strictEqual(c.due, '2026-12-21');
c = S.record(st, id, true, '2026-12-21'); assert.strictEqual(c.due, '2026-12-28');
c = S.record(st, id, false, '2026-12-28'); assert.strictEqual(c.box, 0); assert.strictEqual(c.due, '2026-12-29');

// les révisions dues passent avant les nouveaux problèmes
const st2 = S.empty();
S.record(st2, P[30].id, false, d0);
const s2 = S.buildSeries(st2, P, '2026-12-18');
assert.strictEqual(s2.ids[0], P[30].id);

// série bonus : jamais les problèmes déjà vus aujourd'hui
const s3 = S.buildSeries(st2, P, d0, new Set(s.ids));
assert.ok(s3.ids.every(x => !s.ids.includes(x)));

// jours d'affilée
const st3 = S.empty();
['2026-12-15', '2026-12-16', '2026-12-17'].forEach(d => S.record(st3, P[1].id, true, d));
assert.strictEqual(S.streak(st3, '2026-12-17'), 3);
assert.strictEqual(S.streak(st3, '2026-12-18'), 3, 'la série tient tant que la journée n’est pas finie');
assert.strictEqual(S.streak(st3, '2026-12-19'), 0);

// entraînement libre : d'abord les nouveaux, jamais un problème vu récemment
const st4 = S.empty(), few = P.slice(0, 3);
const a = S.pickNext(st4, few, d0, []);
assert.strictEqual(a, S.newOrder(few)[0].id);
S.record(st4, a, true, d0);
const b = S.pickNext(st4, few, d0, [a]);
assert.notStrictEqual(b, a, 'pas deux fois de suite le même');
few.forEach(p => { if (!st4.cards[p.id]) S.record(st4, p.id, p.id !== few[2].id, d0); });
assert.strictEqual(S.pickNext(st4, few, '2026-12-18', [few[0].id]), few[2].id, 'une fois tout vu : ce qui est dû, le raté d’abord');
assert.ok(S.pickNext(st4, few, d0, few.map(p => p.id)), 'toujours une réponse');
assert.strictEqual(S.pickNext(st4, [], d0, []), null);

console.log('Répétition espacée : tous les tests passent.');
