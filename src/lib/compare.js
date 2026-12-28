/**
 * Up to four validators side by side (/compare): what is compared, which end of a figure is the
 * better one and what comes out of it in words. Only strings and numbers, no page: the function of
 * Cloudflare Pages names the chosen ones in the preview of a link.
 */
import { cardName, pctShort, solShort, townOf } from './cards.js';

export const MOST = 4;
const cents = (v) => `${v.toFixed(2)}%`, share = (v) => (v < 0.05 ? '<0.1%' : v < 10 ? `${v.toFixed(1)}%` : `${Math.round(v)}%`), some = (v) => v != null && Number.isFinite(v);

/** One shape for a row of cards.json and for a record of validators.json. */
export const fromCard = (c) => ({ vote: c.vote, name: cardName(c), city: townOf(c), country_code: c.country_code, provider: c.provider, stake: c.stake_sol, offline: c.delinquent, commission: c.commission_pct, mev: c.mev_commission_pct, next: c.commission_next_pct, next_epoch: c.commission_from_epoch, shared: c.shared_fate_pct, online: c.online_90d_pct, missed: c.missed_votes_pct, passed: c.checks_passed, failed: c.checks_failed, kept: c.kept_pct, apy: c.apy_pct });
export const fromRecord = (r, name) => ({
  vote: r.vote_account, name, city: r.geolocation?.city || '', country_code: r.geolocation?.country_code, provider: r.geolocation?.provider, stake: (r.activated_stake_lamports || 0) / 1e9, offline: !!r.delinquent, commission: r.commission, mev: r.mev_commission == null ? null : r.mev_commission / 100, next: r.commission_ahead?.to_pct ?? null, next_epoch: r.commission_ahead?.from_epoch ?? null,
  shared: r.shared_fate?.pct, online: r.uptime?.online_90d_pct, missed: r.votes?.previous?.missed_own_pct ?? r.votes?.missed_own_pct, passed: r.checks?.passed, failed: r.checks?.failed, kept: r.rewards?.kept_pct, apy: r.rewards?.apy_pct,
});

/**
 * The rows of the table by what they are about: [key, name, what it means, the better end (1 high,
 * -1 low, 0 none), how the figure reads]. A row that nobody has a figure for is left out.
 */
export const GROUPS = [
  ['What reaches its stakers', [
    ['apy', 'A year of staking', 'What the last 30 epochs would bring in a year, after the commission', 1, cents],
    ['kept', 'Passed on', 'Of every 100 SOL that its stake could earn', 1, (v) => (v > 99.95 && v < 100 ? '99.9' : `${+v.toFixed(1)}`)],
    ['commission', 'Commission', 'On the rewards of its stakers', -1, (v) => pctShort(v)],
    ['mev', 'Commission on MEV', 'It hardly changes what a staker gets', 0, (v) => pctShort(v)],
  ]],
  ['How it works', [
    ['online', 'Online', 'In the last 90 days', 1, (v) => (v >= 99.995 ? '100%' : v >= 99 ? `${(Math.floor(v * 100) / 100).toFixed(2)}%` : `${v.toFixed(1)}%`)],
    ['missed', 'Missed votes', 'In the last full epoch', -1, (v) => (v === 0 ? 'none' : v < 0.01 ? '<0.01%' : cents(v))],
  ]],
  ['What it does for Solana', [
    ['shared', 'Shared risk', 'The part of all stake at the same provider or in the same country', -1, share],
    ['passed', 'Checks passed', 'Votes, time online, leader slots, fees and a name', 1, (v, x) => `${v} of ${v + (x.failed || 0)}`],
  ]],
];
const ROWS = GROUPS.flatMap(([, rows]) => rows);

/** Who has the best figure of a row, as places in the list: none when all are equal by what is written, or when fewer than two have a figure. */
export function bestOf(list, [key, , , better, read]) {
  const had = list.map((x, i) => [i, x[key]]).filter(([, v]) => some(v));
  if (!better || had.length < 2) return [];
  const top = had.reduce((a, [, v]) => (better * v > better * a ? v : a), had[0][1]), text = (v, i) => read(v, list[i]), said = text(top, had.find(([, v]) => v === top)[0]);
  const best = had.filter(([i, v]) => text(v, i) === said).map(([i]) => i);
  return best.length === had.length ? [] : best;
}

/** The validator in the middle for every row, of those that vote: { key: figure }. */
export function middleOf(all) {
  const out = {};
  const middle = (get) => { const v = all.filter(x => !x.offline).map(get).filter(some).sort((a, b) => a - b); return v.length > 9 ? v[Math.floor(v.length / 2)] : null; };
  for (const [key] of ROWS) { const v = middle(x => x[key]); if (v != null) out[key] = v; }
  out.judged = middle(x => (some(x.passed) ? x.passed + (x.failed || 0) : null));   // how many checks there is something to judge by
  return out;
}
/** The commission above zero that most validators take. */
export function usualCommission(all) {
  const many = new Map();
  for (const x of all) if (!x.offline && some(x.apy) && x.commission > 0 && x.commission < 100) many.set(x.commission, (many.get(x.commission) || 0) + 1);
  return [...many].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
/**
 * Does size pay? Those that take the same commission in four equal groups, the most stake first:
 * [{ name, from, to, middle, validators, apy, online, missed }], from and to = the least and the most stake
 * in the group, the rest is the one in its middle; null when there are too few of them.
 */
export function quarters(all, commission) {
  const same = all.filter(x => !x.offline && some(x.apy) && x.commission === commission).sort((a, b) => b.stake - a.stake), n = same.length, cut = (i) => Math.round((i * n) / 4);
  const mid = (l, key) => { const v = l.map(x => x[key]).filter(some).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  return n < 40 ? null : ['The largest quarter', 'The second quarter', 'The third quarter', 'The smallest quarter'].map((name, i) => { const l = same.slice(cut(i), cut(i + 1)); return { name, from: l[l.length - 1].stake, to: l[0].stake, middle: mid(l, 'stake'), validators: l.length, apy: mid(l, 'apy'), online: mid(l, 'online'), missed: mid(l, 'missed') }; });
}

const SAY = {
  shared: (n, who, v) => `${who} ${n === 1 ? 'shares its' : 'share their'} provider or country with the least stake, ${v} of all.`,
  kept: (n, who, v) => `${who} passed on the most to ${n === 1 ? 'its' : 'their'} stakers, ${v} of every 100 SOL.`,
  commission: (n, who, v) => `${who} ${n === 1 ? 'takes' : 'take'} the lowest commission, ${v}.`,
  missed: (n, who, v) => `${who} missed ${v === 'none' ? 'no votes' : `the fewest votes, ${v}`}.`,
  online: (n, who, v) => `${who} ${n === 1 ? 'was' : 'were'} online ${v === '100%' ? 'all of the last 90 days' : `the longest, ${v} of the last 90 days`}.`,
};
export const together = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
/** What stands out, in sentences: for the network first, then what reaches the stakers, then votes. The commission only where nothing is known of what was passed on. */
export function inWords(list) {
  const out = [];
  for (const key of ['shared', 'kept', 'commission', 'missed', 'online']) {
    if (key === 'commission' && list.some(x => some(x.kept))) continue;
    const row = ROWS.find(r => r[0] === key), best = bestOf(list, row);
    if (best.length && best.length <= 2) out.push(SAY[key](best.length, together(best.map(i => list[i].name)), row[4](list[best[0]][key], list[best[0]])));
  }
  return out;
}
/** The accounts of an address, "a,b,c": each once, four at most. */
export const idsOf = (text) => [...new Set(String(text || '').split(',').map(x => x.trim()).filter(x => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x)))].slice(0, MOST);
/** The preview of a link to a comparison: { title, text }, null for fewer than two. */
export function previewOf(cards, ids) {
  const list = ids.map(id => cards.find(c => c.vote === id || c.identity === id)).filter(Boolean).map(fromCard);
  if (list.length < 2) return null;
  return { title: `${together(list.map(x => x.name))} compared | SONDA`, text: `${inWords(list).slice(0, 3).join(' ')} ${list.map(x => `${x.name}: ${x.city || 'place unknown'}, ${solShort(x.stake)} SOL`).join('; ')}.`.trim() };
}
