/**
 * Common outages and steady places (backend automation/epochs.py, outages.json, mainnet):
 *   events  moments since May 2026 when several validators of one provider went dark within
 *           three minutes of each other. Where SONDA itself had no data, chain (1.3) has the
 *           size counted from the vote credits, and it may reach over several providers;
 *   places  every provider in a city: how long its median validator was offline in
 *           90 days, how many never were, how much stake shares the risk of a newcomer, and
 *           (1.3) how many validators came and left in 90 days.
 *   past_outages.json, a file of its own, has the same from December 2024 to that day, counted from
 *           the vote credits: an event is one epoch, about two days, in which the validators of a
 *           place lost votes together, and minutes_of_votes is how many the one in the middle lost.
 * announced = what the provider wrote about it itself. We see that they went dark together, not
 * why: the texts say that and nothing more.
 */
import { loadIfAny } from './load.js';
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { countryName, flagMark, providerMark } from './places.js';
import { dayText } from './history.js';
import { slugOf } from './validator-table.js';
import { lacks, onTaller } from './one-screen.js';

let file = null, old = null;
/** Only mainnet: on testnet it is mostly the operators themselves who restart their nodes. */
export function fetchOutages(cluster) {
  if (cluster !== 'mainnet-beta') return Promise.resolve(null);
  if (!file) {
    file = loadIfAny(`/epochs/${cluster}/outages.json`)
      .then(d => { if (!d?.places?.length) { file = null; return null; } return d; });
  }
  return file;
}
export const forgetOutages = () => { file = null; };
/** Common outages before we watched ourselves, mainnet; the file never changes. null when it cannot be read. */
export function fetchPastOutages(cluster) {
  if (cluster !== 'mainnet-beta') return Promise.resolve(null);
  return (old ??= loadIfAny(`/epochs/${cluster}/past_outages.json`).then(d => { if (!d?.events?.length) { old = null; return null; } return d; }).catch(() => { old = null; return null; }));
}
/** Our own events and those of the past, the newest first. */
export const withPast = (data, past) => ({ ...data, since: past?.meta?.from ? past.meta.from.slice(0, 10) : data.since, events: [...data.events, ...(past?.events || []).map(e => ({ ...e, start: Date.parse(e.from) / 1000 }))] });

const time = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
export const share = (v) => (v == null ? '\u2014' : v > 0 && v < 0.05 ? '<0.1%' : `${v.toFixed(1)}%`);
export function duration(min) {
  if (min == null) return '\u2014';
  if (min < 90) return `${fmt(min)} min`;
  return min < 2880 ? `${(min / 60).toFixed(1).replace(/\.0$/, '')} h` : `${(min / 1440).toFixed(1).replace(/\.0$/, '')} days`;
}

/** What others measured where SONDA had no data itself: a day and a provider, the words, the source. */
const ELSEWHERE = [{ day: '2026-08-12', provider: 'TeraSwitch', text: 'Marinade counted 28.8% of stake offline for 33 minutes', url: 'https://decrypt.co/375404' }];

/** Events of a provider: its own, and those of another one that took some of its validators too. */
export const eventsOf = (data, provider) => (data?.events || []).filter(e => e.provider === provider || e.chain?.networks?.some(n => n.provider === provider));

/** The size of an event, or only the part of one provider in it. least: more may have been offline. */
export function eventSize(e, provider = null) {
  if (e.minutes_of_votes != null) return { validators: e.validators, of: e.of, stake: e.stake_pct, minutes: Math.round(e.minutes_of_votes), least: false, about: true };
  const c = e.chain, own = provider && c?.networks?.find(n => n.provider === provider);
  if (own) return { validators: own.validators, of: own.of, stake: own.stake_pct, minutes: c.minutes, least: false, about: true };
  if (c) return { validators: c.validators, of: null, stake: c.stake_pct, minutes: c.minutes, least: false, about: true };
  return { validators: e.validators, of: e.of, stake: e.stake_pct, minutes: e.minutes, least: !!e.blind_before_min, about: false };
}

/** Who came to a place and who left it in 90 days: "+16 -10", with the words for the tooltip; null when nobody did or nobody knows. */
export function movedIn90(p) {
  if (p?.came_90d == null) return null;
  const out = p.left_90d + p.quit_90d;
  if (!p.came_90d && !out) return null;
  return {
    text: [p.came_90d ? `+${fmt(p.came_90d)}` : '', out ? `-${fmt(out)}` : ''].filter(Boolean).join(' '),
    tip: `${plural(p.validators_90d_ago, 'validator')} here 90 days ago\n${[p.came_90d ? `${fmt(p.came_90d)} came` : '', p.left_90d ? `${fmt(p.left_90d)} went to another place` : '', p.quit_90d ? `${fmt(p.quit_90d)} stopped validating` : ''].filter(Boolean).join(', ')}`,
  };
}

/** Two days of one epoch: "7-9 May", "30 Oct - 1 Nov 2025". */
function spanOf(a, b) {
  const p = dayText(a).split(' '), q = dayText(b).split(' ');
  return p[1] === q[1] && p[2] === q[2] ? `${p[0]}-${q.join(' ')}` : `${p.slice(0, 2).join(' ')} - ${q.join(' ')}`;
}
const KINDS = { maintenance: 'It had announced work', repair: 'It wrote about an urgent repair', incident: 'It reported an incident' };
/** What the provider wrote about it on its own status page. */
function said(e) {
  const a = e.announced;
  return a?.title && /^https:\/\//.test(a.url || '') ? `<span class="ot-said">${KINDS[a.kind] || 'On its status page'}: <a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></span>` : '';
}

/** Rows of events. On the page of a provider: its name, and people (vote account -> record) to name the validators. */
export function eventsHtml(events, { summary = null, cluster = '', provider = null, people = null, limit = 0 } = {}) {
  return (limit ? events.slice(0, limit) : events).map(e => {
    const t = e.start * 1000, many = e.cities.length > 3 ? e.cities.length - 3 : 0, x = eventSize(e, provider);
    // an event counted from the chain is told by providers, the others by cities
    const networks = (e.chain?.networks || []).filter(n => n.provider !== provider);
    const cities = e.chain ? networks.map(n => `<span class="ot-city" data-tip="${esc(`${n.provider}\n${fmt(n.validators)} of ${plural(n.of, 'validator')}, ${share(n.stake_pct)} of all stake`)}">${providerMark(n.provider, summary)}${esc(n.provider)} <b>${fmt(n.validators)}/${fmt(n.of)}</b></span>`).join('') : e.cities.slice(0, 3).map(c => `<span class="ot-city" data-tip="${esc(`${c.city}, ${countryName(c.country_code)}\n${fmt(c.validators)} of ${plural(c.of, 'validator')} here`)}">${flagMark(c.country_code)}${esc(c.city)} <b>${fmt(c.validators)}/${fmt(c.of)}</b></span>`).join('') + (many ? `<span class="ot-city" data-tip="${esc(e.cities.slice(3).map(c => `${c.city}: ${c.validators} of ${c.of}`).join('\n'))}">and ${many} more</span>` : '');
    const seen = e.blind_before_min ? ELSEWHERE.find(y => y.provider === e.provider && y.day === new Date(t).toISOString().slice(0, 10)) : null, source = seen ? ` ${esc(seen.text)} (<a href="${seen.url}" target="_blank" rel="noopener">Decrypt</a>).` : '';
    const mine = (v) => { const g = people.get(v)?.geolocation; return (g?.provider || g?.asn_name) === provider; };
    const who = people ? (e.provider === provider ? e.votes : (e.chain?.votes || []).filter(mine)).map(v => people.get(v)?.name || `${v.slice(0, 6)}...`) : [];
    const old_ = e.minutes_of_votes != null, end = old_ && Date.parse(e.to);
    return `<div class="ot-row${old_ ? ' is-old' : ''}">
      ${old_ ? `<span class="ot-when" data-tip="Epoch ${fmt(e.epoch)}: the vote credits do not tell the hour">${spanOf(t, end)}</span>` : `<span class="ot-when" data-tip="UTC">${dayText(t)}, ${time(t)}</span>`}
      ${people ? '' : `<a class="ot-prov" href="/datacenter/?provider=${slugOf(e.provider)}&cluster=${encodeURIComponent(cluster)}">${providerMark(e.provider, summary)}<span>${esc(e.provider)}</span></a>`}
      <span class="ot-what"><b>${fmt(x.validators)}</b> ${x.of ? `of ${fmt(x.of)} ` : ''}validators ${old_ ? `lost <b>about ${duration(x.minutes)}</b> of votes together` : `went offline together for <b>${x.least ? 'at least ' : x.about ? 'about ' : ''}${duration(x.minutes)}</b>`}${e.chain && provider ? `, ${plural(e.chain.validators, 'validator')} and ${share(e.chain.stake_pct)} of all stake with those of other providers` : ''}
        <span class="ot-cities">${cities}</span>
        ${said(e)}${who.length ? `<span class="ot-who" data-tip="${esc(who.slice(0, 30).join('\n'))}">${esc(who.slice(0, 4).join(', '))}${who.length > 4 ? ` and ${who.length - 4} more` : ''}</span>` : ''}
        ${e.chain ? `<span class="ot-blind">SONDA itself saw only the end of it, so the size is counted from the vote credits on the chain.${source}</span>` : e.blind_before_min ? `<span class="ot-blind">SONDA had no data for the ${plural(e.blind_before_min, 'minute')} before: more validators may have been offline, and for longer.${source}</span>` : ''}
      </span>
      <span class="ot-stake" data-tip="${x.least ? 'Stake that was still offline when SONDA had data again' : 'Stake of these validators at the time'}">${share(x.stake)}${x.least ? '+' : ''}</span>
    </div>`;
  }).join('');
}

/** The first sentence above the events. */
export function eventsLead(data) {
  const n = data.events.length, big = data.events.map(e => ({ start: e.start, ...eventSize(e) })).sort((a, b) => b.stake - a.stake)[0];
  if (!n) return `Since ${dayText(Date.parse(`${data.since}T00:00:00Z`))} no group of validators of one provider went offline together`;
  return `Since ${dayText(Date.parse(`${data.since}T00:00:00Z`))} several validators of one provider went offline at the same time on <b>${plural(n, 'occasion')}</b>${big.stake >= 1 ? `. The largest took <b>${big.least ? 'at least ' : ''}${share(big.stake)}</b> of stake offline on ${dayText(big.start * 1000)}` : ''}`;
}
export const PAST_NOTE = ' Before 25 May 2026 the vote credits on the chain tell who lost votes together, epoch by epoch, but not at what hour.';
export const EVENTS_NOTE = 'An outage is counted when at least three validators and a third of a provider in one city, or seven in all its cities, go offline within three minutes. The reason is not visible from outside: it can be the provider, a network in between, or one operator with several servers.';

const FEW = 3;   // validators watched for a month, fewer say little about a place

/** Provider page: how steady its places are and when its validators went dark together. */
export async function renderProviderOutages(el, { provider, cluster, summary, people, records = null }) {
  const [own, past] = await Promise.all([fetchOutages(cluster), fetchPastOutages(cluster)]), data = own && withPast(own, past), today = records && new Set(records.map(r => `${r.geolocation?.city}|${r.geolocation?.country_code}`));
  // the file is made at the start of an epoch: a city that everybody has left since then is not shown
  const places = (own?.places || []).filter(p => p.provider === provider && (!today || today.has(`${p.city}|${p.country_code}`))), events = eventsOf(data, provider);
  if (!places.length && !events.length) return false;
  const known = places.filter(p => p.watched >= FEW), since = dayText(Date.parse(`${data?.since}T00:00:00Z`)), card = el.closest('.v-card') || el;
  let few = 4;
  const moves = (p) => { const m = movedIn90(p); return m ? `<small class="wh-moved" data-tip="${esc(m.tip)}">${m.text}</small>` : ''; };
  const row = (p) => `<div class="ot-place"><span>${flagMark(p.country_code)}<span>${esc(p.city)}${moves(p)}</span></span><span><b>${duration(p.offline_90d_min)}</b> offline</span><span><b>${p.never_offline_90d}</b> of ${p.watched} never down</span></div>`, PLACES = known.length > 7 ? 6 : 7, rows = known.length;
  const lead = events.length ? `Since ${since} several validators here went offline at the same time on <b>${plural(events.length, 'occasion')}</b>` : `Since ${since} its validators never went offline together`;
  const draw = (all) => {
    el.innerHTML = `<p class="h-lead">${lead}</p>
      <div class="ot-cols${events.length && rows ? '' : ' is-one'}">${events.length ? `<div><div class="ot-list is-one">${eventsHtml(events, { summary, cluster, provider, people, limit: all ? 0 : few })}</div>
      ${events.length > few ? `<button type="button" class="h-more">${all ? 'Show the latest' : `Show all ${events.length}`}</button>` : ''}</div>` : ''}
      ${rows ? `<div class="ot-places"><div class="ot-places-h" data-tip="Time offline of the median validator in the last 90 days\nCounted over all that were here for a month or longer in that time, also those that have left since">Median time offline, last 90 days</div>${known.slice(0, all ? undefined : PLACES).map(row).join('')}${known.length > PLACES ? `<button type="button" class="h-more">${all ? 'Show fewer cities' : `Show all ${known.length} cities`}</button>` : ''}</div>` : ''}</div>
      <div class="ot-foot"><a href="/where/">Compare places for a node</a><details class="in-how"><summary>How it is counted</summary><p class="h-note in-note">${EVENTS_NOTE}${past ? PAST_NOTE : ''}</p></details></div>`;
    el.querySelectorAll('.h-more').forEach(b => b.addEventListener('click', () => { if (all) fit(); else draw(true); }));
  };
  // on a screen the latest ones, as many as it has room for with the rest of the card
  const fit = () => { few = 4; draw(false); while (few > 2 && events.length > few - 1 && innerWidth >= 900 && lacks(card) > 0) { few--; draw(false); } };
  fit();
  requestAnimationFrame(fit);   // the card is shown only now and has its height
  onTaller(fit);
  return true;
}
