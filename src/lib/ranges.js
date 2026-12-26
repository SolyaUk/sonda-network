/**
 * Filters by a number: stake, commissions, age, shared risk, missed votes. In the address
 * "key=from..to", either side may be empty, both are included: stake=100000..250000,
 * commission=..5. A validator without the figure is out as soon as the range is set.
 *
 * Every metric is cut into buckets, the same for its little bar chart and for its slider: a
 * thumb stands between two buckets, so what is drawn is what is picked.
 */
import { fmt, fmtCompact, plural } from './formatters.js';
import { esc } from './ui.js';
import { missedTogether } from './votes.js';
import { riskOf } from './network-value.js';

const between = (stops) => stops.map((lo, i) => ({ lo, hi: stops[i + 1] ?? Infinity }));
const whole = (n, rest) => [...Array.from({ length: n + 1 }, (_, i) => ({ lo: i, hi: i })), ...rest];
const pct = (v) => `${Number(v)}%`, sol = (v) => fmtCompact(v).replace(/\.0+(?=[a-zA-Z]|$)/, '').replace(/(\.\d)0(?=[a-zA-Z]|$)/, '$1');
const FEES = whole(10, [{ lo: 10.01, hi: 99.99 }, { lo: 100, hi: 100 }]);

export const RANGES = [
  { key: 'stake', label: 'Stake', unit: ' SOL', say: sol, of: r => (r.activated_stake_lamports || 0) / 1e9, buckets: between([0, 1e4, 2.5e4, 5e4, 1e5, 1.5e5, 2.5e5, 5e5, 1e6, 2e6, 5e6, 1e7]) },
  { key: 'shared', label: 'Shared risk', unit: '', say: pct, of: riskOf, buckets: between([0, 0.5, 1, 2, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]), tip: 'Share of stake at the same provider or in the same country' },
  { key: 'commission', label: 'Commission', unit: '', say: pct, of: r => r.commission ?? null, buckets: FEES },
  { key: 'mev', label: 'Commission on MEV', unit: '', say: pct, of: r => (r.mev_commission == null ? null : r.mev_commission / 100), buckets: FEES.map((b, i) => (i > 0 && i <= 10 ? { lo: b.lo - 0.99, hi: b.hi } : b)) },
  { key: 'age', label: 'Age', unit: ' epochs', say: fmt, of: r => r.age_epochs ?? null, buckets: between([0, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]), tip: 'Epochs in which it voted' },
  { key: 'missed', label: 'Missed votes', unit: '', say: pct, of: missedTogether, buckets: [{ lo: 0, hi: 0 }, { lo: 0.0001, hi: 0.01 }, { lo: 0.0101, hi: 0.1 }, { lo: 0.1001, hi: 0.5 }, { lo: 0.5001, hi: 1 }, { lo: 1.0001, hi: 5 }, { lo: 5.0001, hi: 100 }], tip: 'Own votes missed, last full epoch' },
];
const byKey = new Map(RANGES.map(x => [x.key, x]));
export const isRange = (key) => byKey.has(key);

/** "100000..250000" -> [100000, 250000]; null = not a range. */
export function parseRange(text) {
  const m = /^(\d+(?:\.\d+)?)?\.\.(\d+(?:\.\d+)?)?$/.exec(text || '');
  return m && (m[1] != null || m[2] != null) ? [m[1] == null ? null : Number(m[1]), m[2] == null ? null : Number(m[2])] : null;
}
export function inRange(key, text, r) {
  const q = parseRange(text), v = byKey.get(key)?.of(r);
  return !q || (v != null && (q[0] == null || v >= q[0]) && (q[1] == null || v <= q[1]));
}
/** Records that pass every range of the address. */
export function filterRanges(records, params) {
  const on = RANGES.filter(x => parseRange(params.get(x.key)));
  return on.length ? records.filter(r => on.every(x => inRange(x.key, params.get(x.key), r))) : records;
}
/** A figure of the cluster, or one that nobody here has. */
export const rangeHasData = (key, records) => records.some(r => byKey.get(key).of(r) != null);

const tidy = (v) => Number(Number(v).toPrecision(3));
/** The lower end in words: a bucket that starts right above another one says "over". */
const low = (x, v) => { const under = x.buckets.find(k => v > k.hi && v - k.hi <= 0.0101); return under ? `over ${x.say(under.hi)}` : x.say(tidy(v)); };
/** "100k to 250k SOL", "up to 5%", "from 1M SOL" */
export function rangeText(key, text) {
  const x = byKey.get(key), q = parseRange(text);
  if (!x || !q) return '';
  const a = q[0] == null ? null : low(x, q[0]), b = q[1] == null ? null : x.say(tidy(q[1]));
  return `${a != null && b != null ? (a === b ? a : `${a} to ${b}`) : a != null ? (a.startsWith('over') ? a : `from ${a}`) : q[1] === 0 ? b : `up to ${b}`}${x.unit}`;
}
// thumbs stand on edges 0..n between n buckets: edges a < b pick the buckets a .. b-1
function edgesOf(x, text) {
  const q = parseRange(text), n = x.buckets.length;
  if (!q) return [0, n];
  let a = q[0] == null ? 0 : x.buckets.findIndex(k => k.lo >= q[0] - 1e-9), b = q[1] == null ? n : x.buckets.filter(k => k.hi <= q[1] + 1e-9).length;
  if (a < 0) a = n - 1;
  return a < b ? [a, b] : [Math.min(a, n - 1), Math.min(a, n - 1) + 1];
}
const textOf = (x, [a, b]) => (a === 0 && b === x.buckets.length ? null : `${a === 0 ? '' : x.buckets[a].lo}..${b === x.buckets.length ? '' : x.buckets[b - 1].hi}`);
const nameOf = (x, i) => { const { lo, hi } = x.buckets[i]; return hi === Infinity ? `${x.say(lo)}${x.unit} and more` : lo === hi ? `${x.say(lo)}${x.unit}` : `${low(x, lo)} to ${x.say(tidy(hi))}${x.unit}`; };

/**
 * The card of sliders. get(key) = the value in the address, set(key, text or null) applies
 * it, facet(key) = the records that pass every other filter. Returns { update() }.
 */
export function rangeCard(el, { get, set, facet, all }) {
  const rows = new Map();
  function paint(row, edges) {
    const { x, node } = row, n = x.buckets.length, [a, b] = edges, text = textOf(x, edges);
    row.edges = edges;
    node.style.setProperty('--a', `${(100 * a) / n}%`); node.style.setProperty('--b', `${(100 * b) / n}%`);
    node.classList.toggle('is-on', text != null);
    node.querySelector('.vr-now').textContent = text == null ? 'any' : rangeText(x.key, text);
    node.querySelectorAll('.vr-bars i').forEach((bar, i) => bar.classList.toggle('is-in', i >= a && i < b));
    const [from, to] = node.querySelectorAll('input');
    from.value = a; to.value = b;
    from.setAttribute('aria-valuetext', nameOf(x, a)); to.setAttribute('aria-valuetext', nameOf(x, b - 1));
    // both thumbs at the right end: the left one must stay reachable
    from.style.zIndex = a > n / 2 ? 3 : 2;
  }
  function make(x) {
    const node = document.createElement('div'), n = x.buckets.length;
    node.className = 'vr-row'; node.dataset.range = x.key;
    node.innerHTML = `<div class="vr-head"><span${x.tip ? ` data-tip="${esc(x.tip)}"` : ''}>${x.label}</span><span class="vr-now">any</span><button type="button" class="vr-x" aria-label="Any ${x.label.toLowerCase()}">&times;</button></div>
      <div class="vr-bars" style="--n:${n}">${x.buckets.map(() => '<i></i>').join('')}</div>
      <div class="vr-slider"><input type="range" min="0" max="${n}" step="1" value="0" aria-label="${x.label}, from" /><input type="range" min="0" max="${n}" step="1" value="${n}" aria-label="${x.label}, to" /></div>`;
    const row = { x, node, edges: [0, n] }, [from, to] = node.querySelectorAll('input');
    from.addEventListener('input', () => paint(row, [Math.min(Number(from.value), row.edges[1] - 1), row.edges[1]]));
    to.addEventListener('input', () => paint(row, [row.edges[0], Math.max(Number(to.value), row.edges[0] + 1)]));
    [from, to].forEach(i => i.addEventListener('change', () => set(x.key, textOf(x, row.edges))));
    node.querySelector('.vr-x').addEventListener('click', () => set(x.key, null));
    rows.set(x.key, row);
    return node;
  }
  function update() {
    for (const x of RANGES) {
      const has = rangeHasData(x.key, all()), row = rows.get(x.key);
      if (!has) { row?.node.remove(); rows.delete(x.key); continue; }
      if (!row) { const node = make(x), next = RANGES.slice(RANGES.indexOf(x) + 1).map(y => rows.get(y.key)?.node).find(Boolean); el.insertBefore(node, next || null); }
      const cur = rows.get(x.key), counts = x.buckets.map(() => 0);
      for (const r of facet(x.key)) {
        const v = x.of(r);
        if (v == null) continue;
        let i = x.buckets.findIndex(k => v >= k.lo - 1e-9 && (k.lo === k.hi ? v <= k.hi : v < k.hi));
        if (i < 0) i = x.buckets.findIndex(k => v <= k.hi);   // between two buckets by rounding
        if (i >= 0) counts[i]++;
      }
      const max = Math.max(1, ...counts);
      cur.node.querySelectorAll('.vr-bars i').forEach((bar, i) => { bar.style.setProperty('--h', counts[i] ? `${Math.max(7, (100 * counts[i]) / max).toFixed(1)}%` : '0%'); bar.dataset.tip = `${nameOf(x, i)}: ${plural(counts[i], 'validator')}`; });
      paint(cur, edgesOf(x, get(x.key)));
    }
  }
  return { update };
}
