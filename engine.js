/* Go engine: rules, MCTS-RAVE bot, ownership estimate */
const PASS = -1;
const GEO = {};
function geo(n) {
  if (GEO[n]) return GEO[n];
  const N = n * n, nb = [], dg = [], edge = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const x = i % n, y = (i / n) | 0, a = [], d = [];
    if (x > 0) a.push(i - 1);
    if (x < n - 1) a.push(i + 1);
    if (y > 0) a.push(i - n);
    if (y < n - 1) a.push(i + n);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && X < n && Y >= 0 && Y < n) d.push(Y * n + X);
    }
    if (d.length < 4) edge[i] = 1;
    nb.push(a); dg.push(d);
  }
  return (GEO[n] = { n, N, nb, dg, edge });
}

class Pos {
  constructor(n) {
    this.g = geo(n); this.n = n;
    this.s = new Uint8Array(n * n);
    this.ko = -1; this.toPlay = 1; this.caps = [0, 0, 0]; this.passes = 0;
  }
  clone() {
    const p = Object.create(Pos.prototype);
    p.g = this.g; p.n = this.n; p.s = this.s.slice(); p.ko = this.ko;
    p.toPlay = this.toPlay; p.caps = this.caps.slice(); p.passes = this.passes;
    return p;
  }
}

const MAXN = 19 * 19;
const mark = new Int32Array(MAXN), lmark = new Int32Array(MAXN), stk = new Int32Array(MAXN);
const grp = new Int32Array(MAXN);
let stamp = 0, grpLen = 0, lastLib = -1;

/* Count liberties of the group at i, stopping at `limit`. When the count is
   below limit the whole group is left in grp[0..grpLen). */
function libs(p, i, limit) {
  stamp++;
  const s = p.s, nb = p.g.nb, c = s[i];
  let sp = 0, gl = 0, lc = 0;
  stk[sp++] = i; mark[i] = stamp;
  while (sp) {
    const j = stk[--sp]; grp[gl++] = j;
    const a = nb[j];
    for (let t = 0; t < a.length; t++) {
      const k = a[t], v = s[k];
      if (v === 0) {
        if (lmark[k] !== stamp) { lmark[k] = stamp; lc++; lastLib = k; if (lc >= limit) { grpLen = gl; return lc; } }
      } else if (v === c && mark[k] !== stamp) { mark[k] = stamp; stk[sp++] = k; }
    }
  }
  grpLen = gl;
  return lc;
}

function groupOf(p, i) { libs(p, i, 9999); return Array.from(grp.subarray(0, grpLen)); }
function libCount(p, i) { return libs(p, i, 9999); }

/* Play colour c at i. Returns number of stones captured, or -1 if illegal. */
function play(p, i, c) {
  if (i === PASS) { p.ko = -1; p.passes++; p.toPlay = 3 - c; return 0; }
  const s = p.s, nb = p.g.nb[i];
  if (s[i] !== 0 || i === p.ko) return -1;
  s[i] = c;
  const o = 3 - c;
  let captured = 0, capAt = -1;
  for (let t = 0; t < nb.length; t++) {
    const k = nb[t];
    if (s[k] === o && libs(p, k, 1) === 0) {
      captured += grpLen; capAt = k;
      for (let u = 0; u < grpLen; u++) s[grp[u]] = 0;
    }
  }
  if (captured === 0 && libs(p, i, 1) === 0) { s[i] = 0; return -1; }
  p.ko = -1;
  if (captured === 1) {
    let lone = true;
    for (let t = 0; t < nb.length; t++) if (s[nb[t]] === c) { lone = false; break; }
    if (lone && libs(p, i, 2) === 1) p.ko = capAt;
  }
  p.caps[c] += captured; p.passes = 0; p.toPlay = o;
  return captured;
}

function legal(p, i, c) {
  if (i === PASS) return true;
  if (p.s[i] !== 0 || i === p.ko) return false;
  const q = p.clone();
  return play(q, i, c) >= 0;
}

/* A point that colour c should never fill in a playout. */
function isEye(p, i, c) {
  const s = p.s, g = p.g, a = g.nb[i];
  for (let t = 0; t < a.length; t++) if (s[a[t]] !== c) return false;
  const d = g.dg[i]; let bad = 0;
  for (let t = 0; t < d.length; t++) if (s[d[t]] === 3 - c) bad++;
  return g.edge[i] ? bad === 0 : bad <= 1;
}

/* Area score from black's view, assuming every stone is alive. */
function areaScore(p, komi) {
  const s = p.s, N = p.g.N, nb = p.g.nb;
  let b = 0, w = 0;
  for (let i = 0; i < N; i++) {
    const v = s[i];
    if (v === 1) b++; else if (v === 2) w++;
    else {
      let hb = false, hw = false;
      for (const k of nb[i]) { if (s[k] === 1) hb = true; else if (s[k] === 2) hw = true; }
      if (hb && !hw) b++; else if (hw && !hb) w++;
    }
  }
  return b - w - komi;
}

/* ---------- playouts ---------- */
const emptyBuf = new Int32Array(MAXN);
function playoutMove(p, c, last) {
  const s = p.s, g = p.g;
  // 1. capture an enemy group adjacent to the last move that is in atari
  if (last >= 0 && Math.random() < 0.9) {
    if (s[last] === 3 - c && libs(p, last, 2) === 1) { const m = lastLib; if (play(p, m, c) >= 0) return m; }
    // 2. save own group put in atari by the last move, if extending helps
    const a = g.nb[last];
    for (let t = 0; t < a.length; t++) {
      const k = a[t];
      if (s[k] === c && libs(p, k, 2) === 1) {
        const m = lastLib, q = p.clone();
        if (play(q, m, c) >= 0 && libs(q, m, 3) >= 3) { play(p, m, c); return m; }
      }
    }
  }
  // 3. random non-eye move
  let ne = 0;
  for (let i = 0; i < g.N; i++) if (s[i] === 0) emptyBuf[ne++] = i;
  while (ne > 0) {
    const r = (Math.random() * ne) | 0, i = emptyBuf[r];
    emptyBuf[r] = emptyBuf[--ne];
    if (i === p.ko || isEye(p, i, c)) continue;
    if (play(p, i, c) >= 0) {
      // avoid big self-ataris
      return i;
    }
  }
  play(p, PASS, c);
  return PASS;
}

function playout(p, amaf, last) {
  const max = p.g.N * 3;
  let n = 0;
  while (p.passes < 2 && n < max) {
    const c = p.toPlay;
    const m = playoutMove(p, c, last);
    if (m >= 0 && amaf && amaf[m] === 0) amaf[m] = c;
    last = m; n++;
  }
}

/* ---------- MCTS with RAVE ---------- */
class Node {
  constructor(move, color) {
    this.move = move; this.color = color; // colour that played `move`
    this.n = 0; this.w = 0; this.rn = 0; this.rw = 0;
    this.kids = null;
  }
}

function expand(node, p) {
  const c = p.toPlay, kids = [];
  for (let i = 0; i < p.g.N; i++) {
    if (p.s[i] === 0 && i !== p.ko && !isEye(p, i, c) && legal(p, i, c)) kids.push(new Node(i, c));
  }
  if (p.passes > 0 || kids.length === 0) kids.push(new Node(PASS, c));
  node.kids = kids;
}

const RAVE_K = 600;
function select(node) {
  let best = null, bv = -1;
  const kids = node.kids;
  for (let t = 0; t < kids.length; t++) {
    const k = kids[t];
    let v;
    if (k.n === 0 && k.rn === 0) v = k.move === PASS ? 0.1 : 1.0 + Math.random() * 0.01;
    else {
      const beta = Math.sqrt(RAVE_K / (3 * k.n + RAVE_K));
      const q = k.n ? k.w / k.n : 0.5, r = k.rn ? k.rw / k.rn : 0.5;
      v = (1 - beta) * q + beta * r + 0.15 * Math.sqrt(Math.log(node.n + 1) / (k.n + 1));
      if (k.move === PASS) v -= 0.05;
    }
    if (v > bv) { bv = v; best = k; }
  }
  return best;
}

class Search {
  constructor(pos, komi) {
    this.root = new Node(PASS, 3 - pos.toPlay);
    this.pos = pos; this.komi = komi;
    this.amaf = new Uint8Array(pos.g.N);
    this.count = 0;
  }
  step() {
    const p = this.pos.clone(), path = [this.root];
    let node = this.root, last = -1;
    const amaf = this.amaf; amaf.fill(0);
    while (node.kids && p.passes < 2) {
      node = select(node);
      play(p, node.move, node.color);
      if (node.move >= 0 && amaf[node.move] === 0) amaf[node.move] = node.color;
      last = node.move;
      path.push(node);
    }
    if (p.passes < 2 && node.n >= 1) {
      expand(node, p);
      const k = select(node);
      play(p, k.move, k.color);
      if (k.move >= 0 && amaf[k.move] === 0) amaf[k.move] = k.color;
      last = k.move; path.push(k); node = k;
    }
    playout(p, amaf, last);
    const sc = areaScore(p, this.komi), winner = sc > 0 ? 1 : 2;
    for (let t = 0; t < path.length; t++) {
      const nd = path[t];
      nd.n++; if (nd.color === winner) nd.w++;
      if (nd.kids) for (const k of nd.kids) {
        if (k.move >= 0 && amaf[k.move] === k.color) { k.rn++; if (k.color === winner) k.rw++; }
      }
    }
    this.count++;
  }
  best() {
    const kids = this.root.kids || [];
    return kids.slice().sort((a, b) => b.n - a.n);
  }
}

/* Ownership estimate: average of many playouts. +1 = black, -1 = white */
function ownership(pos, runs) {
  const N = pos.g.N, own = new Float32Array(N);
  for (let r = 0; r < runs; r++) {
    const p = pos.clone(); p.passes = 0;
    playout(p, null, -1);
    const s = p.s;
    for (let i = 0; i < N; i++) {
      let v = s[i];
      if (v === 0) {
        let hb = false, hw = false;
        for (const k of p.g.nb[i]) { if (s[k] === 1) hb = true; else if (s[k] === 2) hw = true; }
        v = hb && !hw ? 1 : hw && !hb ? 2 : 0;
      }
      if (v === 1) own[i] += 1; else if (v === 2) own[i] -= 1;
    }
  }
  for (let i = 0; i < N; i++) own[i] /= runs;
  return own;
}

/* Area count: stones plus empty regions bordered by a single colour.
   terr[i] = 1 for Black, -1 for White, 0 for neutral. */
function areaCount(p) {
  const N = p.g.N, terr = new Int8Array(N), seen = new Uint8Array(N);
  let b = 0, w = 0;
  for (let i = 0; i < N; i++) {
    if (p.s[i] === 1) b++; else if (p.s[i] === 2) w++;
    else if (!seen[i]) {
      const reg = [i], border = new Set(); seen[i] = 1;
      for (let t = 0; t < reg.length; t++) for (const k of p.g.nb[reg[t]]) {
        if (p.s[k]) border.add(p.s[k]); else if (!seen[k]) { seen[k] = 1; reg.push(k); }
      }
      const owner = border.size === 1 ? [...border][0] : 0;
      for (const j of reg) terr[j] = owner === 1 ? 1 : owner === 2 ? -1 : 0;
      if (owner === 1) b += reg.length; else if (owner === 2) w += reg.length;
    }
  }
  return { terr, b, w };
}

/* Final score estimate: dead stones are guessed from the ownership of many playouts,
   removed, then the area is counted. `unsettled` counts empty points and stones whose
   owner is still unclear. diff > 0 means Black wins. */
function estimateScore(pos, komi, runs = 400) {
  const own = ownership(pos, runs), N = pos.g.N, dead = new Set(), seen = new Uint8Array(N);
  let unsettled = 0;
  for (let i = 0; i < N; i++) {
    const c = pos.s[i];
    if (!c) { if (Math.abs(own[i]) < .5) unsettled++; continue; }
    if (seen[i]) continue;
    const g = groupOf(pos, i); let sum = 0;
    for (const j of g) { seen[j] = 1; sum += own[j]; }
    sum /= g.length;
    if ((c === 1 && sum < -.2) || (c === 2 && sum > .2)) for (const j of g) dead.add(j);
    if (Math.abs(sum) < .6) unsettled += g.length;
  }
  const q = pos.clone();
  for (const j of dead) q.s[j] = 0;
  const { terr, b, w } = areaCount(q);
  return { own, dead, terr, b, w, diff: b - w - komi, unsettled };
}

/* Should the player to move pass? Yes when it wins on the estimated final score and
   either the opponent has just passed (the game ends there) or nothing is left to play. */
function shouldPass(pos, komi, runs = 400) {
  const me = pos.toPlay, est = estimateScore(pos, komi, runs);
  const winning = me === 1 ? est.diff > 0 : est.diff < 0;
  if (!winning) return { pass: false, est };
  if (pos.passes > 0) return { pass: true, est, reason: 'fin' };
  return { pass: est.unsettled <= Math.max(1, Math.round(pos.g.N / 40)), est, reason: 'joué' };
}

if (typeof module !== 'undefined') module.exports = { PASS, Pos, play, legal, libCount, groupOf, isEye, areaScore, areaCount, estimateScore, shouldPass, Search, ownership, geo };
