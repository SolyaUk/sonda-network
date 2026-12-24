/**
 * Common outages and steady places (backend automation/epochs.py 1.2, outages.json, mainnet):
 *   events  moments since May 2026 when several validators of one provider went dark within
 *           three minutes of each other;
 *   places  every provider in a city: how long its validator in the middle was offline in
 *           90 days, how many never were, and how much stake shares the risk of a newcomer.
 * We see that they went dark together, not why: the texts say that and nothing more.
 */
import { R2_BASE } from './data.js';
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { countryName, flagMark, providerMark } from './places.js';
import { dayText } from './history.js';
import { slugOf } from './validator-table.js';

let file = null;
/** Only mainnet: on testnet it is mostly the operators themselves who restart their nodes. */
export function fetchOutages(cluster) {
  if (cluster !== 'mainnet-beta') return Promise.resolve(null);
  if (!file) {
    file = fetch(`${R2_BASE}/epochs/${cluster}/outages.json`, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { if (!d?.places?.length) { file = null; return null; } return d; });
  }
  return file;
}
export const forgetOutages = () => { file = null; };

const time = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
export const share = (v) => (v == null ? '\u2014' : v > 0 && v < 0.05 ? '<0.1%' : `${v.toFixed(1)}%`);
export function duration(min) {
  if (min == null) return '\u2014';
  if (min < 90) return `${fmt(min)} min`;
  return min < 2880 ? `${(min / 60).toFixed(1).replace(/\.0$/, '')} h` : `${(min / 1440).toFixed(1).replace(/\.0$/, '')} days`;
}

/** What others measured where SONDA had no data itself: a day and a provider, the words, the source. */
const ELSEWHERE = [{ day: '2026-08-12', provider: 'TeraSwitch', text: 'Marinade counted 28.8% of stake offline for 33 minutes', url: 'https://decrypt.co/375404' }];

/** Rows of events. people: Map vote account -> record, to name the validators on the provider page. */
export function eventsHtml(events, { summary = null, cluster = '', people = null, limit = 0 } = {}) {
  return (limit ? events.slice(0, limit) : events).map(e => {
    const t = e.start * 1000, many = e.cities.length > 3 ? e.cities.length - 3 : 0;
    const cities = e.cities.slice(0, 3).map(c => `<span class="ot-city" data-tip="${esc(`${c.city}, ${countryName(c.country_code)}\n${fmt(c.validators)} of ${plural(c.of, 'validator')} here`)}">${flagMark(c.country_code)}${esc(c.city)} <b>${fmt(c.validators)}/${fmt(c.of)}</b></span>`).join('') + (many ? `<span class="ot-city" data-tip="${esc(e.cities.slice(3).map(c => `${c.city}: ${c.validators} of ${c.of}`).join('\n'))}">and ${many} more</span>` : '');
    const seen = e.blind_before_min ? ELSEWHERE.find(x => x.provider === e.provider && x.day === new Date(t).toISOString().slice(0, 10)) : null;
    const who = people ? e.votes.map(v => people.get(v)?.name || `${v.slice(0, 6)}...`) : [];
    return `<div class="ot-row">
      <span class="ot-when" data-tip="UTC">${dayText(t)}, ${time(t)}</span>
      ${people ? '' : `<a class="ot-prov" href="/datacenter?provider=${slugOf(e.provider)}&cluster=${encodeURIComponent(cluster)}">${providerMark(e.provider, summary)}<span>${esc(e.provider)}</span></a>`}
      <span class="ot-what"><b>${fmt(e.validators)}</b> of ${fmt(e.of)} validators went dark together for <b>${e.blind_before_min ? 'at least ' : ''}${duration(e.minutes)}</b>
        <span class="ot-cities">${cities}</span>
        ${who.length ? `<span class="ot-who" data-tip="${esc(who.slice(0, 30).join('\n'))}">${esc(who.slice(0, 4).join(', '))}${who.length > 4 ? ` and ${who.length - 4} more` : ''}</span>` : ''}
        ${e.blind_before_min ? `<span class="ot-blind">SONDA had no data for the ${plural(e.blind_before_min, 'minute')} before: more validators may have been offline, and for longer.${seen ? ` ${esc(seen.text)} (<a href="${seen.url}" target="_blank" rel="noopener">Decrypt</a>).` : ''}</span>` : ''}
      </span>
      <span class="ot-stake" data-tip="${e.blind_before_min ? 'Stake that was still offline when SONDA had data again' : 'Stake of these validators at the time'}">${share(e.stake_pct)}${e.blind_before_min ? '+' : ''}</span>
    </div>`;
  }).join('');
}

/** The first sentence above the events. */
export function eventsLead(data) {
  const n = data.events.length, big = [...data.events].sort((a, b) => b.stake_pct - a.stake_pct)[0];
  if (!n) return `Since ${dayText(Date.parse(`${data.since}T00:00:00Z`))} no group of validators of one provider went dark together`;
  return `Since ${dayText(Date.parse(`${data.since}T00:00:00Z`))} it happened <b>${plural(n, 'time')}</b> that several validators of one provider went dark in the same minutes${big.stake_pct >= 1 ? `. The largest took <b>${big.blind_before_min ? 'at least ' : ''}${share(big.stake_pct)}</b> of stake offline on ${dayText(big.start * 1000)}` : ''}`;
}
export const EVENTS_NOTE = 'Counted when at least three validators and a third of a provider in one city, or seven in all its cities, went dark within three minutes. We see that they went dark together, not why: it can be the provider, a network in between, or one operator with several servers.';

const FEW = 3;   // validators watched for a month, fewer say little about a place

/** Provider page: how steady its places are and when its validators went dark together. */
export async function renderProviderOutages(el, { provider, cluster, summary, people, records = null }) {
  const data = await fetchOutages(cluster), today = records && new Set(records.map(r => `${r.geolocation?.city}|${r.geolocation?.country_code}`));
  // the file is made at the start of an epoch: a city that everybody has left since then is not shown
  const places = (data?.places || []).filter(p => p.provider === provider && (!today || today.has(`${p.city}|${p.country_code}`))), events = (data?.events || []).filter(e => e.provider === provider);
  if (!places.length && !events.length) return false;
  const known = places.filter(p => p.watched >= FEW), since = dayText(Date.parse(`${data.since}T00:00:00Z`)), SHOWN = 4;
  const rows = known.map(p => `<div class="ot-place"><span>${flagMark(p.country_code)}${esc(p.city)}</span><span><b>${duration(p.offline_90d_min)}</b> offline</span><span><b>${p.never_offline_90d}</b> of ${p.watched} never down</span></div>`).join('');
  const lead = events.length ? `Since ${since} several validators here went dark in the same minutes <b>${plural(events.length, 'time')}</b>` : `Since ${since} its validators never went dark together`;
  const draw = (all) => {
    el.innerHTML = `<p class="h-lead">${lead}</p>
      <div class="ot-cols${events.length && rows ? '' : ' is-one'}">${events.length ? `<div><div class="ot-list is-one">${eventsHtml(events, { summary, cluster, people, limit: all ? 0 : SHOWN })}</div>
      ${events.length > SHOWN ? `<button type="button" class="h-more">${all ? 'Show the latest' : `Show all ${events.length}`}</button>` : ''}</div>` : ''}
      ${rows ? `<div class="ot-places"><div class="ot-places-h" data-tip="Offline time of the validator in the middle, over the last 90 days\nOnly validators that have been here for a month are asked">The validator in the middle, last 90 days</div>${rows}</div>` : ''}</div>
      <p class="h-note">${EVENTS_NOTE} <a href="/where">Compare places for a node</a></p>`;
    el.querySelector('.h-more')?.addEventListener('click', () => draw(!all));
  };
  draw(false);
  return true;
}
