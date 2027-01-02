/* Répétition espacée (boîtes de Leitner) et série du jour.
   Fonctions pures sur un objet d'état sérialisable en JSON :
   { cards: { id: { box, due, seen, ok, last, lastOk } }, days: { date: { done, ok } }, series } */
(function (root) {
  const INTERVALS = [1, 1, 3, 7, 14, 30]; // jours avant de revoir un problème, selon sa boîte
  const SERIES_SIZE = 10, MAX_REVIEWS = 6;

  const pad = n => String(n).padStart(2, '0');
  function today(d = new Date()) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(date, n) {
    const [y, m, d] = date.split('-').map(Number);
    return today(new Date(y, m - 1, d + n));
  }
  function empty() { return { cards: {}, days: {}, series: null }; }

  /* Record the first attempt at a problem. */
  function record(state, id, ok, date) {
    const c = state.cards[id] || { box: 0, due: null, seen: 0, ok: 0 };
    c.seen++;
    if (ok) { c.ok++; c.box = Math.min(c.box + 1, 5); c.due = addDays(date, INTERVALS[c.box]); }
    else { c.box = 0; c.due = addDays(date, 1); }
    c.last = date; c.lastOk = ok;
    state.cards[id] = c;
    const d = state.days[date] || (state.days[date] = { done: 0, ok: 0 });
    d.done++; if (ok) d.ok++;
    return c;
  }

  /* New problems in order of level, alternating between themes inside a level. */
  function newOrder(problems) {
    const rank = new Map(), seenInTheme = {};
    problems.forEach(p => { const k = seenInTheme[p.theme] = (seenInTheme[p.theme] || 0) + 1; rank.set(p.id, k); });
    return problems.slice().sort((a, b) => a.level - b.level || rank.get(a.id) - rank.get(b.id));
  }

  /* Ten problems: due reviews first (oldest first), then new ones, then practice. */
  function buildSeries(state, problems, date, exclude = new Set(), size = SERIES_SIZE) {
    const due = problems.filter(p => state.cards[p.id] && state.cards[p.id].due <= date && !exclude.has(p.id))
      .sort((a, b) => state.cards[a.id].due.localeCompare(state.cards[b.id].due) || state.cards[a.id].box - state.cards[b.id].box);
    const fresh = newOrder(problems).filter(p => !state.cards[p.id] && !exclude.has(p.id));
    const ids = due.slice(0, MAX_REVIEWS).map(p => p.id);
    for (const p of fresh) { if (ids.length >= size) break; ids.push(p.id); }
    for (const p of due.slice(MAX_REVIEWS)) { if (ids.length >= size) break; ids.push(p.id); }
    if (ids.length < size) {
      const practice = problems.filter(p => state.cards[p.id] && !ids.includes(p.id) && !exclude.has(p.id))
        .sort((a, b) => state.cards[a.id].box - state.cards[b.id].box || state.cards[a.id].due.localeCompare(state.cards[b.id].due));
      for (const p of practice) { if (ids.length >= size) break; ids.push(p.id); }
    }
    return { date, ids, results: {}, requeued: [], index: 0, bonus: exclude.size > 0 };
  }

  /* Result of a problem inside the series; a first failure comes back at the end. */
  function seriesResult(series, id, ok) {
    if (!(id in series.results)) series.results[id] = ok;
    if (!ok && !series.requeued.includes(id)) { series.requeued.push(id); series.ids.push(id); }
  }

  /* Free training: a new problem if there is one, else one due for review, else the one
     seen longest ago; never one of the `recent` ids while something else is available. */
  function pickNext(state, problems, date, recent = []) {
    if (!problems.length) return null;
    const rec = new Set(recent), card = id => state.cards[id];
    const fresh = newOrder(problems).filter(p => !card(p.id) && !rec.has(p.id));
    if (fresh.length) return fresh[0].id;
    const old = problems.filter(p => card(p.id) && !rec.has(p.id));
    const due = old.filter(p => card(p.id).due <= date).sort((a, b) => card(a.id).due.localeCompare(card(b.id).due) || card(a.id).box - card(b.id).box);
    if (due.length) return due[0].id;
    if (old.length) return old.sort((a, b) => (card(a.id).last || '').localeCompare(card(b.id).last || '') || card(a.id).box - card(b.id).box)[0].id;
    // everything was seen recently: the least recent one
    const order = recent.filter(id => problems.some(p => p.id === id));
    return order.length ? order[0] : problems[0].id;
  }

  function streak(state, date) {
    let n = 0, d = state.days[date] ? date : addDays(date, -1);
    while (state.days[d] && state.days[d].done > 0) { n++; d = addDays(d, -1); }
    return n;
  }

  function themeStats(state, problems) {
    const out = {};
    for (const p of problems) {
      const t = out[p.theme] || (out[p.theme] = { total: 0, tried: 0, seen: 0, ok: 0, mastered: 0 });
      t.total++;
      const c = state.cards[p.id];
      if (c) { t.tried++; t.seen += c.seen; t.ok += c.ok; if (c.box >= 2) t.mastered++; }
    }
    return out;
  }

  const api = { INTERVALS, SERIES_SIZE, today, addDays, empty, record, newOrder, buildSeries, seriesResult, pickNext, streak, themeStats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRS = api;
})(typeof window !== 'undefined' ? window : this);
