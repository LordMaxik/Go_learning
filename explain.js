/* Explications des tsumego : décrit chaque coup d'une ligne (atari, libertés, capture,
   sacrifice, yeux…), dit pourquoi un mauvais coup échoue et rappelle l'idée du thème.
   Tout est calculé sur le plateau à partir des données du problème, coup par coup.
   Utilisable dans le navigateur (window.EXPLAIN) et sous Node (module.exports). */
(function (root, E) {
  const { Pos, play, libCount, groupOf, PASS } = E;
  const N = 9;

  const LESSONS = {
    capture1: 'Compte les libertés : ce sont les intersections vides qui touchent un groupe. Un groupe qui n’en a plus qu’une est « en atari » ; en occupant cette dernière liberté, tu le captures. Avant chaque coup, cherche d’abord les groupes en atari, les tiens comme ceux de l’adversaire.',
    bord: 'Près du bord, une pierre a peu de place. Fais atari du côté du centre pour la pousser vers le bord : elle y perd ses libertés et tu la captures au coup suivant. Si tu fais atari du côté du bord, elle s’enfuit vers le centre, où elle gagne des libertés.',
    double: 'Un double atari met deux groupes en atari d’un seul coup. Blanc ne peut en sauver qu’un : tu captures l’autre. Cherche les points qui sont à la fois une liberté de deux groupes faibles, surtout quand ils ne sont pas reliés entre eux.',
    echelle: 'Dans une échelle, chaque atari ne laisse à Blanc qu’une seule fuite. Il court en zigzag sans jamais dépasser deux libertés, jusqu’au bord ou jusqu’à tes pierres. Fais toujours atari du côté qui le ramène vers tes pierres. Avant de lancer une échelle, regarde sa diagonale : une pierre blanche sur le trajet la fait échouer.',
    filet: 'Le filet (geta) ne touche pas la pierre : il ferme la sortie, souvent en diagonale. Blanc garde des libertés, mais chaque tentative de fuite se heurte à un nouvel atari. C’est la solution quand un atari direct laisserait Blanc s’échapper ou quand l’échelle ne marche pas.',
    snap: 'La prise en retour (uttegaeshi) : tu offres une pierre là où Blanc doit la prendre. En capturant, Blanc remplit lui-même sa dernière liberté, et tu reprends aussitôt tout le groupe au même endroit. Pense-y quand un groupe blanc n’a plus que deux libertés très proches l’une de l’autre.',
    capture: 'Pour capturer en plusieurs coups, l’ordre compte. Commence par le côté qui empêche Blanc de rejoindre d’autres pierres ou de gagner des libertés, et vérifie à chaque coup que tes propres pierres ne deviennent pas faibles : Blanc peut contre-attaquer en mettant une pierre noire en atari.',
    semeai: 'Dans une course aux libertés (semeai), deux groupes sans yeux se touchent : le premier qui n’a plus de liberté est capturé. Compte les libertés des deux groupes. Remplis d’abord les libertés extérieures de Blanc, celles qui ne touchent que lui ; garde les libertés communes pour la fin, car les remplir te retire aussi une liberté. Avec autant de libertés que Blanc et le trait, tu gagnes.',
    tuer: 'Un groupe vit s’il a deux vrais yeux séparés. Pour tuer, réduis son espace de l’extérieur ou joue sur son point vital : le point qui, pour Blanc, partagerait l’espace en deux yeux. Les formes « trois en ligne », « quatre en T » ou « cinq en bulle » meurent si tu joues au centre.',
    vivre: 'Pour vivre, il faut deux vrais yeux séparés. Agrandis ton espace si tu peux, puis occupe toi-même le point vital avant l’adversaire. Quand deux points différents te donneraient chacun le second œil, tu es vivant : si Blanc en prend un, tu joues l’autre (c’est « miai »).'
  };
  const RACE = new Set(['semeai']), LD = new Set(['tuer', 'vivre']);

  const idxOf = k => { if (k === 'pass') return PASS; const [x, y] = k.split(',').map(Number); return y * N + x; };
  const pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
  const libs = n => n === 0 ? 'aucune liberté' : n === 1 ? 'une seule liberté' : n + ' libertés';

  function posOf(P) {
    const p = new Pos(N);
    P.rows.forEach((r, y) => [...r].forEach((c, x) => { p.s[y * N + x] = c === 'X' ? 1 : c === 'O' ? 2 : 0; }));
    return p;
  }
  function uniq(p, stones) {
    const out = [], seen = new Set();
    for (const s of stones) { if (seen.has(s) || !p.s[s]) continue; const g = groupOf(p, s); g.forEach(j => seen.add(j)); out.push(g); }
    return out;
  }
  function targetsOf(P, p) {
    const t = (P.targets || []).map(([x, y]) => y * N + x);
    if (P.theme !== 'capture1' || !p) return t;
    const a = t.filter(i => p.s[i] === 2 && libCount(p, i) === 1);
    return a.length ? a : t;
  }
  /* Stones of the attacked white group(s), followed through the line. */
  function tracked(P, p, memo) {
    const t = memo.t.filter(i => p.s[i] === 2);
    return t.length ? uniq(p, t) : [];
  }
  const minLib = (p, groups) => groups.length ? Math.min(...groups.map(g => libCount(p, g[0]))) : 0;
  function adjGroups(p, i, colour) {
    const out = [], seen = new Set();
    for (const k of p.g.nb[i]) if (p.s[k] === colour && !seen.has(k)) { const g = groupOf(p, k); g.forEach(j => seen.add(j)); out.push(g); }
    return out;
  }
  /* black groups in contact with the target (for races) */
  function raceBlack(p, groups) {
    const seen = new Set(), out = [];
    for (const g of groups) for (const j of g) for (const k of p.g.nb[j]) if (p.s[k] === 1 && !seen.has(k)) { const h = groupOf(p, k); h.forEach(q => seen.add(q)); out.push(h); }
    return out;
  }
  /* true eyes of colour c: empty points surrounded by c, with the usual diagonal rule */
  function eyes(p, c) {
    let n = 0;
    for (let i = 0; i < N * N; i++) {
      if (p.s[i]) continue;
      if (!p.g.nb[i].every(k => p.s[k] === c)) continue;
      let bad = 0; for (const k of p.g.dg[i]) if (p.s[k] === 3 - c) bad++;
      if (p.g.edge[i] ? bad === 0 : bad <= 1) n++;
    }
    return n;
  }
  const touches = (p, i, c) => p.g.nb[i].some(k => p.s[k] === c);

  /* ---------- one move ---------- */
  function describe(P, p, c, m, ctx) {
    const theme = P.theme, race = RACE.has(theme), ld = LD.has(theme);
    const before = p.clone();
    const tBefore = tracked(P, before, ctx), lBefore = minLib(before, tBefore);
    const caps = play(p, m, c);
    const tAfter = tracked(P, p, ctx), lAfter = minLib(p, tAfter);
    const first = ctx.step === 0, last = ctx.last, sure = !ctx.bad; // no promises about a move that fails
    if (m === PASS) {
      if (ctx.more) return theme === 'tuer'
        ? 'Blanc ne trouve pas de défense et joue ailleurs. Mais le travail n’est pas fini : si Blanc pouvait jouer deux fois de suite ici, il vivrait. Noir doit donc terminer.'
        : theme === 'vivre' ? 'Blanc joue ailleurs. Noir doit quand même finir de vivre : deux coups blancs de suite ici le tueraient.'
        : 'Blanc n’a pas de défense utile et joue ailleurs. Noir doit quand même finir la capture, sinon Blanc se sauverait.';
      if (ld) return theme === 'tuer' ? 'Blanc n’a plus de coup utile ici : quoi qu’il joue, il ne fera pas deux yeux.' : 'Blanc n’a plus de coup utile : il ne peut plus t’empêcher de vivre.';
      return 'Blanc n’a plus de défense : ses pierres sont prises quoi qu’il fasse, il joue ailleurs.';
    }
    const parts = [];
    if (c === 1) {
      /* ---- Black ---- */
      if (ld) {
        if (caps) parts.push(`Noir capture ${pl(caps, 'pierre')}.`);
        const self = libCount(p, m);
        if (theme === 'tuer') {
          if (!caps && self === 1) parts.push('Noir joue à l’intérieur, là où Blanc peut capturer : c’est un sacrifice qui empêche Blanc de faire un œil à cet endroit.');
          else if (!sure && !caps) parts.push(touches(before, m, 1) ? 'Noir réduit l’espace de Blanc depuis l’extérieur.' : 'Noir se place à l’intérieur de l’espace blanc.');
          else if (first && !caps) parts.push(touches(before, m, 1) ? 'Noir réduit l’espace de Blanc depuis l’extérieur : moins de place, moins d’yeux possibles.' : 'Noir se place au cœur de l’espace blanc : c’est le point vital, celui qui aurait partagé l’espace en deux yeux.');
          else if (!caps) parts.push(touches(before, m, 1) ? 'Noir continue de réduire l’espace.' : 'Noir occupe le point qui aurait donné un second œil à Blanc.');
          if (last) parts.push('Blanc ne peut plus faire deux yeux : son groupe est mort, Noir pourra le capturer plus tard sans se presser.');
        } else {
          const e0 = eyes(before, 1), e1 = eyes(p, 1);
          if (e1 > e0 && !caps) parts.push(e1 >= 2 ? 'Noir forme son second œil.' : 'Noir forme un œil.');
          else if (!sure && !caps) parts.push(touches(before, m, 2) ? 'Noir bloque Blanc pour agrandir son espace.' : 'Noir joue à l’intérieur de son espace.');
          else if (first && !caps) parts.push(touches(before, m, 2) ? 'Noir agrandit son espace en bloquant Blanc : plus de place pour faire deux yeux.' : 'Noir occupe le point vital de son propre espace : il le partage en deux.');
          else if (!caps) parts.push('Noir défend l’endroit menacé.');
          if (last) parts.push(eyes(p, 1) >= 2 ? 'Deux vrais yeux : le groupe noir est vivant pour toujours.' : 'Le groupe noir aura forcément deux yeux : si Blanc menace l’un, Noir complète l’autre. Il est vivant.');
        }
        return parts.join(' ');
      }
      if (caps && theme === 'capture1') return `Ce groupe blanc n’avait plus qu’une liberté : Noir l’occupe et capture ${pl(caps, 'pierre')}.`;
      if (caps && !tAfter.length) return `Noir capture ${pl(caps, 'pierre')} : le groupe blanc est pris.`;
      if (caps && last) return `Noir capture ${pl(caps, 'pierre')} : objectif atteint.`;
      if (caps) parts.push(`Noir capture ${pl(caps, 'pierre')}.`);
      const self = libCount(p, m);
      const inAtari = adjGroups(p, m, 2).filter(g => libCount(p, g[0]) === 1);
      if (self === 1 && !caps) parts.push('Noir se met volontairement en atari : c’est un sacrifice.');
      if (inAtari.length >= 2) parts.push(sure ? 'Double atari : deux groupes blancs n’ont plus qu’une liberté, Blanc ne pourra en sauver qu’un.' : 'Deux groupes blancs sont en atari.');
      else if (lAfter === 1 && lBefore > 1 && !sure) parts.push('Atari : le groupe blanc n’a plus qu’une liberté.');
      else if (lAfter === 1 && lBefore > 1) {
        if (theme === 'bord' && first) parts.push('Atari du côté du centre : Blanc n’a plus qu’une liberté, qui le pousse vers le bord.');
        else if (theme === 'echelle') parts.push(first ? 'Atari : Blanc n’a plus qu’une liberté, et Noir bloque le côté par lequel il voudrait fuir. L’échelle commence.' : 'Nouvel atari, toujours du côté qui empêche la fuite.');
        else parts.push('Atari : le groupe blanc n’a plus qu’une liberté.');
      } else if (race) {
        const b = raceBlack(p, tAfter);
        parts.push(`Noir remplit une liberté de Blanc. Compte : Blanc ${libs(lAfter)}, Noir ${libs(minLib(p, b))}.`);
      } else if (lAfter < lBefore) parts.push(`Blanc passe de ${lBefore} à ${libs(lAfter)}.`);
      else if (!caps && self > 1 && !sure) parts.push(`Noir ne touche pas le groupe blanc, qui garde ${libs(lAfter)}.`);
      else if (!caps && self > 1) parts.push(theme === 'filet' || first
        ? `Noir ne touche pas le groupe blanc : il ferme sa sortie. Blanc garde ${libs(lAfter)}, mais chaque fuite se heurtera à un atari.`
        : `Noir se renforce et ferme le passage (Blanc garde ${libs(lAfter)}).`);
      return parts.join(' ');
    }
    /* ---- White ---- */
    if (ld) {
      if (caps) parts.push(`Blanc capture ${pl(caps, 'pierre')} noire${caps > 1 ? 's' : ''}.`);
      if (theme === 'tuer') {
        const e0 = eyes(before, 2), e1 = eyes(p, 2);
        if (!caps) parts.push(e1 > e0 ? 'Blanc forme un œil et cherche le second.' : touches(before, m, 1) ? 'Blanc bloque pour garder de la place.' : 'Blanc essaie de partager son espace pour faire deux yeux.');
      } else {
        const blackAtari = adjGroups(p, m, 1).some(g => libCount(p, g[0]) === 1);
        if (!caps) parts.push(blackAtari ? 'Blanc met des pierres noires en atari.' : touches(before, m, 1) && !touches(before, m, 2) ? 'Blanc se place à l’intérieur de l’espace noir pour l’empêcher de faire deux yeux.' : 'Blanc réduit l’espace noir de l’extérieur.');
      }
      return parts.join(' ');
    }
    if (caps) {
      parts.push(`Blanc capture ${pl(caps, 'pierre')} noire${caps > 1 ? 's' : ''}`);
      parts[0] += lAfter === 1 ? ', mais son groupe n’a toujours qu’une liberté : c’est le piège !' : lAfter ? ` et remonte à ${libs(lAfter)}.` : '.';
      return parts.join(' ');
    }
    const counter = adjGroups(p, m, 1).filter(g => libCount(p, g[0]) === 1);
    if (counter.length) parts.push('Blanc contre-attaque en mettant une pierre noire en atari.');
    if (race) {
      const b = raceBlack(p, tAfter);
      parts.push(`Blanc remplit une liberté de Noir. Compte : Noir ${libs(minLib(p, b))}, Blanc ${libs(lAfter)}.`);
    } else if (lAfter > lBefore) parts.push(lAfter === 2 ? 'Blanc allonge pour fuir : il remonte à 2 libertés.' : `Blanc allonge : son groupe a maintenant ${libs(lAfter)}.`);
    else if (!counter.length && theme === 'double' && tBefore.length > 1) parts.push('Blanc sauve une des deux pierres, mais l’autre reste en atari.');
    else if (!counter.length) parts.push(lAfter === 1 ? 'Blanc essaie de s’échapper, mais n’a toujours qu’une liberté.' : `Blanc tente de sortir, mais il reste à ${libs(lAfter)}.`);
    return parts.join(' ');
  }

  /* ---------- lines ---------- */
  function mainLine(P) {
    const out = []; let node = P.tree;
    while (node) {
      const k = Object.keys(node.ok)[0]; if (!k) break;
      out.push([1, idxOf(k)]);
      const nx = node.ok[k]; if (!nx.r) break;
      out.push([2, idxOf(nx.r)]); node = nx.n;
    }
    return out;
  }
  /* moves: [[colour, index]]; returns [{c, i, text, caps}] */
  function line(P, moves, opts = {}) {
    const p = posOf(P), ctx = { t: targetsOf(P, p), step: 0, last: false, bad: false };
    return moves.map(([c, m], k) => {
      ctx.step = k; ctx.last = !opts.open && k === moves.length - 1 && c === 1; ctx.bad = k === opts.bad; ctx.more = k < moves.length - 1;
      const before = p.caps[c];
      const text = describe(P, p, c, m, ctx);
      return { c, i: m, text, caps: p.caps[c] - before };
    }).map((st, k, all) => {
      const nx = all[k + 1];
      if (P.theme === 'tuer' && st.c === 2 && st.caps >= 2 && nx && nx.c === 1 && all.slice(0, k).some(o => o.c === 1 && o.i === nx.i))
        st.text += ' Mais l’espace libéré a une forme morte : Noir rejoue à l’intérieur, sur son point vital.';
      return st;
    });
  }

  /* Why a black move fails, after White's refutation (when there is one). */
  function miss(P, moves, m, ref) {
    const p = posOf(P), theme = P.theme, t = targetsOf(P, posOf(P));
    for (const [c, i] of moves) play(p, i, c);
    const p0 = p.clone();
    if (play(p, m, 1) < 0) return 'Ce coup est interdit.';
    const ld = LD.has(theme), race = RACE.has(theme);
    if (ref === undefined || ref === null) return P.miss;
    const caps = play(p, ref, 2);
    if (ld) {
      if (theme === 'tuer') return (eyes(p, 2) >= 2 ? 'Blanc répond et se fait deux vrais yeux : il est vivant.' : 'Blanc répond au bon endroit : il aura toujours la place de faire deux yeux.') + ' Ton coup venait trop tard ou au mauvais endroit : cherche le point qui partage l’espace blanc en deux.';
      return (caps ? 'Blanc capture des pierres noires et ' : 'Blanc ') + 'occupe le point clé : ton groupe ne pourra plus faire qu’un seul œil. Il fallait agrandir ou partager ton espace avant lui.';
    }
    const live = t.filter(i => p.s[i] === 2), groups = live.length ? uniq(p, live) : [];
    const L = minLib(p, groups);
    if (race) {
      if (caps) return `Blanc capture ${pl(caps, 'pierre')} noire${caps > 1 ? 's' : ''} et gagne la course.`;
      return 'Avec ce coup, tu perds un temps : Blanc prend l’avance et capturera ton groupe avant que tu captures le sien. Compte les libertés des deux groupes et remplis d’abord celles qui ne touchent que Blanc ; une liberté commune se remplit en dernier.';
    }
    if (caps) return `Blanc capture ${pl(caps, 'pierre')} noire${caps > 1 ? 's' : ''} et se libère : son groupe a maintenant ${libs(L)}.`;
    if (theme === 'capture1' && groups.length) return `Ce coup ne capture rien. Blanc en profite pour sauver son groupe en atari : il a maintenant ${libs(L)}.`;
    if (!groups.length) return P.miss;
    const self = adjGroups(p, ref, 1).some(g => libCount(p, g[0]) === 1);
    if (self) return `Blanc contre-attaque en mettant une de tes pierres en atari, et le groupe blanc garde ${libs(L)}.`;
    if (L >= 3) return `Blanc s’échappe : son groupe a maintenant ${libs(L)}, trop pour être capturé.`;
    if (L === 2) return 'Blanc remonte à 2 libertés et tu ne peux plus l’empêcher de s’échapper : un atari ne ferait que le pousser vers le large.';
    return P.miss;
  }

  /* Tempting first moves that fail, with White's answer. */
  function traps(P, max = 2) {
    const p = posOf(P), sol = idxOf(Object.keys(P.tree.ok)[0]);
    const t = targetsOf(P, p).filter(i => p.s[i] === 2), tg = uniq(p, t);
    const near = new Set(); for (const g of tg) for (const j of g) for (const k of p.g.nb[j]) if (!p.s[k]) near.add(k);
    const d = i => Math.abs(i % N - sol % N) + Math.abs(((i / N) | 0) - ((sol / N) | 0));
    const list = Object.entries(P.tree.bad).map(([k, w]) => ({ m: idxOf(k), w: idxOf(w) }))
      .sort((a, b) => (near.has(b.m) - near.has(a.m)) || d(a.m) - d(b.m));
    const out = [], texts = new Set();
    for (const { m, w } of list) {
      if (out.length >= max) break;
      const text = miss(P, [], m, w);
      if (texts.has(text)) continue;
      texts.add(text); out.push({ moves: [[1, m], [2, w]], text });
    }
    return out;
  }

  const api = { LESSONS, lesson: th => LESSONS[th] || '', mainLine, line, miss, traps, eyes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EXPLAIN = api;
})(typeof window !== 'undefined' ? window : this,
  typeof module !== 'undefined' && module.exports ? require('./engine.js') : { Pos, play, libCount, groupOf, PASS });
