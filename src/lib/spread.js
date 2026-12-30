/**
 * Homepage, "Decentralization metrics": how few it takes. Four rings cut the same way, for hosts, countries,
 * cities and validators: the largest first, the number in the middle says how many of them hold enough stake to
 * stop finality, and two lines outside the ring show how far those reach that slow it down and those that stop it.
 * Below them the indices of the textbooks, each on its own scale. All of it is in the summary:
 *   metrics.validators.stake_by_provider, _country, _city   { name: per cent of all stake }
 *   metrics.validators.decentralization.current             superminority_*, hhi_*, gini_*, shannon_*
 */
import { PIE_PALETTE } from './charts.js';
import { fmt, giniRating, hhiRating, shannonRating, smRating } from './formatters.js';
import { OTHERS, ringCard, ringItems, share } from './ring-card.js';
import { esc } from './ui.js';

const DIMS = [['provider', 'host', 'hosts'], ['country', 'country', 'countries'], ['city', 'city', 'cities']];

/** How many of the largest hold at least `level` per cent, and what they hold together. */
export function reach(shares, level) {
  let n = 0, got = 0;
  for (const v of Object.values(shares || {}).sort((a, b) => b - a)) { if (got >= level) break; got += v; n++; }
  return got >= level ? { n, pct: got } : null;
}

/** levels: [[per cent, what happens without it], ...], the lower one first; stop: the one that finality does not survive. */
export function spreadHtml(summary, cluster, levels, stop = levels.at(-1)[0]) {
  const v = summary?.metrics?.validators, dec = v?.decentralization?.current;
  if (!dec) return '';
  const [low, high] = levels, by = (key) => v[`stake_by_${key}`];
  const need = (key, level) => dec[`superminority_${key}_${level}`]?.value ?? (key === 'validator' ? null : reach(by(key), level)?.n ?? null);
  const middle = (key) => { const n = need(key, stop); return [n == null ? '-' : fmt(n), n === 1 ? 'can stop finality' : 'together can stop finality']; };
  const says = (key, one, many) => {
    const a = need(key, low[0]), b = need(key, high[0]);
    return a == null || b == null ? '' : `<i class="is-0"></i><b>${fmt(a)}</b> ${a === 1 ? `${one} holds` : `${many} hold`} ${low[0]}%: ${low[1]}<br><i class="is-1"></i><b class="is-${smRating(b, key === 'provider' ? 'asn' : key).cls}">${fmt(b)}</b> ${b === 1 ? 'holds' : 'hold'} ${high[0]}%: ${high[1]}`;
  };
  const cards = DIMS.filter(([key]) => Object.keys(by(key) || {}).length).map(([key, one, many]) => {
    const { count, items } = ringItems(by(key), key, { whole: 100, many: `more ${many}`, summary, cluster });
    const lines = levels.map(([level, what], i) => ({ ...reach(by(key), level), cls: `is-${i}`, level, what })).filter(l => l.n)
      .map(l => ({ part: l.pct / 100, cls: l.cls, tip: `${l.n === 1 ? `The largest ${one}` : `The ${fmt(l.n)} largest ${many}`}: ${share(l.pct)} of the stake\nWithout ${l.level}% ${l.what}` }));
    return ringCard({ title: many[0].toUpperCase() + many.slice(1), count, items, mid: middle(key), lines, says: says(key, one, many), rows: 3 });
  });
  const a = need('validator', low[0]), b = need('validator', high[0]);
  if (a != null && b != null && v.total) {
    const items = [{ key: 'a', label: a === 1 ? 'The largest validator' : `The ${fmt(a)} largest validators`, pct: low[0], color: PIE_PALETTE[0] }, ...(b > a ? [{ key: 'b', label: `${fmt(b - a)} more`, pct: high[0] - low[0], color: PIE_PALETTE[1] }] : [])];
    items.push({ key: 'others', label: `${fmt(v.total - b)} others`, pct: 100 - items.reduce((s, x) => s + x.pct, 0), color: OTHERS });
    cards.push(ringCard({ title: 'Validators', count: v.total, items: items.map(x => ({ ...x, value: x.pct })), mid: middle('validator'), says: says('validator', 'validator', 'validators') }));
  }
  // [name, value, position on the scale in per cent, where its zones end, rating, how it is written, what it is]
  const book = [
    ['HHI, hosts', dec.hhi_provider?.value, (x) => x / 100, [15, 25], hhiRating, (x) => fmt(Math.round(x)), 'Herfindahl-Hirschman index: every share squared and added up, from 0 to 10,000. Below 1,500 the stake is spread, above 2,500 it is concentrated'],
    ['HHI, countries', dec.hhi_country?.value, (x) => x / 100, [15, 25], hhiRating, (x) => fmt(Math.round(x)), 'The same for countries'],
    ['Gini, validators', dec.gini_validators?.value, (x) => 100 * x, [40, 80], giniRating, (x) => x.toFixed(2), 'How unequal the stakes of the validators are: 0 when all have the same, 1 when one has everything'],
    ['Shannon, hosts', dec.shannon_provider?.normalized, (x) => 100 * (1 - x), [20, 50], shannonRating, (x) => x.toFixed(2), 'How hard it is to guess where a staked SOL stands: 1 when all hosts have the same, 0 when one has everything'],
    ['Shannon, countries', dec.shannon_country?.normalized, (x) => 100 * (1 - x), [20, 50], shannonRating, (x) => x.toFixed(2), 'The same for countries'],
    ['Shannon, validators', dec.shannon_validator?.normalized, (x) => 100 * (1 - x), [20, 50], shannonRating, (x) => x.toFixed(2), 'The same for validators'],
  ].filter(([, x]) => x != null);
  const scale = ([name, x, pos, [g1, g2], rate, text, tip]) => { const r = rate(x); return `<li data-tip="${esc(`${tip}\nNow: ${r.label.toLowerCase()}`)}" tabindex="0"><span>${name}</span><b class="is-${r.cls}">${text(x)}</b><div class="sd-scale" style="--a:${g1}%;--b:${g2}%"><i style="left:${Math.min(100, Math.max(0, pos(x))).toFixed(1)}%"></i></div></li>`; };
  return `<div class="rc-row">${cards.join('')}</div><div class="sd-books"><p>The same in the indices of the textbooks, <span>from spread on the left to concentrated on the right</span></p><ul>${book.map(scale).join('')}</ul></div>`;
}
