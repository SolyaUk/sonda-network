/**
 * What the performance pools make of a place. Two of their figures depend on nothing but
 * where a node stands, so its neighbours tell a newcomer what to expect:
 *   xSHIN           ranks by the distance from the rest of the stake (score of shinobi, 0..1)
 *   SOL Strategies  delegates by the StakeWiz score, which takes points off for a crowded
 *                   network, a crowded city and the two together (location_penalty)
 * A place gets the median of its validators, so one wrong location does not speak for all.
 * Used by the provider page and by "Where to run a node"; mainnet only, from pool_ranks.
 */
import { fmt, fmtCompact, plural } from './formatters.js';
import { esc, EXT_ICON } from './ui.js';
import { flagMark, countryName } from './places.js';
import { POOLS, POOLS_ENABLED, fmtPenalty, inPool, medianPenalty as median, poolEntry, poolLogoHtml, poolMeta, poolStaleReason, PENALTY_TIP } from './pools.js';
import { jitoVerdict, scoringText } from './jito-outlook.js';

const SHOWN = 8;
const PARTS = [['asn_concentration_score', 'Network'], ['city_concentration_score', 'City'], ['asncity_concentration_score', 'Both']];
const percent = (v) => `${(100 * v).toFixed(100 * v < 10 ? 1 : 0)}%`;

/** { xshin, cutoff, penalty, parts: [network, city, both] }, null where no validator has the figure. */
export function placeInPools(records, summary) {
  const of = (key, get) => median(records.map(r => poolEntry(r, key)).filter(Boolean).map(get).filter(v => v != null));
  return {
    xshin: of('shinobi', e => e.score), cutoff: poolMeta(summary, 'shinobi')?.cutoff_score ?? null,
    penalty: of('solstrategies', e => e.location_penalty),
    parts: PARTS.map(([k]) => of('solstrategies', e => (e.location_penalty == null ? null : e.components?.[k]))),
  };
}
/** The location score of xSHIN: green at the cutoff of the pool or above it. */
export function xshinScoreHtml(p) {
  if (p.xshin == null) return '<span class="pp-dim">\u2014</span>';
  const good = p.cutoff != null && p.xshin >= p.cutoff;
  return `<b class="${good ? 'is-good' : ''}" data-tip="${esc(`{head}xSHIN location score\nMedian of the validators here: ${percent(p.xshin)}${p.cutoff != null ? `\n${good ? '{good}Above' : '{dim}Below'} the lowest score in the pool now, ${percent(p.cutoff)}` : ''}\n{dim}The pool ranks only by distance from the rest of the stake, with limits per provider and per location`)}" data-tip-rich>${percent(p.xshin)}</b>`;
}
export function penaltyHtml(p) {
  if (p.penalty == null) return '<span class="pp-dim">\u2014</span>';
  const parts = PARTS.map(([, name], i) => (p.parts[i] ? `\n{sub}${name.toLowerCase()} ${fmtPenalty(p.parts[i])}` : '')).join('');
  return `<b class="${p.penalty > -1 ? 'is-good' : p.penalty <= -10 ? 'is-bad' : ''}" data-tip="${esc(`{head}SOL Strategies location penalty\nMedian of the validators here: ${fmtPenalty(p.penalty)}${parts}\n{dim}${PENALTY_TIP}`)}" data-tip-rich>${fmtPenalty(p.penalty)}</b>`;
}

function tile(pool, records, summary) {
  const own = records.filter(r => poolEntry(r, pool.key)), n = own.filter(r => inPool(r, pool.key)).length;
  const sol = own.reduce((x, r) => { const v = poolEntry(r, pool.key).stake_sol || 0; return x + (v > 1.5 ? v : 0); }, 0);
  const lose = pool.id === 'jito' ? own.filter(r => jitoVerdict(r) === 'loses').length : 0, gets = pool.id === 'jito' ? own.filter(r => jitoVerdict(r) === 'gets').length : 0;
  const stale = poolStaleReason(pool.key, summary);
  const notes = [
    lose ? `<div class="pp-note is-warn">${fmt(lose)} would lose it at the next scoring, ${esc(scoringText(summary))}</div>` : '',
    gets ? `<div class="pp-note is-good">${fmt(gets)} would get one at the next scoring</div>` : '',
    stale ? `<div class="pp-note is-warn">${esc(stale)}</div>` : '',
  ].join('');
  return `<div class="pp-tile${n ? '' : ' is-out'}">
    <a class="v-pool-name" href="${pool.url}" target="_blank" rel="noopener" data-tip="Pool website, opens in a new tab">${poolLogoHtml(pool, '', true)}${pool.wide ? '' : esc(pool.name)}${EXT_ICON}</a>
    <div class="pp-n"><b>${fmt(n)}</b> of ${fmt(records.length)} ${esc(pool.many)}</div>
    <div class="pp-sol">${sol >= 1 ? `<b>${fmtCompact(sol)}</b> SOL of pool stake here` : 'no pool stake here'}</div>${notes}
  </div>`;
}

/** Draws the card; false when the pools know nobody here. records: validators of the provider. */
export function renderProviderPools(el, { records, summary, provider }) {
  if (!POOLS_ENABLED || !records.some(r => r.pool_ranks && Object.keys(r.pool_ranks).length)) return false;
  // JagPool ranks two groups of validators: about a place without any of them it has nothing to say
  const pools = POOLS.filter(p => (p.key !== 'jagpool' && poolMeta(summary, p.key)) || records.some(r => poolEntry(r, p.key)));
  const byCity = new Map();
  for (const r of records) {
    const g = r.geolocation; if (!g) continue;
    const k = `${g.city}|${g.country_code}`;
    if (!byCity.has(k)) byCity.set(k, { city: g.city, cc: g.country_code, records: [] });
    byCity.get(k).records.push(r);
  }
  const cities = [...byCity.values()].sort((a, b) => b.records.length - a.records.length || a.city.localeCompare(b.city)).map(c => ({ ...c, p: placeInPools(c.records, summary) }));
  const all = placeInPools(records, summary), good = cities.filter(c => c.p.cutoff != null && c.p.xshin >= c.p.cutoff);
  const names = (list) => (list.length > 3 ? `${list.slice(0, 3).join(', ')} and ${list.length - 3} more` : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]);
  const lead = [
    all.cutoff == null || all.xshin == null ? '' : good.length ? `By location alone, validators in <b>${esc(names(good.map(c => c.city)))}</b> score enough for the xSHIN pool` : `No city of ${esc(provider)} is far enough from the rest of the stake for the xSHIN pool`,
    all.penalty == null ? '' : `StakeWiz takes <b>${fmtPenalty(Math.abs(all.penalty)).replace(/^-/, '')}</b> points off the score of a typical validator here`,
  ].filter(Boolean).join('. ');
  const draw = (full) => {
    const rows = (full ? cities : cities.slice(0, SHOWN)).map(c => `<tr><td><span class="pp-city">${flagMark(c.cc)}<span data-tip="${esc(countryName(c.cc))}">${esc(c.city)}</span></span></td><td>${fmt(c.records.length)}</td><td>${xshinScoreHtml(c.p)}</td><td>${penaltyHtml(c.p)}</td>${c.p.parts.map(v => `<td class="pp-part">${v == null ? '<span class="pp-dim">\u2014</span>' : fmtPenalty(v)}</td>`).join('')}</tr>`).join('');
    el.innerHTML = `${lead ? `<p class="h-lead">${lead}</p>` : ''}
      <div class="pp-grid"><div class="pp-tiles">${pools.map(p => tile(p, records, summary)).join('')}</div>
      <div class="pp-places"><table class="pp-table"><thead><tr><th rowspan="2">City</th><th rowspan="2" data-tip="Validators of the provider in this city">Nodes</th><th rowspan="2" data-tip="How far the place is from the rest of the stake, by the count of xSHIN${all.cutoff != null ? `\nThe lowest score in the pool now is ${percent(all.cutoff)}` : ''}">xSHIN score</th><th rowspan="2" data-tip="${esc(PENALTY_TIP)}">Penalty</th><th colspan="3" class="pp-of">of it for a crowded</th></tr><tr>${PARTS.map(([, name]) => `<th class="pp-part pp-r">${name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      ${cities.length > SHOWN ? `<button type="button" class="h-more">${full ? 'Show the largest' : `Show all ${plural(cities.length, 'city', 'cities')}`}</button>` : ''}</div></div>
      <p class="h-note">xSHIN ranks validators only by distance from the rest of the stake and limits places per provider and per location. SOL Strategies delegates by the StakeWiz score, and a crowded network or city costs points there. Jito does not look at the location. <a href="/methodology/#pools">How the pools work</a></p>`;
    el.querySelector('.h-more')?.addEventListener('click', () => draw(!full));
  };
  draw(false);
  return true;
}
