/* Solveur de vie et de mort pour des positions fermées.
   Le défenseur (D) a un groupe entouré par l'attaquant (A). Les coups sont limités
   à une zone (l'espace d'yeux et ses alentours). L'attaquant gagne s'il capture le
   groupe initial du défenseur ; le défenseur gagne s'il obtient deux vrais yeux,
   ou si les deux joueurs passent (seki compris).
   La recherche est exhaustive (minimax avec mémoïsation) et rend aussi la distance
   au gain, pour choisir les défenses les plus coriaces. */
const { Pos, play, PASS, groupOf } = require('../engine.js');

const KO = 'K';

function makeSolver(pos, D, zone) {
  const A = 3 - D, n = pos.n, g = pos.g;
  const anchors = [];
  for (let i = 0; i < g.N; i++) if (pos.s[i] === D) anchors.push(i);
  const zoneArr = [...zone].sort((a, b) => a - b);
  const memo = new Map(), path = new Set();
  const MAXPLY = 40;

  const captured = p => anchors.some(i => p.s[i] !== D);

  function eyes(p) {
    const grp = new Set(groupOf(p, anchors[0]));
    let count = 0;
    for (const e of zoneArr) {
      if (p.s[e] !== 0) continue;
      let ok = true;
      for (const k of g.nb[e]) if (!grp.has(k)) { ok = false; break; }
      if (!ok) continue;
      let bad = 0;
      for (const k of g.dg[e]) if (p.s[k] === A) bad++;
      if (g.edge[e] ? bad === 0 : bad <= 1) count++;
    }
    return count;
  }
  // every defender stone must belong to one group for the eye test to make sense
  function alive(p) {
    const grp = new Set(groupOf(p, anchors[0]));
    for (const i of anchors) if (!grp.has(i)) return false;
    return eyes(p) >= 2;
  }

  function key(p) {
    let k = p.toPlay + ':' + p.ko + ':' + p.passes + ':';
    for (const i of zoneArr) k += p.s[i];
    return k;
  }
  function moves(p) {
    const out = [];
    for (const i of zoneArr) if (p.s[i] === 0 && i !== p.ko) {
      const q = p.clone();
      if (play(q, i, p.toPlay) >= 0) out.push([i, q]);
    }
    const q = p.clone(); play(q, PASS, p.toPlay); out.push([PASS, q]);
    return out;
  }

  /* returns { w: winner colour or KO, d: plies to the result } */
  function solve(p, ply = 0) {
    if (captured(p)) return { w: A, d: 0 };
    if (alive(p)) return { w: D, d: 0 };
    if (p.passes >= 2) return { w: D, d: 0 };
    const k = key(p);
    if (memo.has(k)) return memo.get(k);
    if (path.has(k) || ply > MAXPLY) return { w: KO, d: 0 };
    path.add(k);
    const me = p.toPlay;
    let best = null, sawKo = false;
    for (const [, q] of moves(p)) {
      const r = solve(q, ply + 1);
      if (r.w === KO) { sawKo = true; continue; }
      const v = r.w === me ? 1000 - r.d : r.d - 1000;
      if (!best || v > best.v) best = { v, w: r.w, d: r.d + 1 };
    }
    path.delete(k);
    let res;
    if (best && best.w === me) res = { w: me, d: best.d };
    else if (sawKo) res = { w: KO, d: 0 };
    else res = { w: best.w, d: best.d };
    if (res.w !== KO) memo.set(k, res);
    return res;
  }

  /* X has just moved; X wins even if the opponent gets two moves in a row */
  function strong(p, X) {
    if (captured(p)) return X === A;
    if (alive(p)) return X === D;
    for (const [m, q] of moves(p)) {
      if (m === PASS) continue;
      if (captured(q) || alive(q)) { if ((captured(q) ? A : D) !== X) return false; continue; }
      q.toPlay = 3 - X; q.ko = -1; q.passes = 0;
      if (solve(q).w !== X) return false;
    }
    return true;
  }

  return { solve, strong, captured, alive, moves, A, D };
}

const keyOf = (i, n) => i === PASS ? 'pass' : (i % n) + ',' + ((i / n) | 0);

/* Build the answer tree for the player to move (always Black in the app). */
function buildTree(pos, D, zone) {
  const S = makeSolver(pos, D, zone), me = pos.toPlay, n = pos.n;
  const root = S.solve(pos);
  if (root.w !== me) return { status: root.w === KO ? 'ko' : 'lost' };
  // trivial if passing also wins
  const pp = pos.clone(); play(pp, PASS, me);
  const ifPass = S.solve(pp);
  if (ifPass.w === me) return { status: 'trivial' };
  let koFlag = false;
  const seen = new Set();
  function build(p, depth) {
    const node = { ok: {}, bad: {} };
    const pk = p.s.join('') + p.toPlay;
    if (seen.has(pk) || depth > 8) { koFlag = true; return node; }
    seen.add(pk);
    for (const [m, q] of S.moves(p)) {
      if (m === PASS) continue;
      const r = S.solve(q);
      if (r.w === KO) { koFlag = true; continue; }
      if (r.w === me) {
        if (S.captured(q) || S.alive(q) || S.strong(q, me)) { node.ok[keyOf(m, n)] = { r: null }; continue; }
        // opponent's most stubborn reply
        let bestR = null;
        for (const [w, q2] of S.moves(q)) {
          const r2 = S.solve(q2);
          if (r2.w !== me) continue;
          const score = r2.d * 10 + (w === PASS ? 0 : 1);
          if (!bestR || score > bestR.score) bestR = { w, q2, score };
        }
        node.ok[keyOf(m, n)] = { r: keyOf(bestR.w, n), n: build(bestR.q2, depth + 1) };
      } else {
        // refutation: quickest win for the opponent
        let ref = null;
        for (const [w, q2] of S.moves(q)) {
          if (w === PASS) continue;
          const r2 = S.solve(q2);
          if (r2.w === 3 - me && (!ref || r2.d < ref.d)) ref = { w, d: r2.d };
        }
        if (ref) node.bad[keyOf(m, n)] = keyOf(ref.w, n);
      }
    }
    seen.delete(pk);
    return node;
  }
  const tree = build(pos, 0);
  if (koFlag) return { status: 'ko' };
  return { status: 'ok', tree, firstMoves: Object.keys(tree.ok), depth: root.d };
}

module.exports = { makeSolver, buildTree, keyOf };

if (require.main === module) {
  const rowsToPos = rows => { const p = new Pos(9); rows.forEach((r, y) => [...r].forEach((c, x) => { p.s[y * 9 + x] = c === 'X' ? 1 : c === 'O' ? 2 : 0; })); return p; };
  const zoneOf = (rows, chars) => { const z = new Set(); rows.forEach((r, y) => [...r].forEach((c, x) => { if (chars.includes(c)) z.add(y * 9 + x); })); return z; };
  // kill: straight three in the corner
  const kill = ['...OX....', 'OOOOX....', 'XXXXX....', ...Array(6).fill('.........')];
  const t1 = buildTree(rowsToPos(kill), 2, new Set([0, 1, 2]));
  console.log('kill', t1.status, t1.firstMoves, JSON.stringify(t1.tree));
  const live = ['.........', 'OO.......', 'XXO......', '.XO......', '.XO......', '.XO......', 'XXO......', 'OO.......', '.........'];
  const z2 = new Set([27, 36, 45]);
  const t2 = buildTree(rowsToPos(live), 1, z2);
  console.log('live', t2.status, t2.firstMoves, JSON.stringify(t2.tree));
}
