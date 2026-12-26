/**
 * The first thing on the homepage under the vitals: a few sentences about the network, each
 * counted from the data of this minute and leading to what shows it. A sentence that the
 * cluster has no data for is left out, and the four that come first are shown. Under every
 * sentence is a small drawing of what it says, made of the same numbers.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { citiesOf, continentsOf, halfAround, kmText, mapStrip } from './world-map.js';
import { compareForNetwork, neverRaised, noOutage, takesNothing } from './network-value.js';
import { linePath } from './line-chart.js';
import { logoHtml } from './validator-table.js';
import { riskTrend } from './shared-risk.js';
import { dayText } from './history.js';
import { findFeature, INFLATION, plainOf, USUAL } from './upgrades.js';
import { aheadOf } from './commission-ahead.js';

const SHOWN = 4;
const WORTH = 10000;   // SOL: raises by validators that nobody stakes with are no news
const pct = (v) => `${v >= 99.95 ? '100' : v < 0.05 ? '<0.1' : v.toFixed(1)}%`;

// ---- drawings ----
/** A line of the past; dots mark where it is now and the day that the sentence names. */
function linePic(values, marked) {
  const known = values.filter(v => v != null), lo = Math.min(...known), span = Math.max(...known) - lo || 1, last = values.length - 1;
  if (known.length < 5) return '';
  const x = values.map((_, i) => (100 * i) / last), y = (v) => 6 + 46 * (1 - (v - lo) / span), d = linePath(x, values, y);
  const dot = (i, cls) => (values[i] == null ? '' : `<i class="${cls}" style="left:${x[i].toFixed(1)}%;top:${y(values[i]).toFixed(1)}px"></i>`);
  return `<svg viewBox="0 0 100 58" preserveAspectRatio="none"><path class="fp-area" d="${d}L100 58L0 58Z"/><path class="fp-line" d="${d}" vector-effect="non-scaling-stroke"/></svg>${dot(marked, 'fp-then')}${dot(last, 'fp-now')}`;
}
/** Two shares under each other. */
const barsPic = (rows) => rows.map(([name, value, cls]) => `<span class="fp-bar"><small>${name}</small><span><i class="${cls}" style="width:${value.toFixed(1)}%"></i></span></span>`).join('');
/** Faces of validators, the best for the network first. */
function facesPic(list) {
  const shown = [...list].sort(compareForNetwork).slice(0, list.length > 8 ? 7 : 8);
  return `${shown.map(r => logoHtml(r, 32)).join('')}${list.length > shown.length ? `<b>+${fmt(list.length - shown.length)}</b>` : ''}`;
}
/** How much of the stake is ready for an upgrade, with a mark where the network usually is on its day. */
const readyPic = (pct) => `<span class="fp-ready"><i style="width:${pct.toFixed(1)}%"${pct >= USUAL ? ' class="is-good"' : ''}></i><u style="left:${USUAL}%"></u></span><span class="fp-ends"><small>0</small><small style="left:${USUAL}%">${USUAL}%</small></span>`;
/** A share as squares, fifty of them. */
const squaresPic = (share) => Array.from({ length: 50 }, (_, i) => `<i${i < Math.round(share / 2) ? ' class="is-on"' : ''}></i>`).join('');

/** [{ key, tag, html, href, pic }], the most telling first. records are validators of the cluster. */
export function factsOf(summary, records, trends, cluster) {
  const out = [], c = encodeURIComponent(cluster), m = summary?.metrics || {};
  const add = (key, tag, html, href, pic = '') => out.push({ key, tag, html, href, pic });

  if (m.post_quantum?.pq_share_pct != null && m.post_quantum.txs) add('quantum', 'Post-quantum', `<b>${pct(m.post_quantum.pq_share_pct)}</b> of transactions carry post-quantum signatures, which a quantum computer cannot forge`, '#insights', squaresPic(m.post_quantum.pq_share_pct));

  const cities = citiesOf(records), half = halfAround(cities), first = continentsOf(cities)[0];
  if (half) add('map', 'Map', `Half of all stake sits within <b>${kmText(half.km)}</b> of ${esc(half.city.city)}`, '#geography', mapStrip(cities, { ...half.city, km: half.km }));
  else if (first) add('map', 'Map', `<b>${pct(first.pct)}</b> of stake is in ${first.name}`, '#geography', mapStrip(cities));

  // what comes next: a feature that goes live with the next epoch, or the one that people ask about most
  const u = cluster === 'mainnet-beta' ? m.upgrades : null, soon = u?.queue?.find(f => f.waits), cut = findFeature(u, INFLATION.simd);
  if (soon) add('upgrades', 'Upgrades', `Goes live with the next epoch: <b>${esc(plainOf(soon, u)[0].replace(/^./, x => x.toLowerCase()))}</b>`, soon.simds?.[0] === INFLATION.simd ? '/inflation-cut/' : '/upgrades/', readyPic(soon.ready_stake_pct));
  else if (cut?.state === 'queue') add('upgrades', 'Upgrades', `<b>${pct(cut.feature.ready_stake_pct)}</b> of stake is ready for the faster inflation cut, which has no date yet`, '/inflation-cut/', readyPic(cut.feature.ready_stake_pct));
  else if (u?.queue?.length) add('upgrades', 'Upgrades', `<b>${plural(u.queue.length, 'upgrade')}</b> next in line for mainnet, and the stake that is ready for each`, '/upgrades/', readyPic(Math.min(...u.queue.map(f => f.ready_stake_pct))));

  // somebody has raised the commission a lot, and there is still time to leave
  const raises = records.map(r => ({ ...aheadOf(r, summary), sol: (r.activated_stake_lamports || 0) / 1e9 })).filter(a => a.up && parseFloat(a.to) > 10).sort((a, b) => parseFloat(a.to) - parseFloat(b.to));
  if (raises.reduce((a, r) => a + r.sol, 0) >= WORTH) {
    const low = raises[0], high = raises[raises.length - 1], first = Math.min(...raises.map(a => a.epoch));
    add('ahead', 'Commission', `<b>${plural(raises.length, 'validator')}</b> raised the commission to ${low.to === high.to ? low.to : `${low.to} or more`}. Stakers pay it from epoch ${first} on`, `/validators/?cluster=${c}&ahead=up`, barsPic([['before', parseFloat(high.from), 'is-stake'], ['after', parseFloat(high.to), 'is-raise']]));
  }

  const risk = m.validators?.decentralization?.shared_fate?.pct;
  if (risk != null) {
    const t = riskTrend(trends), known = t ? t.values.filter(v => v != null) : [], turn = t && risk - Math.min(...known) >= 2 ? Math.min(...known) : t && Math.max(...known) - risk >= 2 ? Math.max(...known) : null;
    add('risk', 'Shared risk', `On average a staked SOL shares its provider or country with <b>${pct(risk)}</b> of all stake${turn == null ? '' : `, ${turn < risk ? 'up' : 'down'} from ${pct(turn)} on ${dayText(t.times[t.values.indexOf(turn)])}`}`, '#sr-card', t ? linePic([...t.values, risk], turn == null ? -1 : t.values.indexOf(turn)) : '');
  }

  const f = m.votes?.now?.finality || m.votes?.previous?.finality, top = f?.by_continent && Object.entries(f.by_continent).sort((a, b) => b[1].signed_pct - a[1].signed_pct)[0];
  if (top) add('finality', 'Finality', `${esc(top[0])} holds ${pct(top[1].stake_pct)} of stake and makes <b>${pct(top[1].signed_pct)}</b> of the signatures`, '#votes-section', barsPic([['stake', top[1].stake_pct, 'is-stake'], ['signatures', top[1].signed_pct, 'is-signed']]));

  const watched = records.filter(r => r.uptime), quiet = watched.filter(noOutage);
  if (records.some(r => r.commission_record)) {
    const best = quiet.filter(r => takesNothing(r) && neverRaised(r));
    if (best.length) add('pick', 'For delegators', `<b>${plural(best.length, 'validator')}</b> of ${fmt(records.length)} take no fees, never raised them and had no outage in 90 days`, `/validators/?cluster=${c}&fees=none&outages=none&raised=never`, facesPic(best));
  } else if (watched.length && quiet.length) add('pick', 'Online', `<b>${plural(quiet.length, 'validator')}</b> of ${fmt(watched.length)} had not one outage in 90 days`, `/validators/?cluster=${c}&outages=none`, facesPic(quiet));
  // the shared risk and the votes have cards of their own further down: when there are more facts than places they give way
  for (const key of ['risk', 'finality']) { const k = out.findIndex(x => x.key === key); if (out.length > SHOWN && k >= 0) out.splice(k, 1); }
  return out.slice(0, SHOWN);
}

/** Draws them into el; the same facts are not drawn twice, so the page does not flicker. */
export function drawFacts(el, facts) {
  const html = facts.map(x => `<a class="fact" href="${esc(x.href)}"><span class="fact-tag">${x.tag}</span><span class="fact-text">${x.html}</span>${x.pic ? `<span class="fact-pic is-${x.key}" aria-hidden="true">${x.pic}</span>` : ''}</a>`).join('');
  el.hidden = !facts.length;
  el.dataset.n = String(facts.length);
  if (el.lastHtml !== html) { el.innerHTML = html; el.lastHtml = html; }
}
