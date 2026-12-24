/** The archive of stops in numbers (src/data/mainnet-outages.js), its dates in words and its picture. */
import { LAUNCH, STOPS } from '../data/mainnet-outages.js';
import { fmt, plural } from './formatters.js';
import { monthText } from './history.js';
import { spanText } from './status.js';

const DAY = 86400000;
const end = (e) => (e.to ? Date.parse(e.to) : Date.parse(e.from) + e.minutes * 60000);

/** "6 Feb 2024", "6 February 2024" */
export const dateText = (t) => `${new Date(t).getUTCDate()} ${monthText(t)} ${new Date(t).getUTCFullYear()}`;
export const longDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Every stop with the days that the chain ran before it, and the sums up to this moment. */
export function archive(now = Date.now()) {
  const rows = STOPS.map((e, i) => ({ ...e, days: Math.floor((Date.parse(e.from) - (STOPS[i + 1] ? end(STOPS[i + 1]) : Date.parse(LAUNCH))) / DAY) }));
  const last = end(STOPS[0]), minutes = STOPS.reduce((n, e) => n + e.minutes, 0), running = Math.floor((now - last) / DAY);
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
