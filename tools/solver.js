/* Solveur de tsumego de capture : cherche les coups noirs qui capturent au moins une
   des pierres blanches visées en N coups noirs au plus, contre la meilleure défense
   blanche, et construit l'arbre de réponses utilisé par l'application.
   Pour Blanc, seuls sont considérés : les libertés des groupes visés, les libertés des
   groupes noirs voisins à une ou deux libertés (pour capturer), et passer.
   C'est suffisant pour les ataris, échelles, filets et coups d'insertion. Pour les
   courses aux libertés (race = true), Blanc peut aussi remplir toutes les libertés
   des groupes noirs voisins. */
const { Pos, play, PASS, libCount, groupOf } = require('../engine.js');

const keyOf = (i, n) => i === PASS ? 'pass' : (i % n) + ',' + ((i / n) | 0);

function libsOf(p, i) {
  const L = new Set();
  for (const j of groupOf(p, i)) for (const k of p.g.nb[j]) if (p.s[k] === 0) L.add(k);
  return [...L];
}

function makeCapture(targets, race, budget = Infinity) {
  let nodes = 0;
  const gone = p => targets.some(t => p.s[t] !== 2);
  const minL = p => Math.min(...targets.map(t => libCount(p, t)));
  function cands(p) {
    const L = [...new Set(targets.flatMap(t => libsOf(p, t)))], S = new Set(L);
    for (const l of L) { for (const k of p.g.nb[l]) if (p.s[k] === 0) S.add(k); for (const k of p.g.dg[l]) if (p.s[k] === 0) S.add(k); }
    return [...S];
  }
  function wc(p) {
    const S = new Set(targets.flatMap(t => libsOf(p, t)));
    for (const t of targets) for (const j of groupOf(p, t)) for (const k of p.g.nb[j])
      if (p.s[k] === 1 && (race || libCount(p, k) <= 2)) for (const l of libsOf(p, k)) S.add(l);
    return [...S, PASS];
  }
  const memo = new Map();
  function bWin(p, d) {
    if (++nodes > budget) throw new Error('budget');
    if (gone(p)) return true;
    if (d === 0 || minL(p) > d) return false;
    const k = p.s.join('') + p.ko + ':' + d;
    if (memo.has(k)) return memo.get(k);
    let res = false;
    for (const m of cands(p)) {
      const q = p.clone(); if (play(q, m, 1) < 0) continue;
      if (gone(q) || wLose(q, d)) { res = true; break; }
    }
    memo.set(k, res);
    return res;
  }
  function wLose(q, d) {
    for (const m of wc(q)) {
      const r = q.clone(); if (play(r, m, 2) < 0) continue;
      if (!bWin(r, d - 1)) return false;
    }
    return true;
  }
  function need(p, dmax) { for (let d = 1; d <= dmax; d++) if (bWin(p, d)) return d; return 99; }
  return { gone, cands, wc, bWin, wLose, need };
}

function solveCapture(pos, targets, maxD, race, budget) {
  const C = makeCapture(targets, race, budget), n = pos.n;
  const depth = C.need(pos, maxD);
  if (depth > maxD) return { status: 'lost' };
  function build(p, d) {
    const node = { ok: {}, bad: {} };
    for (const m of C.cands(p)) {
      const q = p.clone(); if (play(q, m, 1) < 0) continue;
      if (C.gone(q)) { node.ok[keyOf(m, n)] = { r: null }; continue; }
      if (C.wLose(q, d)) {
        let best = null, bd = -1;
        for (const w of C.wc(q)) {
          const r = q.clone(); if (play(r, w, 2) < 0) continue;
          const dn = C.need(r, d - 1);
          if (dn > bd || (dn === bd && best === PASS && w !== PASS)) { bd = dn; best = w; }
        }
        const r = q.clone(); play(r, best, 2);
        node.ok[keyOf(m, n)] = { r: keyOf(best, n), n: build(r, d - 1) };
      } else {
        for (const w of C.wc(q)) {
          if (w === PASS) continue;
          const r = q.clone(); if (play(r, w, 2) < 0) continue;
          if (!C.bWin(r, d - 1)) { node.bad[keyOf(m, n)] = keyOf(w, n); break; }
        }
      }
    }
    return node;
  }
  const tree = build(pos, depth);
  return { status: 'ok', depth, tree, firstMoves: Object.keys(tree.ok) };
}

module.exports = { solveCapture, makeCapture, keyOf, libsOf };
