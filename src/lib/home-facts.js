/**
 * The first thing on the homepage under the vitals: a few sentences about the network, each
 * counted from the data of this minute and leading to what shows it. A sentence that the
 * cluster has no data for is left out, and the four that come first are shown.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { citiesOf, continentsOf, halfAround, kmText } from './world-map.js';
import { neverDown, neverRaised, takesNothing } from './network-value.js';
import { riskTrend } from './shared-risk.js';
import { dayText } from './history.js';

const SHOWN = 4;
const pct = (v) => `${v >= 99.95 ? '100' : v < 0.05 ? '<0.1' : v.toFixed(1)}%`;

/** [{ key, tag, html, href }], the most telling first. records are validators of the cluster. */
export function factsOf(summary, records, trends, cluster) {
  const out = [], c = encodeURIComponent(cluster), m = summary?.metrics || {};
  const add = (key, tag, html, href) => out.push({ key, tag, html, href });

  if (m.post_quantum?.pq_share_pct != null && m.post_quantum.txs) add('quantum', 'Post-quantum', `<b>${pct(m.post_quantum.pq_share_pct)}</b> of transactions carry post-quantum signatures, ready for the day a quantum computer breaks the old ones`, '#insights');

  const cities = citiesOf(records), half = halfAround(cities), first = continentsOf(cities)[0];
  if (half) add('map', 'Map', `Half of all stake sits within <b>${kmText(half.km)}</b> of ${esc(half.city.city)}`, '#geography');
  else if (first) add('map', 'Map', `<b>${pct(first.pct)}</b> of stake is in ${first.name}`, '#geography');

  const risk = m.validators?.decentralization?.shared_fate?.pct;
  if (risk != null) {
    const t = riskTrend(trends), known = t ? t.values.filter(v => v != null) : [], turn = t && risk - Math.min(...known) >= 2 ? Math.min(...known) : t && Math.max(...known) - risk >= 2 ? Math.max(...known) : null;
    add('risk', 'Shared risk', `On average a staked SOL shares its provider or country with <b>${pct(risk)}</b> of all stake${turn == null ? '' : `, ${turn < risk ? 'up' : 'down'} from ${pct(turn)} on ${dayText(t.times[t.values.indexOf(turn)])}`}`, '#sr-card');
  }

  const f = m.votes?.now?.finality || m.votes?.previous?.finality, top = f?.by_continent && Object.entries(f.by_continent).sort((a, b) => b[1].signed_pct - a[1].signed_pct)[0];
  if (top) add('finality', 'Finality', `${esc(top[0])} holds ${pct(top[1].stake_pct)} of stake and makes <b>${pct(top[1].signed_pct)}</b> of the signatures`, '#votes-section');

  const watched = records.filter(r => r.uptime), quiet = watched.filter(neverDown);
  if (records.some(r => r.commission_record)) {
    const n = quiet.filter(r => takesNothing(r) && neverRaised(r)).length;
    if (n) add('pick', 'For delegators', `<b>${plural(n, 'validator')}</b> of ${fmt(records.length)} take no fees, were never down and never raised their fees`, `/validators?cluster=${c}&fees=none&outages=none&raised=never`);
  } else if (watched.length && quiet.length) add('pick', 'Online', `<b>${plural(quiet.length, 'validator')}</b> of ${fmt(watched.length)} had not one outage since we began to watch in May`, `/validators?cluster=${c}&outages=none`);
  return out.slice(0, SHOWN);
}

/** Draws them into el; the same facts are not drawn twice, so the page does not flicker. */
export function drawFacts(el, facts) {
  const html = facts.map(x => `<a class="fact" href="${esc(x.href)}"><span class="fact-tag">${x.tag}</span><span class="fact-text">${x.html}</span></a>`).join('');
  el.hidden = !facts.length;
  el.dataset.n = String(facts.length);
  if (el.lastHtml !== html) { el.innerHTML = html; el.lastHtml = html; }
}

/** A link to a section that was folded away opens it first. */
export function initFacts(el) {
  el.addEventListener('click', (e) => {
    const href = e.target.closest('.fact')?.getAttribute('href');
    if (!href?.startsWith('#')) return;
    const folded = document.getElementById(href.slice(1))?.closest('.is-collapsed');
    folded?.querySelector('.section-title')?.click();
  });
}
