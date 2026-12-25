/**
 * What the pages about the whole network take from past.json and trends.json (one format): for
 * every epoch how many validators, providers, cities and countries hold a third of the stake, the
 * largest of each, the middle of the stake and the clients. The browser makes it from the files;
 * a function of Cloudflare has no time to read past.json and gets src/data/past-lines.json, made
 * by tools/past-months.mjs with the same code. Only numbers and strings here, no page.
 */
const known = (key) => key && !/^(unknown|unresolved|null)$/i.test(key);

/** Shares of the clients that ever had 0.1% of the stake. */
export const clientLines = (d) => Object.fromEntries(Object.entries(d.by.client || {}).filter(([, x]) => x.stake_pct.some(v => v >= 0.1)).map(([key, x]) => [key, x.stake_pct]));

/** only: the epochs, by their number in the list, whose largest places are needed; without it all of them. */
export function pastLines(d, only = null) {
  const L = d.lines, n = d.epochs.length, names = {}, top = {}, first = {};
  for (const dim of ['provider', 'city', 'country']) {
    const rows = Object.entries(d.by[dim] || {}).filter(([key]) => known(key)), big = rows.filter(([, x]) => x.stake_pct.some(v => v >= 8)), list = [];
    // the largest place of every epoch: [its number in names, its share]
    top[dim] = d.epochs.map((_, i) => {
      if (only && !only.includes(i)) return null;
      let best = null, share = 0;
      for (const [key, x] of big.length ? big : rows) { const v = x.stake_pct[i] || 0; if (v > share) { best = key; share = v; } }
      if (best == null) return null;
      let at = list.indexOf(best);
      if (at < 0) at = list.push(best) - 1;
      return [at, share];
    });
    names[dim] = list;
    // everybody at the first epoch: [validators, share]
    first[dim] = Object.fromEntries(rows.filter(([, x]) => (x.stake_pct[0] || 0) >= 0.1 || (x.validators[0] || 0) >= 10).map(([key, x]) => [key, [x.validators[0] || 0, x.stake_pct[0] || 0]]));
  }
  return {
    epochs: d.epochs, dates: d.dates, validators: L.validators, stake_sol: L.stake_sol,
    ...Object.fromEntries(['validator', 'provider', 'city', 'country'].map(k => [`third_${k}`, L[`nakamoto_${k}`] || new Array(n).fill(null)])),
    half_km: L.half_km || new Array(n).fill(null), centre: L.centre || new Array(n).fill(null), names, top, first, clients: clientLines(d), unsure: d.meta?.unsure || null,
  };
}

/** Two of them, one after the other; the first may be missing. */
export function joinLines(a, b) {
  if (!a || a.epochs[a.epochs.length - 1] !== b.epochs[0] - 1) return b;
  const n = a.epochs.length, m = b.epochs.length, out = { ...b, first: a.first, unsure: a.unsure || b.unsure, names: {}, top: {} };
  for (const k of ['epochs', 'dates', 'validators', 'stake_sol', 'third_validator', 'third_provider', 'third_city', 'third_country', 'half_km', 'centre']) out[k] = [...a[k], ...b[k]];
  for (const dim of Object.keys(b.top)) {
    out.names[dim] = [...a.names[dim]];
    const at = b.names[dim].map(name => { const i = out.names[dim].indexOf(name); return i < 0 ? out.names[dim].push(name) - 1 : i; });
    out.top[dim] = [...a.top[dim], ...b.top[dim].map(x => x && [at[x[0]], x[1]])];
  }
  out.clients = joinClients(a.clients, b.clients, n, m);
  return out;
}
export function joinClients(a, b, n, m) {
  const out = {};
  for (const key of new Set([...Object.keys(b), ...Object.keys(a)])) out[key] = [...(a[key] || new Array(n).fill(0)), ...(b[key] || new Array(m).fill(0))];
  return out;
}
