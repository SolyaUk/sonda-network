/**
 * Pairs of servers that do not hear each other: current/<cluster>/unheard.json of the collector,
 *   { meta, fields: [leader, validator, lost, of], now: { epoch, turns, complete_pct, left_out_pct,
 *     validators, leaders, cost_sol, pairs: [[...], ...] }, previous: the last full epoch or null }
 * the largest losses first. One row = one direction: the leader has `lost` of the `of` votes of the
 * validator not in its blocks. Newer collectors add since_epoch, since_exact (false: it was so already
 * when SONDA began to look) and cost_sol (in a whole epoch, for both of them). For the page, its words
 * and the tools for assistants, so nothing of a browser is in here.
 */
const KEYS = ['leader', 'validator', 'lost', 'of'], MORE = ['since_epoch', 'since_exact', 'cost_sol'];
/** The epoch to speak of, with its pairs as objects: { epoch, full, pairs: [{ leader, validator, lost, of, since_epoch?, since_exact?, cost_sol? }], ... }, null without a file. */
export function pairsOf(file) {
  const e = [file?.previous, file?.now].find(x => Array.isArray(x?.pairs)), at = KEYS.map(k => file?.fields?.indexOf(k) ?? -1), more = MORE.map(k => [k, file?.fields?.indexOf(k) ?? -1]).filter(([, i]) => i >= 0);
  if (!e || at.some(i => i < 0)) return null;
  return { ...e, full: e === file.previous, pairs: e.pairs.map(p => ({ leader: p[at[0]], validator: p[at[1]], lost: p[at[2]], of: p[at[3]], ...Object.fromEntries(more.map(([k, i]) => [k, p[i]])) })) };
}
/**
 * Both directions of the same two servers in one entry, the dearest first where the cost is known:
 * [{ a, b, there, back, cost_sol, since_epoch, since_exact }]: there = a does not hear b, back = b does
 * not hear a, or null; since = the earlier of the two.
 */
export function couples(pairs) {
  const by = new Map(), out = [];
  for (const p of pairs) {
    const twin = by.get(`${p.validator}|${p.leader}`);
    if (twin && !twin.back) { twin.back = p; continue; }
    const x = { a: p.leader, b: p.validator, there: p, back: null };
    by.set(`${p.leader}|${p.validator}`, x); out.push(x);
  }
  for (const x of out) {
    const both = [x.there, x.back].filter(Boolean), first = both.filter(p => p.since_epoch != null).sort((p, q) => p.since_epoch - q.since_epoch)[0];
    x.cost_sol = both.some(p => p.cost_sol != null) ? both.reduce((sum, p) => sum + (p.cost_sol || 0), 0) : null;
    x.since_epoch = first?.since_epoch ?? null; x.since_exact = first ? first.since_exact !== false : null;
  }
  return out.sort((p, q) => (q.cost_sol ?? 0) - (p.cost_sol ?? 0));
}
/** With whom each one has this trouble, in either direction: Map vote -> Set of votes. */
export function partnersOf(pairs) {
  const by = new Map(), put = (a, b) => by.set(a, (by.get(a) || new Set()).add(b));
  for (const p of pairs) { put(p.leader, p.validator); put(p.validator, p.leader); }
  return by;
}
/** In how many couples one of the two has the same trouble with two more servers at least: that one should look first. */
export const withHub = (list, partners) => list.filter(x => Math.max(partners.get(x.a).size, partners.get(x.b).size) >= 3).length;
/**
 * Where an operator should look first, in a sentence; '' when nothing speaks for one of the two sides.
 * mine = with how many servers this one has the trouble, theirs = the same of each of those.
 */
export function sideText(mine, theirs) {
  const list = (theirs || []).filter(n => n > 0).sort((a, b) => a - b), least = list[0], middle = list[Math.floor((list.length - 1) / 2)];
  if (!mine || !list.length) return '';
  if (mine >= 3 && mine >= 2 * middle) return `It has this with ${mine} servers, so look at home first.`;
  if (least >= 3 && least >= 2 * mine) return list.length === 1 ? `The other one has this with ${least - 1} more, so the reason is most likely over there.` : `Each of the others has this with at least ${least - 1} more, so the reason is most likely over there.`;
  return mine >= 3 && middle >= 3 ? 'Servers on both sides have this with several others, so look at what lies between the two hosts: a route, or a filter of one of them.' : '';
}
/** "since epoch 1131", "at least since epoch 1125", '' when it is not known. */
export const sinceText = (x) => (x?.since_epoch == null ? '' : `${x.since_exact === false ? 'at least ' : ''}since epoch ${x.since_epoch}`);
/** Which part of all votes lost on the way was lost in these pairs, 0 to 1, counted by stake; null when it cannot be told. share(vote) = its share of all stake in percent. */
export function partOfLost(e, share) {
  if (!e?.turns || !e.left_out_pct) return null;
  const lost = e.pairs.reduce((sum, p) => sum + p.lost * (share(p.validator) || 0), 0) / (e.turns * 4), part = lost / e.left_out_pct;
  return part > 0 && part < 1.2 ? Math.min(1, part) : null;
}
/**
 * Epoch after epoch, from epochs/<cluster>/unheard.json: { epochs, pairs, cost_sol, complete_pct }, without
 * those that were hardly looked at. lines.couples counts two servers once, as this site does; without it
 * nothing is said, because lines.pairs counts both directions.
 */
export function overTime(file) {
  const l = file?.lines, most = Math.max(...(l?.turns || [0])), keep = (file?.epochs || []).map((_, i) => i).filter(i => (l?.turns?.[i] || 0) >= 0.7 * most && l.couples?.[i] != null), of = (k) => keep.map(i => l[k]?.[i] ?? null);
  return keep.length ? { epochs: keep.map(i => file.epochs[i]), pairs: of('couples'), cost_sol: of('cost_sol'), complete_pct: of('complete_pct') } : null;
}
/** How many couples there are between two kinds of place, of(vote) = the name of the place: [{ names: [a, b], n, votes: Set }], the most first. */
export function between(list, of) {
  const by = new Map();
  for (const x of list) {
    const names = [of(x.a), of(x.b)];
    if (!names[0] || !names[1]) continue;
    names.sort();
    const key = names.join('|'), g = by.get(key) || { key, names, n: 0, votes: new Set() };
    g.n++; g.votes.add(x.a); g.votes.add(x.b); by.set(key, g);
  }
  return [...by.values()].sort((p, q) => q.n - p.n || (p.key < q.key ? -1 : 1));
}
