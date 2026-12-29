/**
 * Validator page, card "Epoch by epoch" (mainnet): what was staked with a validator, how much of
 * the possible rewards it missed and when its fees changed, for up to 512 epochs.
 *   epochs/mainnet-beta/series/<vote>.json   its own rows, from the ValidatorHistory accounts of Jito
 *   epochs/mainnet-beta/series/axis.json     when every epoch began, and the median validator
 * performance_pct is 100 when everything was earned that voting could bring: before Alpenglow
 * against the best validator of the epoch, since then against what its stake and leader slots
 * could give. The card shows the rest, so that the axis starts from zero.
 */
import { loadIfAny } from './load.js';
import { fmt, fmtCompact, plural } from './formatters.js';
import { lineChart, paintLine } from './line-chart.js';
import { dateText, startsOf } from './history.js';
import { onTaller, roomFor } from './one-screen.js';

const DAY = 86400000, RECENT = 30, CAP = 5;
const monthYear = (t) => new Date(t).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const known = (xs) => xs.filter(v => v != null);
const mean = (xs) => (xs.length ? xs.reduce((a, v) => a + v, 0) / xs.length : null);
/** "0.02%", "1.1%", "12%" */
export const missedText = (v) => (v == null ? '\u2014' : v === 0 ? '0%' : v < 0.005 ? '<0.01%' : `${v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : v.toFixed(0)}%`);
const feeText = (v) => (v == null ? '\u2014' : `${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, '')}%`);

/**
 * Commission on MEV without the zeros of a single epoch between two equal numbers: the validator
 * ran on a server with other settings for that time, nobody lowered the fee and raised it back.
 * Every other zero is a zero, the one of the last epoch too.
 */
export function settled(xs) {
  const out = [...xs], at = xs.map((v, i) => (v == null ? -1 : i)).filter(i => i >= 0);
  at.forEach((i, k) => { const before = xs[at[k - 1]]; if (xs[i] === 0 && before > 0 && xs[at[k + 1]] === before) out[i] = before; });
  return out;
}

const files = new Map();
/** The file of one validator, read once: its rows, and in stays the places before our own snapshots: [[from, to, provider, country, city], ...]. */
export function fetchSeries(vote) {
  if (!files.has(vote)) files.set(vote, loadIfAny(`/epochs/mainnet-beta/series/${vote}.json`).then(d => { if (!d) files.delete(vote); return d; }));
  return files.get(vote);
}

let axis = null;
/** Rows of one validator next to those of the network: arrays of one length, one place per epoch. */
export async function fetchEpochs(vote) {
  axis ??= loadIfAny('/epochs/mainnet-beta/series/axis.json').then(a => { if (!a?.starts?.length) axis = null; return a; });
  const [own, all] = await Promise.all([fetchSeries(vote), axis]);
  if (!own?.stake_sol?.length || !all?.starts?.length) return null;
  const from = Math.max(own.from_epoch, all.from_epoch), to = Math.min(own.to_epoch, all.to_epoch), at = (xs, first) => Array.from({ length: to - from + 1 }, (_, i) => xs?.[from - first + i] ?? null);
  const mine = (key) => at(own[key], own.from_epoch), theirs = (key) => at(all[key], all.from_epoch), rest = (xs) => xs.map(v => (v == null ? null : Math.max(0, 100 - v)));
  return {
    epochs: Array.from({ length: to - from + 1 }, (_, i) => from + i), times: at(startsOf(all.starts), all.from_epoch), alpenglow: all.alpenglow_from_epoch,
    stake: mine('stake_sol'), missed: rest(mine('performance_pct')), middle: rest(theirs('median_performance_pct')), fee: mine('commission_pct'), mev: settled(mine('mev_commission_pct')),
  };
}

/** Where a row of fees changes: [{ i, was, now }]; an epoch without a record changes nothing. */
function changes(xs) {
  const out = [];
  let was = null;
  xs.forEach((v, i) => { if (v == null) return; if (was != null && v !== was) out.push({ i, was, now: v }); was = v; });
  return out;
}

/** What the rows say in two sentences. */
export function epochsLead(d) {
  const has = d.stake.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
  if (!has.length) return { stake: '', work: '' };
  const a = d.stake[has[0]], z = d.stake[has[has.length - 1]], since = monthYear(d.times[has[0]]), k = z / a, sol = (v) => `${fmtCompact(v)} SOL`;
  const stake = k >= 1.15 ? `Stake grew from ${sol(a)} in ${since} to <b>${sol(z)}</b>` : k <= 0.87 ? `Stake went down from ${sol(a)} in ${since} to <b>${sol(z)}</b>` : `Stake has stayed near <b>${sol(z)}</b> since ${since}`;
  const last = d.missed.map((v, i) => [v, d.middle[i]]).filter(([v]) => v != null).slice(-RECENT), own = mean(last.map(x => x[0])), mid = mean(known(last.map(x => x[1])));
  const work = last.length < 5 ? '' : `In the last ${plural(last.length, 'epoch')} it missed <b>${missedText(own)}</b> of the possible vote rewards${mid != null ? `, the median validator ${missedText(mid)}` : ''}`;
  return { stake, work, own, mid, n: last.length };
}

function feesHtml(d) {
  const line = (name, xs) => {
    const all = changes(xs), first = xs.find(v => v != null);
    if (first == null) return '';
    const now = xs.filter(v => v != null).pop(), shown = all.slice(-4);
    return `<li><span>${name}</span><b>${feeText(now)}</b><small>${all.length ? `${all.length > 4 ? `${plural(all.length, 'change')}, the latest: ` : ''}${shown.map(c => `${feeText(c.was)} to ${feeText(c.now)} on ${dateText(d.times[c.i])}`).join(', ')}` : `the same in all ${plural(known(xs).length, 'epoch')}`}</small></li>`;
  };
  return `<ul class="ve-fees">${line('Commission', d.fee)}${line('Commission on MEV', d.mev)}</ul>`;
}

const PERIODS = [[90, '90 days'], [365, 'Year'], [0, 'All']];

/** Fills the card; false when the chain has no rows of this validator, or too few of them. */
export async function renderEpochs(el, record) {
  const d = await fetchEpochs(record.vote_account);
  if (!d || known(d.stake).length < 10) return false;
  const lead = epochsLead(d), all = d.times.length, days = (d.times[all - 1] - d.times[0]) / DAY;
  const card = el.closest('.v-card') || el, seg = card.querySelector('.ve-seg');
  let period = 0, charts = [];
  seg.innerHTML = days > 120 ? PERIODS.filter(([n]) => n < days).map(([n, name]) => `<button type="button" data-days="${n}" aria-pressed="${n === period}">${name}</button>`).join('') : '';
  el.innerHTML = `<p class="h-lead">${lead.stake}. ${lead.work ? `${lead.work}.` : ''}</p>
    <div class="ve-name">Stake, SOL</div><div class="ve-stake"></div>
    <div class="ve-name">Vote rewards missed <span class="ve-key"><i class="is-own"></i>this validator<i></i>median validator</span></div><div class="ve-missed"></div>
    ${feesHtml(d)}
    <details class="in-how"><summary>How it is counted</summary><p class="h-note in-note">From the chain, one point per epoch. Until Alpenglow (epoch ${d.alpenglow}) missed rewards are vote credits against the best validator of the epoch, since then rewards against what its stake and leader slots could bring. Above ${CAP}% the line goes over the top. A triangle on the base line is a change of fees.</p></details>`;
  function draw() {
    for (const c of charts) c.destroy();
    const from = period ? Math.max(0, d.times.findIndex(t => t >= d.times[all - 1] - period * DAY)) : 0, cut = (xs) => xs.slice(from), times = cut(d.times), t = d.times[d.epochs.indexOf(d.alpenglow)];
    const fee = changes(d.fee).map(c => ({ ...c, name: 'Commission' })), mev = changes(d.mev).map(c => ({ ...c, name: 'Commission on MEV' })), at = (i) => [...fee, ...mev].filter(c => c.i === i + from);
    const rows = (i) => {
      const k = i + from;
      return [
        { name: 'Stake', text: d.stake[k] == null ? 'no record' : `${fmt(d.stake[k])} SOL`, color: 'var(--cluster-accent)', strong: true },
        { name: 'Vote rewards missed', text: missedText(d.missed[k]), color: 'var(--line-2)', strong: true },
        { name: 'Median validator', text: missedText(d.middle[k]), color: 'var(--text-muted)' },
        ...[['Commission', d.fee], ['Commission on MEV', d.mev]].map(([name, xs]) => {
          const c = at(i).find(x => x.name === name);
          return c ? { name, text: `${feeText(c.was)} to ${feeText(c.now)}`, color: 'var(--status-warning)' } : { name, text: feeText(xs[k]) };
        }),
      ];
    };
    const base = { times, rows, when: (i) => `${dateText(times[i])}, epoch ${d.epochs[i + from]}`, onpoint: null };
    // the stake takes three fifths of what the screen leaves for the two of them
    const plots = ['.ve-stake', '.ve-missed'].map(s => el.querySelector(s)), room = el.clientWidth < 700 ? 360 : roomFor(card, plots, { min: 250, max: 420 });
    const stake = lineChart(plots[0], { ...base, height: Math.round(room * 0.59), area: true, title: 'Stake by epoch', fmt: (v) => (v ? fmtCompact(v).replace(/\.0+(?=\D)|(\.\d*[1-9])0+(?=\D)/, '$1') : '0'), series: [{ key: 'stake', name: 'Stake', color: 'var(--cluster-accent)', values: cut(d.stake) }], marks: t ? [{ t, text: 'Alpenglow' }] : [], ticks: [...new Set([...fee, ...mev].map(c => c.i - from))].filter(i => i >= 0), onpoint: (i) => missed.point(i) });
    const missed = lineChart(plots[1], { ...base, height: Math.round(room * 0.41), cap: CAP, title: 'Vote rewards missed by epoch', fmt: (v) => `${Number(v.toFixed(2))}%`, series: [{ key: 'own', name: 'This validator', color: 'var(--line-2)', values: cut(d.missed), strong: true }, { key: 'mid', name: 'Median validator', color: 'var(--text-muted)', values: cut(d.middle) }], marks: t ? [{ t, text: '' }] : [], onpoint: (i) => stake.point(i) });
    charts = [stake, missed];
  }
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    period = Number(b.dataset.days);
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  });
  onTaller(draw);
  draw();
  el.shared = { d, lead };
  return true;
}

/** The line of stake as a picture for openShare(), with the work of the last epochs under it. */
export function epochsPicture(el, record) {
  const { d, lead } = el.shared, values = d.stake, has = values.map((v, i) => (v ? i : -1)).filter(i => i >= 0), a = has[0], z = has[has.length - 1], plain = (html) => html.replace(/<[^>]+>/g, '');
  // a label lies over its point, or under it when the line next to it runs more through the upper place
  const top = Math.max(...known(values)), span = d.times[z] - d.times[a];
  const below = (i) => { const near = values.filter((v, k) => v != null && Math.abs(d.times[k] - d.times[i]) < 0.12 * span), hits = (lo, hi) => near.filter(v => v > values[i] + lo * top && v < values[i] + hi * top).length; return hits(0.05, 0.22) > hits(-0.24, -0.06) && values[i] > 0.25 * top; };
  return {
    record, subtitle: `Stake epoch by epoch since ${monthYear(d.times[a])}`,
    footer: `Jito ValidatorHistory on chain, epochs ${d.epochs[a]} to ${d.epochs[z]}`,
    text: `${plain(lead.stake)}.${lead.work ? ` ${plain(lead.work)}.` : ''}`,
    draw(p, { w, h, pad }) {
      const facts = [[missedText(lead.own), `vote rewards missed in ${plural(lead.n, 'epoch')}`], [missedText(lead.mid), 'by the median validator'], [feeText(known(d.fee).pop()), `commission, ${feeText(known(d.mev).pop())} on MEV`]].filter(([v]) => v !== '\u2014'), wide = (w - 2 * pad) / facts.length;
      paintLine(p, { times: d.times.slice(a), values: values.slice(a), color: 'cluster-accent', fmt: (v) => (v ? fmtCompact(v).replace(/\.0+(?=\D)|(\.\d*[1-9])0+(?=\D)/, '$1') : '0'), marks: [{ i: 0, text: `${fmtCompact(values[a])} SOL`, below: below(a) }, { i: z - a, text: `${fmtCompact(values[z])} SOL`, below: below(z) }] }, { x: pad, y: 180, w: w - 2 * pad, h: 320 });
      facts.forEach(([v, name], i) => { p.text(v, pad + i * wide, 566, { size: 32, weight: 600, face: 'mono' }); p.text(name, pad + i * wide, 596, { size: 18, fill: 'text-secondary', max: wide - 20 }); });
    },
  };
}
