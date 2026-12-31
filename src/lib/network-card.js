/**
 * Validator page, card "What it does for the network": how much stake shares its provider and
 * its country, how long it was offline in the last 90 days, whether it ever raised its
 * commission, and the five checks. The figures are in the record (src/lib/network-value.js),
 * the days of the outages in epochs/<cluster>/record.json, read only when there were any.
 */
import { providerOf } from './data.js';
import { loadIfAny } from './load.js';
import { plural } from './formatters.js';
import { esc } from './ui.js';
import { countryName, inSentence } from './places.js';
import { dayText, fetchMoves } from './history.js';
import { oldEpochTime } from './validator-history.js';
import { saidName } from './share.js';
import { CLUSTER_SHORT } from './clusters.js';
import { checkLimits, checksOf, minutesText, onlineOf, onlineText, riskAverage, riskText } from './network-value.js';

const DAY = 86400000, DAYS = 90, LONG = 60;   // minutes offline in a day from which the day is marked as a long outage
const files = new Map();
function fetchRecord(cluster) {
  if (!files.has(cluster)) {
    files.set(cluster, loadIfAny(`/epochs/${cluster}/record.json`)
      .then(d => { if (!d?.validators) { files.delete(cluster); return null; } return d; }));
  }
  return files.get(cluster);
}

/** Minutes offline on each of the last 90 days, oldest first; null = not watched yet. */
export function offlineByDay(uptime, outages) {
  const last = Math.floor(Date.parse(uptime.as_of) / DAY), first = last - DAYS + 1, since = Math.floor(Date.parse(`${uptime.since}T00:00:00Z`) / DAY);
  const days = Array.from({ length: DAYS }, (_, i) => (first + i < since ? null : 0));
  for (const [start, min] of outages || []) {
    for (let t = start * 1000, end = t + min * 60000; t < end;) {
      const d = Math.floor(t / DAY), stop = Math.min(end, (d + 1) * DAY);
      if (d >= first && d <= last) days[d - first] = (days[d - first] || 0) + (stop - t) / 60000;
      t = stop;
    }
  }
  return { first, days };
}

function daysHtml(uptime, outages) {
  const { first, days } = offlineByDay(uptime, outages);
  const cell = (min, i) => {
    const day = dayText((first + i) * DAY);
    if (min == null) return `<i class="is-none" data-tip="${day}: not watched yet"></i>`;
    if (!min) return `<i data-tip="${day}: no outage"></i>`;
    return `<i class="${min >= LONG ? 'is-long' : 'is-bit'}" data-tip="${day}: ${minutesText(Math.max(1, Math.round(min)))} offline"></i>`;
  };
  return `<div class="nv-days" role="img" aria-label="${plural(days.filter(Boolean).length, 'day')} with an outage out of ${DAYS}">${days.map(cell).join('')}</div>
    <div class="nv-ends"><span>${dayText(first * DAY)}</span><span>${dayText((first + DAYS - 1) * DAY)}</span></div>`;
}

/** "October 2024" of an epoch: our own dates since April 2026, the calendar of mainnet before. */
function monthOf(cluster, epoch, moves) {
  const i = moves?.epochs?.indexOf(epoch) ?? -1;
  const t = i >= 0 ? Date.parse(`${moves.dates[i]}T00:00:00Z`) : moves?.epochs?.length && epoch < moves.epochs[0] ? oldEpochTime(cluster, epoch) : null;
  return t ? new Date(t).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
}

/** What the record of commission says: { raise, main, sub, mev, good }; null without a record. */
function commissionFacts(r, cluster, moves) {
  const c = r.commission_record;
  if (!c || r.commission == null) return null;
  const when = (e) => monthOf(cluster, e, moves) || `epoch ${e}`;
  const raise = c.last_raise, mev = c.mev_last_raise;   // [epoch, was, now], percents
  return {
    raise, good: !raise && r.commission <= checkLimits().commission_pct,
    main: raise ? `Raised in ${when(raise[0])}` : 'Never raised',
    sub: raise ? `from ${raise[1]}% to ${raise[2]}%, ${raise[2] === r.commission ? 'the same now' : `${r.commission}% now`}` : `${r.commission}% now, on record since ${when(c.from_epoch)}`,
    mev: mev ? `Commission on MEV raised in ${when(mev[0])}, from ${mev[1]}% to ${mev[2]}%` : '',
  };
}
function commissionHtml(r, cluster, moves) {
  const c = commissionFacts(r, cluster, moves);
  return c ? `<div class="nv-label nv-second">Commission</div><div class="nv-mid ${c.good ? 'is-good' : ''}">${c.main}</div><p>${c.sub}</p>${c.mev ? `<p>${c.mev}</p>` : ''}` : '';
}

const ICONS = {
  true: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="passed"><path d="M4 10.5l4 4 8-9"/></svg>',
  false: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" role="img" aria-label="failed"><path d="M5 5l10 10M15 5L5 15"/></svg>',
  null: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" role="img" aria-label="nothing to judge by"><path d="M5 10h10"/></svg>',
};

function riskHtml(r, cluster) {
  const s = r.shared_fate, net = riskAverage(r);
  if (!s) return '';
  const g = r.geolocation || {}, good = net != null && s.pct < net, top = Math.max(60, s.pct, net || 0);
  const row = (name, v, cls = '') => `<li class="${cls}"><span>${name}</span><b>${riskText(v)}</b></li>`;
  return `<div class="nv-block">
    <div class="nv-label">Shared risk</div>
    <div class="nv-big ${good ? 'is-good' : 'is-warn'}">${riskText(s.pct)}</div>
    <p>of all stake is at the same provider or in the same country</p>
    ${net != null ? `<div class="nv-track" role="img" aria-label="${riskText(s.pct)}, the average of the network is ${riskText(net)}"><i class="${good ? 'is-good' : 'is-warn'}" style="width:${Math.max(0.8, (100 * s.pct) / top).toFixed(1)}%"></i><u style="left:${((100 * net) / top).toFixed(1)}%"></u></div>` : ''}
    <ul class="nv-rows">
      ${row(`Same provider${providerOf(r) ? `, ${esc(providerOf(r))}` : ''}`, s.provider_pct)}
      ${row(`Same country${g.country_code ? `, ${esc(countryName(g.country_code))}` : ''}`, s.country_pct)}
      ${net != null ? row('<u class="nv-tick"></u>Average of the network', net, 'is-dim') : ''}
    </ul>
    ${net != null ? `<p class="nv-say">Stake given to it <b>${good ? 'lowers' : 'raises'}</b> the shared risk of the network</p>` : ''}
    ${s.provider_pct >= 1 && providerOf(r) ? `<p class="nv-if"><a href="/what-if/?off=${encodeURIComponent(`provider:${providerOf(r)}`)}&cluster=${encodeURIComponent(cluster)}">What if all of ${esc(providerOf(r))} fails?</a></p>` : ''}
  </div>`;
}

function onlineWords(u) {
  const before = u.offline_min - u.offline_90d_min, since = dayText(Date.parse(`${u.since}T00:00:00Z`));
  if (u.offline_90d_min) return `${minutesText(u.offline_90d_min)} offline in ${plural(u.outages_90d, 'outage')} over the last 90 days`;
  return before > 0 ? `not one outage in the last 90 days, ${minutesText(before)} offline before that, since ${since}` : `not one outage since we began to watch on ${since}`;
}
function onlineHtml(r, commission) {
  const u = r.uptime;
  if (!u) return commission ? `<div class="nv-block">${commission.replace(' nv-second', '')}</div>` : '';
  return `<div class="nv-block">
    <div class="nv-label">Time online, last 90 days</div>
    <div class="nv-big ${u.online_90d_pct >= checkLimits().online_90d_pct ? 'is-good' : ''}">${onlineText(onlineOf(r))}</div>
    <p>${onlineWords(u)}</p>
    <div id="nv-days">${u.outages_90d ? '' : daysHtml(u, [])}</div>
    ${commission}
  </div>`;
}

function checksCard(r) {
  const list = checksOf(r);
  if (!list.length) return '';
  const failed = list.filter(c => c.state === false).length, passed = list.filter(c => c.state === true).length;
  return `<div class="nv-block">
    <div class="nv-label">Five checks</div>
    <div class="nv-mid ${failed ? '' : 'is-good'}">${failed ? `${failed} failed` : passed === 5 ? 'All passed' : 'None failed'}</div>
    <ul class="nv-checks">${list.map(c => `<li class="${c.state === true ? 'is-ok' : c.state === false ? 'is-no' : ''}">${ICONS[c.state]}<span>${esc(c.text)}${c.state === null || !c.limit ? '' : `<em>needs ${esc(c.limit)}</em>`}</span></li>`).join('')}</ul>
  </div>`;
}

/**
 * On whose decisions its stake rests, in one line (mainnet, analyzer 3.27.0): what one decision
 * gave, one decision can take away. record.stake_sources = { epoch, foundation_pct, pools_pct,
 * others_pct, largest: [name or null, percent] } for the last full epoch.
 */
export function stakeLine(r) {
  const x = r?.stake_sources, share = (v) => (v < 1 ? 'under 1%' : `${Math.round(v)}%`);
  if (x?.foundation_pct == null || x.pools_pct == null || x.others_pct == null) return '';
  const parts = [['Solana Foundation', x.foundation_pct], ['stake pools', x.pools_pct], ['other owners', x.others_pct]].filter(([, v]) => v >= 0.05), [name, most] = x.largest || [];
  if (!parts.length) return '';
  return `Its stake: ${parts.map(([n, v]) => `${n} ${share(v)}`).join(', ')}.${most > 50 ? ` More than half of it comes from one ${name ? `source: ${name}` : 'owner'}.` : ''}`;
}
function stakeHtml(r) {
  const line = stakeLine(r);
  return line ? `<p class="nv-stake" data-tip="Epoch ${r.stake_sources.epoch}, by the keys that control the stake accounts, as Trillium sorts them\nExchanges and companies whose accounts are known stand with the pools">${esc(line).replace('Its stake:', '<b>Its stake:</b>').replace(/(More than half.*)$/, '<b>$1</b>')}</p>` : '';
}

/** Draws the card; false when the snapshot has none of these figures. */
export async function renderNetworkCard(el, r, cluster) {
  if (!r.shared_fate && !r.checks) { el.innerHTML = ''; return false; }
  const moves = await fetchMoves(cluster).catch(() => null);
  el.innerHTML = `<div class="nv">${riskHtml(r, cluster)}${onlineHtml(r, commissionHtml(r, cluster, moves))}${checksCard(r)}${stakeHtml(r)}</div>`;
  el.shared = { cluster, moves, outages: r.uptime && !r.uptime.outages_90d ? [] : null };
  if (r.uptime?.outages_90d) {
    const own = (await fetchRecord(cluster))?.validators?.[r.vote_account], days = el.querySelector('#nv-days');
    if (own?.outages && days) { days.innerHTML = daysHtml(r.uptime, own.outages); el.shared.outages = own.outages; }
  }
  return true;
}

/** The same as a picture for openShare(). */
export function networkPicture(el, r) {
  const { cluster, moves, outages } = el.shared, s = r.shared_fate, u = r.uptime, net = riskAverage(r), c = commissionFacts(r, cluster, moves), checks = checksOf(r);
  const good = s && net != null && s.pct < net, name = saidName(r), parts = [];
  if (s && net != null) parts.push(`shares its provider or country with ${riskText(s.pct)} of stake (network average ${riskText(net)})`);
  if (u) parts.push(`online ${onlineText(u.online_90d_pct)} of the last 90 days`);
  if (c && !c.raise) parts.push('never raised its commission');
  return {
    record: r, subtitle: 'What it does for the network', footer: '', text: `${name}${cluster === 'mainnet-beta' ? '' : ` on ${CLUSTER_SHORT[cluster] || cluster}`}: ${parts.join(', ')}`,
    draw(p, { w, h, pad }) {
      const gap = 52, cw = (w - 2 * pad - 2 * gap) / 3, top = 200, label = (t, x, y) => p.text(t.toUpperCase(), x, y, { size: 16, weight: 500, face: 'mono', fill: 'text-muted' });
      let x = pad;
      if (s) {
        label('Shared risk', x, top);
        p.text(riskText(s.pct), x, top + 78, { size: 76, weight: 700, face: 'display', fill: good ? 'status-good' : 'status-warning' });
        p.lines('of all stake is at the same provider or in the same country', x, top + 114, cw, 28, { size: 21, fill: 'text-secondary' });
        const y = top + 176, scale = Math.max(60, s.pct, net || 0);
        p.box(x, y, cw, 12, 6, 'bg-card-hover'); p.box(x, y, Math.max(12, (cw * s.pct) / scale), 12, 6, good ? 'status-good' : 'status-warning');
        if (net != null) p.box(x + (cw * net) / scale - 1.5, y - 7, 3, 26, 1.5, 'text-primary');
        [[`At ${providerOf(r)}`, s.provider_pct], [`In ${inSentence(r.geolocation?.country_code)}`, s.country_pct], ['Average of the network', net]].forEach(([t, v], i) => {
          if (v == null) return;
          p.text(t, x, y + 56 + i * 36, { size: 20, fill: 'text-secondary', max: cw - 76 }); p.text(riskText(v), x + cw, y + 56 + i * 36, { size: 19, weight: 600, face: 'mono', align: 'right' });
        });
        if (net != null) p.lines(`Stake given to it ${good ? 'lowers' : 'raises'} the shared risk of the network`, x, y + 178, cw, 28, { size: 21, weight: 500 });
        x += cw + gap;
      }
      if (u || c) {
        let y = top;
        if (u) {
          label('Time online, last 90 days', x, y);
          p.text(onlineText(u.online_90d_pct), x, y + 78, { size: 76, weight: 700, face: 'display', fill: u.online_90d_pct >= checkLimits().online_90d_pct ? 'status-good' : 'text-primary' });
          p.lines(onlineWords(u), x, y + 114, cw, 28, { size: 21, fill: 'text-secondary' });
          if (outages) {
            const { first, days } = offlineByDay(u, outages), k = cw / DAYS;
            days.forEach((min, i) => p.box(x + i * k, min ? y + 168 : y + 181, k - 1, min ? 30 : 17, 1, min == null ? 'bg-card-hover' : !min ? 'status-good' : min >= LONG ? 'status-critical' : 'status-warning', min === 0 ? 0.65 : 1));
            p.text(dayText(first * DAY), x, y + 224, { size: 16, face: 'mono', fill: 'text-muted' }); p.text(dayText((first + DAYS - 1) * DAY), x + cw, y + 224, { size: 16, face: 'mono', fill: 'text-muted', align: 'right' });
          }
          y += 288;
        }
        if (c) {
          label('Commission', x, y);
          p.text(c.main, x, y + 42, { size: 29, weight: 600, face: 'display', fill: c.good ? 'status-good' : 'text-primary', max: cw });
          p.lines(c.sub, x, y + 74, cw, 27, { size: 20, fill: 'text-secondary' });
        }
        x += cw + gap;
      }
      if (checks.length) {
        const failed = checks.filter(k => k.state === false).length, passed = checks.filter(k => k.state === true).length;
        label('Five checks', x, top);
        p.text(failed ? `${failed} failed` : passed === 5 ? 'All passed' : 'None failed', x, top + 62, { size: 40, weight: 700, face: 'display', fill: failed ? 'text-primary' : 'status-good' });
        let y = top + 122;
        for (const k of checks) {
          const paint = k.state === true ? 'status-good' : k.state === false ? 'status-critical' : 'text-muted';
          if (k.state === true) p.line([[x + 2, y - 7], [x + 8, y - 1], [x + 19, y - 14]], 3.4, paint);
          else if (k.state === false) { p.line([[x + 3, y - 14], [x + 17, y]], 3.4, paint); p.line([[x + 17, y - 14], [x + 3, y]], 3.4, paint); } else p.line([[x + 3, y - 7], [x + 17, y - 7]], 3.4, paint);
          y = p.lines(k.text, x + 34, y, cw - 34, 27, { size: 20 }) + 21;
        }
      }
    },
  };
}
