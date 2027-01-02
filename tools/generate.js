/* Génère des tsumego vérifiés par solveur, par thème.
   Usage : node tools/generate.js <thème> <nombre> [graine] [secondes]
   Thèmes : capture1 bord double echelle filet snap capture semeai tuer vivre
   Complète tools/found/<thème>.json (les problèmes déjà trouvés sont gardés). Une position n'est gardée que si elle a une seule
   bonne première réponse et n'est pas une simple rotation d'une position déjà trouvée. */
const fs = require('fs'), path = require('path');
const { Pos, play, libCount, groupOf } = require('../engine.js');
const { solveCapture, libsOf } = require('./solver.js');
const { buildTree } = require('./ld-solver.js');

const [kind, countArg, seedArg, secArg] = process.argv.slice(2);
const COUNT = +countArg || 5, SECONDS = +secArg || 240;
// options for life and death: GEN_MIN_DEPTH (black moves in the main line), eye space size
const MIN_DEPTH = +process.env.GEN_MIN_DEPTH || 1, MINSZ = +process.env.GEN_MINSZ || 3, MAXSZ = +process.env.GEN_MAXSZ || 6, PERTURB = +process.env.GEN_PERTURB || 2;
let seed = (+seedArg || 1) >>> 0;
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = n => Math.floor(rnd() * n);

const N = 9;
const grid = () => Array.from({ length: N }, () => Array(N).fill('.'));
const rowsOf = g => g.map(r => r.join(''));
function posOf(rows) { const p = new Pos(N); rows.forEach((r, y) => [...r].forEach((c, x) => { p.s[y * N + x] = c === 'X' ? 1 : c === 'O' ? 2 : 0; })); return p; }
function tf(x, y, t) { if (t & 4) x = N - 1 - x; for (let k = 0; k < (t & 3); k++) [x, y] = [N - 1 - y, x]; return [x, y]; }
function transformRows(rows, t) { const g = grid(); rows.forEach((r, y) => [...r].forEach((c, x) => { const [X, Y] = tf(x, y, t); g[Y][X] = c; })); return rowsOf(g); }
const tfIdx = (i, t) => { const [X, Y] = tf(i % N, (i / N) | 0, t); return Y * N + X; };
/* Shape key: the pattern cropped to its stones, under the 8 symmetries, so that the
   same shape moved elsewhere on the board counts as a duplicate. */
function crop(rows) {
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  return rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1)).join('/');
}
const canon = rows => { let best = null; for (let t = 0; t < 8; t++) { const s = crop(transformRows(rows, t)); if (!best || s < best) best = s; } return best; };
const idx = (x, y) => y * N + x;
const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

function anyAtari(p, colour) { for (let i = 0; i < N * N; i++) if (p.s[i] === colour && libCount(p, i) < 2) return true; return false; }
function mainLine(tree) { const line = []; let node = tree; while (node) { const k = Object.keys(node.ok)[0]; if (!k) break; const nx = node.ok[k]; line.push([k, nx.r]); node = nx.r ? nx.n : null; } return line; }
const pt = k => { const [x, y] = k.split(',').map(Number); return idx(x, y); };

/* Remove black stones that are not needed: the answer must stay the same. */
function minimize(rows, targets, maxD, check, race) {
  const base = solveCapture(posOf(rows), targets, maxD, race);
  let cur = rows.slice();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (cur[y][x] === 'X') {
    const tr = cur.slice(); tr[y] = tr[y].slice(0, x) + '.' + tr[y].slice(x + 1);
    const p = posOf(tr);
    if (anyAtari(p, 1)) continue;
    const r = solveCapture(p, targets, maxD, race);
    if (r.status === 'ok' && r.firstMoves.length === 1 && r.firstMoves[0] === base.firstMoves[0] && r.depth === base.depth && (!check || check(tr, r))) cur = tr;
  }
  return cur;
}
/* Remove white stones other than the targets that do not change the answer. */
function minimizeWhite(rows, targets, maxD, check) {
  const base = solveCapture(posOf(rows), targets, maxD);
  let cur = rows.slice();
  const keep = new Set(); { const p = posOf(rows); for (const t of targets) groupOf(p, t).forEach(j => keep.add(j)); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (cur[y][x] === 'O' && !keep.has(idx(x, y))) {
    const tr = cur.slice(); tr[y] = tr[y].slice(0, x) + '.' + tr[y].slice(x + 1);
    const r = solveCapture(posOf(tr), targets, maxD);
    if (r.status === 'ok' && r.firstMoves.length === 1 && r.firstMoves[0] === base.firstMoves[0] && r.depth === base.depth && (!check || check(tr, r))) cur = tr;
  }
  return cur;
}

/* ---------- capture themes ---------- */
function scatter(g, colour, k, x0, y0, w, h) { for (let t = 0; t < k; t++) { const x = x0 + ri(w), y = y0 + ri(h); if (inB(x, y) && g[y][x] === '.') g[y][x] = colour; } }

function captureCandidate() {
  const g = grid();
  let targets = [], maxD = 4, check = null, raceMode = false, noMin = false, tfHook = () => {};
  if (kind === 'capture1') {
    const x0 = ri(4), y0 = ri(4);
    scatter(g, 'O', 3 + ri(3), x0, y0, 5, 5); scatter(g, 'X', 4 + ri(4), x0, y0, 5, 5);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x] === 'O') targets.push(idx(x, y));
    maxD = 1;
    check = rows => { const p = posOf(rows); let at = 0; const seen = new Set(); for (const t of targets) { if (seen.has(t)) continue; groupOf(p, t).forEach(j => seen.add(j)); if (libCount(p, t) === 1) at++; } return at === 1 && !anyAtari(p, 1); };
  } else if (kind === 'bord') {
    const x = 2 + ri(5); g[1][x] = 'O'; targets = [idx(x, 1)];
    scatter(g, 'X', 2 + ri(2), x - 2, 0, 5, 3); if (rnd() < .3) scatter(g, 'O', 1, x - 2, 0, 5, 3);
    check = (rows, r) => { const q = posOf(rows); play(q, pt(r.firstMoves[0]), 1); return libCount(q, targets[0]) === 1 && r.depth >= 2; };
  } else if (kind === 'double') {
    const x = 2 + ri(4), y = 2 + ri(4); g[y][x] = 'O';
    const o = [[2, 0], [0, 2], [2, 1], [1, 2], [2, -1], [1, 1], [1, -1], [3, 0], [2, 2]][ri(9)]; if (!inB(x + o[0], y + o[1])) return null;
    g[y + o[1]][x + o[0]] = 'O'; targets = [idx(x, y), idx(x + o[0], y + o[1])];
    scatter(g, 'X', 3 + ri(3), x - 2, y - 2, 5 + o[0], 5 + o[1]);
    maxD = 2;
    check = (rows, r) => { const q = posOf(rows); play(q, pt(r.firstMoves[0]), 1); return r.depth === 2 && targets.every(t => q.s[t] === 2 && libCount(q, t) === 1); };
  } else if (kind === 'echelle') {
    const x = 2 + ri(3), y = 2 + ri(3); g[y][x] = 'O'; targets = [idx(x, y)];
    scatter(g, 'X', 2 + ri(3), x - 2, y - 2, 5, 5);
    maxD = 6;
    check = (rows, r) => {
      if (r.depth < 3) return false;
      const p = posOf(rows);
      for (const [b, w] of mainLine(r.tree)) { play(p, pt(b), 1); if (p.s[targets[0]] !== 2) return true; if (libCount(p, targets[0]) !== 1) return false; if (!w || w === 'pass') return false; play(p, pt(w), 2); }
      return false;
    };
  } else if (kind === 'filet') {
    const x = 3 + ri(3), y = 3 + ri(3); g[y][x] = 'O'; if (rnd() < .4) g[y][x + 1] = 'O'; targets = [idx(x, y)];
    scatter(g, 'X', 3 + ri(3), x - 2, y - 2, 6, 5);
    check = (rows, r) => { const p = posOf(rows), m = pt(r.firstMoves[0]); if (libsOf(p, targets[0]).includes(m)) return false; const q = p.clone(); play(q, m, 1); return libCount(q, targets[0]) >= 2 && r.depth >= 2; };
  } else if (kind === 'snap') {
    // seed shape: Black throws in at (3,0); White's capture at (4,0) is then captured back
    const base = ['.OO..X...', '.OXOOX...', '..XXX....'];
    base.forEach((r, y) => [...r].forEach((c, x) => { g[y][x] = c; }));
    for (let k = ri(3); k > 0; k--) { const x = ri(8), y = ri(4); if (g[y][x] === '.') g[y][x] = rnd() < .6 ? 'X' : 'O'; else if (rnd() < .3 && !(x === 3 && y === 1)) g[y][x] = '.'; }
    if (g[1][3] !== 'O') return null;
    targets = [idx(3, 1)]; maxD = 3;
    check = (rows, r) => { const p = posOf(rows), line = mainLine(r.tree); if (line.length < 2 || !line[0][1] || line[0][1] === 'pass') return false; play(p, pt(line[0][0]), 1); return play(p, pt(line[0][1]), 2) > 0; };
  } else if (kind === 'capture') {
    // a white group of 2 to 4 stones among black stones: capture it in several moves
    const x = 2 + ri(5), y = 1 + ri(5);
    g[y][x] = 'O';
    const sz = 2 + ri(3);
    let cx = x, cy = y;
    for (let k = 1; k < sz; k++) { const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][ri(4)]; if (inB(cx + dx, cy + dy)) { cx += dx; cy += dy; g[cy][cx] = 'O'; } }
    targets = [idx(x, y)];
    scatter(g, 'X', 4 + ri(5), x - 3, y - 3, 7, 7);
    scatter(g, 'O', ri(3), x - 3, y - 3, 7, 7);
    maxD = 6;
    check = (rows, r) => { const p = posOf(rows); const l = libCount(p, targets[0]); return r.depth >= 3 && l >= 2 && l <= 3; };
  } else if (kind === 'semeai') {
    // capturing race on the edge (row 0 = edge):
    //   X | O O O | X X X | O      inner white group and inner black group side by side,
    //   X X X X X  O O O O O       each shut in by the other colour's wall
    const h = 1 + ri(2), wW = 2 + ri(2), wB = 2 + ri(2);
    const x0 = rnd() < .3 ? -1 : ri(N - wW - wB - 1);
    const xw = x0 + 1, xb = xw + wW, xe = xb + wB;
    if (xe >= N) return null;
    for (let y = 0; y <= h; y++) {
      if (x0 >= 0) g[y][x0] = 'X';
      for (let x = xw; x < xb; x++) g[y][x] = y < h ? 'O' : 'X';
      for (let x = xb; x < xe; x++) g[y][x] = y < h ? 'X' : 'O';
      g[y][xe] = 'O';
    }
    // liberties: holes inside the two inner groups
    const inner = []; for (let y = 0; y < h; y++) for (let x = xw; x < xe; x++) inner.push([x, y]);
    for (let k = 2 + ri(3); k > 0; k--) { const [x, y] = inner[ri(inner.length)]; g[y][x] = '.'; }
    const wi = []; for (let y = 0; y < h; y++) for (let x = xw; x < xb; x++) if (g[y][x] === 'O') wi.push(idx(x, y));
    const bi = []; for (let y = 0; y < h; y++) for (let x = xb; x < xe; x++) if (g[y][x] === 'X') bi.push(idx(x, y));
    if (!wi.length || !bi.length) return null;
    targets = [wi[ri(wi.length)]];
    maxD = 7; raceMode = true; noMin = true;
    tfHook = t => { for (let k = 0; k < bi.length; k++) bi[k] = tfIdx(bi[k], t); };
    check = (rows, r) => {
      if (r.depth < 3) return false;
      const p = posOf(rows);
      if (groupOf(p, targets[0]).length < 2) return false;
      // the walls must be safe, and the two inner groups must touch
      for (let i = 0; i < N * N; i++) if (p.s[i] && libCount(p, i) < 2) return false;
      const tg = new Set(groupOf(p, targets[0]));
      const adj = [...new Set([...tg].flatMap(j => p.g.nb[j]).filter(k => p.s[k] === 1 && bi.some(b => groupOf(p, b).includes(k))))];
      if (!adj.length || groupOf(p, adj[0]).length < 2) return false;
      // a real race: if Black passes, White wins it
      const sw = rows.map(rw => [...rw].map(c => c === 'X' ? 'O' : c === 'O' ? 'X' : '.').join(''));
      return adj.some(a => solveCapture(posOf(sw), [a], maxD, true, 3e6).status === 'ok');
    };
  }
  let rows = rowsOf(g);
  const p = posOf(rows);
  if (targets.some(t => p.s[t] !== 2)) return null;
  if (kind !== 'capture1' && (targets.some(t => libCount(p, t) < 2) || anyAtari(p, 1) || anyAtari(p, 2))) return null;
  // random orientation so that not every problem sits in the same corner
  const t = ri(8); rows = transformRows(rows, t); targets = targets.map(i => tfIdx(i, t)); tfHook(t);
  let r = solveCapture(posOf(rows), targets, maxD, raceMode, raceMode ? 3e6 : undefined);
  if (r.status !== 'ok' || r.firstMoves.length !== 1 || (check && !check(rows, r))) return null;
  if (kind !== 'capture1' && !noMin) rows = minimize(rows, targets, maxD, check, raceMode);
  if (kind === 'capture') rows = minimizeWhite(rows, targets, maxD, check);
  r = solveCapture(posOf(rows), targets, maxD, raceMode);
  return { kind, rows, targets: targets.map(i => [i % N, (i / N) | 0]), depth: r.depth, tree: r.tree };
}

/* ---------- life and death ---------- */
function polyomino(size) {
  const corner = rnd() < .5, maxY = size >= 6 ? 3 : 2;
  const cells = new Set([corner ? idx(0, 0) : idx(2 + ri(3), 0)]);
  let guard = 0;
  while (cells.size < size && guard++ < 100) {
    const arr = [...cells], c = arr[ri(arr.length)], x = c % N, y = (c / N) | 0;
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][ri(4)], X = x + dx, Y = y + dy;
    if (inB(X, Y) && Y <= maxY && X <= 6) cells.add(idx(X, Y));
  }
  return cells.size === size ? cells : null;
}
function ldCandidate() {
  const P = polyomino(MINSZ + ri(MAXSZ - MINSZ + 1)); if (!P) return null;
  const nb = new Pos(N).g.nb;
  const W = new Set(); for (const c of P) for (const k of nb[c]) if (!P.has(k)) W.add(k);
  const A = new Set(); for (const w of W) for (const k of nb[w]) if (!P.has(k) && !W.has(k)) A.add(k);
  const zone = new Set(P);
  const D = kind === 'tuer' ? 2 : 1, At = 3 - D;
  const s = new Uint8Array(N * N);
  for (const w of W) s[w] = D; for (const a of A) s[a] = At;
  // perturbations
  const wl = [...W];
  for (let k = ri(PERTURB + 1); k > 0; k--) {
    const r = rnd();
    if (r < .4) { const w = wl[ri(wl.length)]; if (s[w] === D) { s[w] = 0; zone.add(w); } }
    else if (r < .75) { const arr = [...P].filter(c => s[c] === 0); if (arr.length) s[arr[ri(arr.length)]] = At; }
    else { const arr = [...P].filter(c => s[c] === 0); if (arr.length) s[arr[ri(arr.length)]] = D; }
  }
  // defender stones must form one group, and no stone may start in atari
  const pos = new Pos(N); pos.s = s;
  const ds = []; for (let i = 0; i < N * N; i++) if (s[i] === D) ds.push(i);
  if (!ds.length || groupOf(pos, ds[0]).length !== ds.length) return null;
  for (let i = 0; i < N * N; i++) if (s[i] && libCount(pos, i) < 2) return null;
  if ([...zone].filter(i => !s[i]).length < 2) return null;
  // the attacker's wall must be safe: each of its groups keeps two liberties outside the zone
  for (let i = 0; i < N * N; i++) if (s[i] === At) {
    const outside = new Set();
    for (const j of groupOf(pos, i)) for (const k of nb[j]) if (s[k] === 0 && !zone.has(k)) outside.add(k);
    if (outside.size < 2) return null;
  }
  // orient
  const t = ri(8), ts = new Uint8Array(N * N), tz = new Set();
  for (let i = 0; i < N * N; i++) ts[tfIdx(i, t)] = s[i];
  for (const z of zone) tz.add(tfIdx(z, t));
  const tp = new Pos(N); tp.s = ts;
  const r = buildTree(tp, D, tz);
  if (r.status !== 'ok' || r.firstMoves.length !== 1) return null;
  const depth = mainLine(r.tree).length;
  if (depth < MIN_DEPTH) return null;
  const rows = []; for (let y = 0; y < N; y++) { let row = ''; for (let x = 0; x < N; x++) row += '.XO'[ts[y * N + x]]; rows.push(row); }
  return { kind, rows, zone: [...tz].map(i => [i % N, (i / N) | 0]), defender: D, depth, tree: r.tree };
}

/* ---------- main loop ---------- */
const outDir = path.join(__dirname, 'found');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, kind + '.json');
const found = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : [], seen = new Set(found.map(c => canon(c.rows)));
const start = found.length;
const t0 = Date.now();
let tries = 0;
while (found.length - start < COUNT && Date.now() - t0 < SECONDS * 1000) {
  tries++;
  let c = null;
  try { c = (kind === 'tuer' || kind === 'vivre') ? ldCandidate() : captureCandidate(); }
  catch (e) { if (e.message !== 'budget') throw e; } // too long to solve: skip it
  if (!c) continue;
  const key = canon(c.rows);
  if (seen.has(key)) continue;
  seen.add(key); found.push(c);
  fs.writeFileSync(out, JSON.stringify(found));
  console.log(`${kind}: ${found.length - start}/${COUNT} (essai ${tries}, ${((Date.now() - t0) / 1000).toFixed(0)} s, profondeur ${c.depth})`);
}
console.log(`${kind}: terminé, ${found.length - start} nouveaux problèmes (${found.length} au total) en ${tries} essais`);
