/**
 * Stops of the clusters: the archive of mainnet in numbers (src/data/mainnet-outages.js), its
 * dates in words and its picture; and what SONDA has seen itself since April 2026
 * (epochs/<cluster>/halts.json: start, end, minutes without blocks, how it was seen).
 */
import { LAUNCH, STOPS } from '../data/mainnet-outages.js';
import { fmt, plural } from './formatters.js';
import { dayText, monthText } from './history.js';
import { loadIfAny } from './load.js';
import { esc } from './ui.js';
import { CLUSTER_SHORT, clusterClass } from './clusters.js';
import { spanText } from './status.js';

const DAY = 86400000;
const at = (t) => (typeof t === 'number' ? t : Date.parse(t));
const end = (e) => (e.to ? at(e.to) : at(e.from) + e.minutes * 60000);

/** "6 Feb 2024", "6 February 2024" */
export const dateText = (t) => `${new Date(t).getUTCDate()} ${monthText(t)} ${new Date(t).getUTCFullYear()}`;
export const longDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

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

/** The list as a picture for openShare(): how long the chain ran before every stop, and until now. */
export function stopsPicture() {
  const { rows, running, minutes, longest, last } = archive(), hours = Math.round(minutes / 60);
  const lines = [{ label: 'Now', days: running, now: true }, ...rows.map(r => ({ label: dateText(r.from), days: r.days, stopped: spanText(r.minutes) }))];
  return {
    title: `Solana: ${fmt(running)} days without a stop`,
    subtitle: `Days that mainnet ran before each of its ${plural(rows.length, 'stop')} since March 2020`,
    footer: `${hours} hours of outage altogether. Last stop: ${dateText(last)}. From the public reports, as of ${dateText(Date.now())}`, file: 'sonda-outages',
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
