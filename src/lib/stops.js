/**
 * Stops of the clusters: the archive of mainnet in numbers (src/data/mainnet-outages.js), its
 * dates in words and its picture; and what SONDA has seen itself since April 2026
 * (epochs/<cluster>/halts.json: start, end, minutes without blocks, how it was seen).
 */
import { LAUNCH, STOPS } from '../data/mainnet-outages.js';
import { dayNow } from './closest.js';
import { fmt, plural } from './formatters.js';
import { dateText, dayText, longDate as longText } from './history.js';
import { loadIfAny } from './load.js';
import { esc, safeUrl } from './ui.js';
import { CLUSTER_SHORT, clusterClass } from './clusters.js';
import { spanText } from './status.js';

const DAY = 86400000;
const at = (t) => (typeof t === 'number' ? t : Date.parse(t));
const end = (e) => (e.to ? at(e.to) : at(e.from) + e.minutes * 60000);

/** Stops of mainnet that SONDA has seen and the archive does not have yet, newest first. */
let unwritten = [];
export function addSeen(halts) {
  unwritten = (halts?.halts || []).filter(h => h.start * 1000 > end(STOPS[0])).map(h => ({ from: h.start * 1000, to: h.end * 1000, minutes: h.minutes, what: '', source: null }));
  return unwritten.length;
}

/** Every stop with the days that the chain ran before it, and the sums up to this moment. */
export function archive(now = Date.now()) {
  const all = [...unwritten, ...STOPS];
  const rows = all.map((e, i) => ({ ...e, days: Math.floor((at(e.from) - (all[i + 1] ? end(all[i + 1]) : Date.parse(LAUNCH))) / DAY) }));
  const last = end(all[0]), minutes = all.reduce((n, e) => n + e.minutes, 0), running = Math.floor((now - last) / DAY);
  return { rows, last, minutes, running, share: minutes / ((now - Date.parse(LAUNCH)) / 60000) * 100, longest: Math.max(running, ...rows.map(r => r.days)) };
}

/** How many times mainnet has gone down, figures in [[ ]]: for the page and for /outages.md. A year counts when it is over, or in December. */
const SAID = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const DOWN = 'How many times has Solana gone down?';
export function timesDown(now = Date.now()) {
  const { rows, minutes, share, last } = archive(now), to = new Date(now).getUTCFullYear() - (new Date(now).getUTCMonth() === 11 ? 0 : 1), from = new Date(last).getUTCFullYear() + 1;
  const years = Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => `in ${from + i}`), said = years.length > 1 ? `${years.slice(0, -1).join(', ')} and ${years.at(-1)}` : years[0];
  return [`[[${SAID[rows.length] ?? fmt(rows.length)} times]] since the launch in March 2020, for [[${Math.round(minutes / 60)} hours]] in all: ${share.toFixed(2)}% of the time.`, `The last time was on ${longText(last)}.`, ...(said ? [`${said.replace(/^i/, 'I')} it did not stop once.`] : [])];
}

/** [[year, stops, is it still running], ...] since the launch. */
export function stopsByYear(now = Date.now()) {
  const last = new Date(now).getUTCFullYear(), by = new Map(Array.from({ length: last - 2019 }, (_, i) => [2020 + i, 0]));
  for (const r of archive(now).rows) { const y = new Date(at(r.from)).getUTCFullYear(); by.set(y, (by.get(y) || 0) + 1); }
  return [...by].map(([y, n]) => [y, n, y === last]);
}
const few = (n) => (n ? (SAID[n] ?? fmt(n)).toLowerCase() : 'none');
/** "By year: one in 2020, ... and none so far in 2027." */
export function byYearText(now = Date.now()) {
  const list = stopsByYear(now).map(([y, n, open]) => `${few(n)}${open ? ' so far' : ''} in ${y}`);
  return `By year: ${list.slice(0, -1).join(', ')} and ${list.at(-1)}.`;
}
/** The same to look at: a dot for every stop above its year. */
export const byYearHtml = (now = Date.now()) => stopsByYear(now).map(([y, n, open]) => `<li${n ? '' : ' class="is-none"'} data-tip="${n ? `${few(n).replace(/^./, c => c.toUpperCase())} ${n === 1 ? 'stop' : 'stops'}` : 'No stop'} in ${y}${open ? ' so far' : ''}"><span>${n ? '<i></i>'.repeat(Math.min(n, 6)) : '0'}</span><b>${y}</b></li>`).join('');

/** The list as a picture for openShare(): how long the chain ran before every stop, and until now. */
export function stopsPicture() {
  const { rows, running, minutes, longest, last } = archive(), hours = Math.round(minutes / 60);
  const lines = [{ label: 'Now', days: running, now: true }, ...rows.map(r => ({ label: dateText(r.from), days: r.days, stopped: spanText(r.minutes) }))];
  return {
    title: `Solana: ${fmt(running)} days without a stop`,
    subtitle: `Days that mainnet ran before each of its ${plural(rows.length, 'stop')} since March 2020`,
    footer: `${hours} hours of outage altogether. Last stop: ${dateText(last)}. From the public reports`, file: 'sonda-outages',
    text: `Solana mainnet has run for ${fmt(running)} days without a stop${running >= longest ? ', longer than ever before' : ''}. All ${rows.length} stops since the launch, how long they took and why:`,
    draw(p, { w, h, pad }) {
      const y0 = 190, step = (h - 80 - y0) / lines.length, x1 = pad + 168, x2 = w - pad - 330, head = { size: 16, weight: 500, face: 'mono', fill: 'text-muted' };
      p.text('RAN BEFORE IT', x1, y0 - 4, head); p.text('STOPPED FOR', w - pad, y0 - 4, { ...head, align: 'right' });
      lines.forEach((r, i) => {
        const mid = y0 + step * (i + 0.5) + 6, len = Math.max(4, ((x2 - x1) * r.days) / longest), tone = r.now ? 'status-good' : 'text-primary';
        p.text(r.label, pad, mid + 8, { size: 23, weight: r.now ? 600 : 500, fill: r.now ? 'status-good' : 'text-secondary' });
        p.box(x1, mid - 11, len, 22, 4, r.now ? 'status-good' : 'text-muted', r.now ? 1 : 0.6);
        p.text(`${fmt(r.days)} days`, x1 + len + 14, mid + 8, { size: 22, weight: 600, face: 'mono', fill: tone });
        if (r.stopped) p.text(r.stopped, w - pad, mid + 8, { size: 22, weight: 500, face: 'mono', fill: 'status-warning', align: 'right' });
      });
    },
  };
}

export const fetchHalts = (cluster) => loadIfAny(`/epochs/${cluster}/halts.json`);

/**
 * When mainnet ran and skipped many of its blocks (field `skipped` of halts.json, contract R15.51:
 * ten minutes in a row with at least 5% of the blocks missing), in the record of every minute that begins on 25 May 2026:
 * bars by date and a list; null when there is no such field.
 */
const BY_MINUTE = Date.UTC(2026, 4, 25), SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function skippedView(file, all = false, few = 4) {
  const list = (file?.skipped || []).filter(x => x.max_pct != null && x.minutes != null);
  if (!list.length) return null;
  const from = BY_MINUTE, now = Date.now(), top = Math.max(...list.map(x => x.max_pct)), worst = list.find(x => x.max_pct === top);
  const first = list.filter(x => x.epoch_minute != null && x.epoch_minute < 15 && x.start * 1000 >= Date.UTC(2026, 9, 21) && x.start * 1000 < Date.UTC(2026, 10, 5)).length;
  const when = (x) => { const a = x.start * 1000; return `${dayText(a)}<small>${time(a)} - ${time(a + x.minutes * 60000)}</small>`; }, p = (v) => `${v.toFixed(1)}%`;
  const months = []; for (let d = new Date(from), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); m < now; m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)) months.push(m);
  const at = (t) => (100 * (t - from)) / (now - from);
  return {
    total: list.length, few,
    lead: `Since ${longText(from)} it has happened <b>${times(list.length)}</b> that at least 5% of the blocks were missing for ten minutes or more. The worst was on ${dayNow(worst.start * 1000)}: ${worst.blind_min ? 'about' : 'up to'} <b>${p(top)}</b> of the blocks, for ${spanText(worst.minutes)}`,
    note: first > 1 ? `${(SMALL[first] ?? fmt(first)).replace(/^./, c => c.toUpperCase())} of them were the first minutes of an epoch in the first two weeks of Alpenglow, an error of Agave that version 4.4 has corrected. ` : '',
    bars: `<div class="sk-bars" role="img" aria-label="${esc(`Missing blocks by date: ${list.map(x => `${dayText(x.start * 1000)} ${p(x.max_pct)}`).join(', ')}`)}">${list.map(x => `<i style="left:${at(x.start * 1000).toFixed(2)}%;height:${((100 * x.max_pct) / top).toFixed(1)}%" data-tip="${esc(`${dayText(x.start * 1000)}, ${time(x.start * 1000)} UTC\nUp to ${p(x.max_pct)} of the blocks missing, for ${spanText(x.minutes)}`)}"></i>`).join('')}</div><div class="sk-axis" aria-hidden="true">${months.map(m => `<span style="left:${at(m).toFixed(2)}%">${dayText(m).split(' ')[1]}</span>`).join('')}</div>`,
    rows: (all ? list : [...list].sort((a, b) => b.max_pct * b.minutes - a.max_pct * a.minutes).slice(0, few).sort((a, b) => b.start - a.start)).map(x => `<li class="sk-row"><span class="ou-when">${when(x)}</span><b>${p(x.max_pct)}</b><span class="sk-long">${spanText(x.minutes)}</span><span class="ou-why">${x.why ? `${esc(x.why)}${safeUrl(x.url) ? ` <a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">Read about it</a>` : ''}` : x.epoch_minute != null && x.epoch_minute < 15 ? 'The first minutes of an epoch.' : 'The reason is not known.'}${x.blind_min ? ` SONDA itself had no connection for ${spanText(x.blind_min)} of it, so the share is the average of that time.` : ''}</span></li>`).join(''),
  };
}
const time = (t) => new Date(t).toISOString().slice(11, 16);
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${fmt(n)} times`);

/** The test clusters in one sentence, the most troubled one first. files: { cluster: halts.json } */
export function testLead(files) {
  const part = ([c, f], i) => {
    const n = f.halts.length, name = c === 'alpenglow-community' ? 'the community cluster' : CLUSTER_SHORT[c], longest = [...f.halts].sort((a, b) => b.minutes - a.minutes)[0];
    return { n, text: `${name}${i ? '' : ' made no blocks'} <b>${times(n)}</b>`, more: n > 1 ? `the longest for ${spanText(longest.minutes)}` : `for ${spanText(longest.minutes)}`, born: f.genesis?.length || 0 };
  };
  const parts = Object.entries(files).filter(([, f]) => f?.halts?.length).map(part);
  if (!parts.length) return '';
  const said = parts.map(p => `${p.text}, ${p.more}`).join('; '), born = parts.find(p => p.born);
  return `Since ${dayText(Date.parse(`${Object.values(files).find(Boolean).since}T00:00:00Z`))} ${said}${born ? `, and was started from zero ${times(born.born)}` : ''}`;
}

/** Rows of all test clusters together, newest first. */
export function testRows(files, limit = 0) {
  const HOW = { silence: 'did not answer at all', parts: 'in several parts, the time without blocks is added up' };
  const rows = Object.entries(files).flatMap(([c, f]) => (f?.halts || []).map(h => ({ ...h, c }))).sort((a, b) => b.start - a.start);
  return { total: rows.length, html: (limit ? rows.slice(0, limit) : rows).map(h => {
    const a = h.start * 1000, b = h.end * 1000, same = dayText(a) === dayText(b);
    const more = [HOW[h.seen_by], h.offline_max_pct != null ? `up to ${h.offline_max_pct >= 99.95 ? 100 : h.offline_max_pct.toFixed(h.offline_max_pct < 10 ? 1 : 0)}% of stake offline` : ''].filter(Boolean).join(', ');
    return `<li class="ts-row ${clusterClass(h.c)}"><span class="ou-name">${esc(CLUSTER_SHORT[h.c])}</span><span class="ts-when">${dayText(a)}, ${time(a)} - ${same ? '' : `${dayText(b)}, `}${time(b)}</span><b>${spanText(h.minutes)}</b><span class="ts-more">${more ? more[0].toUpperCase() + more.slice(1) : ''}</span></li>`;
  }).join('') };
}
