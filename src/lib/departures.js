/**
 * Hours in which validators left one hosting provider all at once. SONDA keeps the address of
 * every validator minute by minute and finds such hours in it: departures.json, contract R15.50,
 * { events: [{ provider, start, noticed, end, left, away_a_day_later, before, after, to, steps, notice }] }.
 * Only strings and numbers here: the function that serves the page and the tools for assistants use it too.
 */
const slug = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const dayOf = (e) => new Date(e.start * 1000).toISOString().slice(0, 10);

/**
 * What the provider said about such a day and how the network took it, by hand: `marks` stand on
 * the chart, `advice` is when the customers were told what to do.
 */
export const TOLD = {
  'latitude-sh-2026-12-07': {
    provider: 'Latitude.sh', day: '2026-12-07', url: 'https://status.latitude.sh/incidents/a723910e3e094c11b727e16b53f2265f', advice: Date.UTC(2026, 11, 8, 1, 16),
    marks: [[Date.UTC(2026, 11, 7, 15, 16), 'API taken offline', 'API offline'], [Date.UTC(2026, 11, 8, 1, 16), 'customers told to change passwords', 'change passwords']],
    first: 'when the company took its API offline at [[15:16]] UTC',
    then: ['At [[01:16]] the company told its customers to change passwords and check their keys.', 'A day later it said that somebody had entered 20 of its servers and compromised 5.'],
    felt: ['No. In those hours [[0.04%]] of the stake was offline, no more than usual.', 'The company says that servers already running were not affected.'],
  },
  'teraswitch-2026-08-12': {
    provider: 'TeraSwitch', day: '2026-08-12',
    then: ['That morning the company lost its connection to the internet at several sites, and [[88]] validators with [[28.9%]] of all stake were dark for [[31]] minutes, [[11]] of them at three other providers that went dark with it.'],
    felt: ['It did not stop, but for half an hour about every fourth block was missing.', 'With a third of the stake gone, new blocks would no longer have become final.'],
  },
};

/** The half hour in which most of the stake left: { from, to, validators, stake_pct }, from the steps of the chart, for a file that does not name it. */
export function waveOf(steps, minutes = 30) {
  const gone = steps.slice(1).map(([t, n, p], i) => ({ t, n: steps[i][1] - n, p: steps[i][2] - p })).filter(x => x.n || x.p);
  let best = null;
  gone.forEach((a, i) => {
    let n = 0, p = 0, to = a.t;
    for (const b of gone.slice(i)) { if (b.t - a.t > minutes * 60) break; n += b.n; p += b.p; to = b.t; if (!best || p > best.stake_pct + 1e-9) best = { from: a.t, to, validators: n, stake_pct: p }; }
  });
  return best && best.stake_pct > 0 && best.validators > 0 ? best : null;
}

/** The events of the file, the newest first, each with its id ("latitude-sh-2026-12-07"), its wave and what is told by hand. */
export const departuresOf = (doc) => (doc?.events || []).filter(e => e.provider && e.start && e.left && e.before && e.steps?.length > 1).map(e => { const id = `${slug(e.provider)}-${dayOf(e)}`; return { ...e, id, told: TOLD[id] || null, wave: e.wave?.from ? e.wave : waveOf(e.steps) }; }).sort((a, b) => b.start - a.start);

/** The steps as a line that goes along and then down: [[ms, validators, stake_pct, "until" or "from"], ...]. */
export function stairs(steps) {
  const out = [];
  steps.forEach(([t, n, p], i) => { if (i) out.push([t * 1000, steps[i - 1][1], steps[i - 1][2], 'until']); out.push([t * 1000, n, p, 'from']); });
  return out;
}
/** Ticks at round hours, midnight with its day: [[ms, text]]. */
export function hourTicks(t0, t1, every) {
  const H = 3600000, out = [];
  for (let t = Math.ceil(t0 / (every * H)) * every * H; t <= t1; t += every * H) { const d = new Date(t); out.push([t, d.getUTCHours() ? `${String(d.getUTCHours()).padStart(2, '0')}:00` : `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]}`]); }
  return out;
}
