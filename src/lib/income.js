/**
 * Validator page, card "What it earns" (mainnet, analyzer 3.29.0): what every epoch brought its
 * operator, source by source, next to the ticket and to validators with as much stake.
 *   epochs/mainnet-beta/income/<vote>.json   its own epochs: every one since 1080 (7 November
 *                                            2026), every fourth one from 613 (May 2024) before it
 *   epochs/mainnet-beta/income.json          the validator in the middle of each size, by epoch
 *   epochs/mainnet-beta/series/axis.json     when every epoch began
 * null is not zero: until Alpenglow (epoch 1064) the chain did not write down the commission on
 * staking rewards and what the votes cost, so for those epochs it is not known what was left.
 */
import { loadIfAny } from './load.js';
import { fmt, nameOf, plural } from './formatters.js';
import { icon } from './icons.js';
import { esc } from './ui.js';
import { columnChart } from './column-chart.js';
import { dayText, monthText, startsOf } from './history.js';
import { priceOf, solText, usdText } from './earnings.js';
import { MONTH, SERVER_PRICES, denyServer, keepServer, serversOf } from './costs.js';
import { renderRings } from './charts.js';
import { providerMark } from './places.js';
import { count } from './share.js';
import { onTaller, roomFor } from './one-screen.js';

/** [key, name, color, columns of the file]: where the SOL comes from, in the order of the columns. */
export const SOURCES = [
  ['commission', 'Commission on rewards', 'var(--line-1)', ['commission_sol']],
  ['blocks', 'Fees in its blocks', 'var(--line-3)', ['fees_sol']],
  ['tips', 'Its part of Jito tips', 'var(--line-7)', ['tips_sol']],
  ['past', 'Payments past the blocks', 'var(--line-4)', ['gravity_sol', 'rakurai_sol', 'landx_sol', 'preconf_sol']],
  ['bam', "Jito's subsidy for BAM", 'var(--line-5)', ['bam_sol']],
];
/** The names of the payments past the blocks, for the tooltip. */
const PAST = { gravity_sol: 'Gravity', rakurai_sol: 'Rakurai', landx_sol: 'LandX', preconf_sol: 'BAM' };
/** Shares in whole per cent that add up to a hundred: what rounding leaves over goes to the largest remainders. */
export function shares(values) {
  const all = values.reduce((a, v) => a + Math.max(0, v || 0), 0), exact = values.map(v => (all ? (100 * Math.max(0, v || 0)) / all : 0)), out = exact.map(Math.floor);
  let left = all ? 100 - out.reduce((a, v) => a + v, 0) : 0;
  for (const i of exact.map((v, i) => i).sort((a, b) => exact[b] % 1 - exact[a] % 1)) if (left > 0) { out[i]++; left--; }
  return out;
}
/** The pools whose bills are open, by the column of the file. */
const POOLS = { the_vault_sol: 'The Vault', marinade_sol: 'Marinade', marinade_select_sol: 'Marinade Select' }, MARKS = { 'The Vault': 'thevault.svg', Marinade: 'marinade.png', 'Marinade Select': 'marinade.png' };
/** The fees of some epochs pool by pool, [[name, SOL]]; null where the file has only the sum, or where the two do not agree. */
function byPool(rows, whole, times = 1) {
  const sums = new Map();
  for (const [k, v] of rows.flatMap(r => r.bills || [])) sums.set(k, (sums.get(k) || 0) + v * times);
  const all = [...sums.values()].reduce((a, v) => a + v, 0);
  return sums.size && [...sums.keys()].every(k => POOLS[k]) && Math.abs(all - whole) <= 0.02 + 0.01 * whole ? [...sums].map(([k, v]) => [POOLS[k], v]) : null;
}
const SHORT = { commission: 'commission', blocks: 'blocks', tips: 'tips of Jito', past: 'past the blocks', bam: 'subsidy for BAM' };
const DAY = 86400000, UNBROKEN = 1080;
const add = (xs) => (xs.some(v => v != null) ? xs.reduce((a, v) => a + (v || 0), 0) : null), signed = (v) => `${v < 0 ? '-' : '+'}${solText(Math.abs(v))}`;
/** "0" stays short, small sums keep two digits */
const sol = (v) => (v == null ? 'not known' : v === 0 ? '0' : Math.abs(v) < 0.005 ? '<0.01' : solText(v));

let shared = null, axis = null;
export async function fetchIncome(vote, commission) {
  shared ??= loadIfAny('/epochs/mainnet-beta/income.json').then(d => { if (!d?.epochs?.length) shared = null; return d; });
  axis ??= loadIfAny('/epochs/mainnet-beta/series/axis.json').then(a => { if (!a?.starts?.length) axis = null; return a; });
  const [own, all, when] = await Promise.all([loadIfAny(`/epochs/mainnet-beta/income/${vote}.json`), shared, axis]);
  if (!own?.rows?.length || !when) return null;
  return { bam: own.bam, doublezero: monthsPaid(own.doublezero), meta: all?.meta || {}, ...incomeRows(own, all, when, commission) };
}

/** What DoubleZero paid for the blocks that reached it (analyzer 3.32.0): once a month, a month late, in USDC. null: nothing yet. */
function monthsPaid(d) {
  const at = d?.fields?.indexOf('usdc'), months = (d?.months || []).map(m => ({ month: m[0], usd: m[at] })).filter(m => m.usd > 0);
  return months.length || d?.waits_usdc > 0 ? { months, address: d.address, waits: d.waits_usdc || 0 } : null;
}

/**
 * The validator in the middle of a size. Most take a commission, so against all of them one that takes none always looks
 * poor: with `free` and `paid` in the file (from Alpenglow on) it stands next to those that do the same.
 * { size, income, same: 'free' | 'paid' | null, of: how many they are }
 */
function peerOf(size, i, commission) {
  const same = commission == null ? null : commission > 0.0005 ? 'paid' : 'free', at = (g) => size[g]?.median_income_sol?.[i] ?? null;
  return same && at(same) != null ? { size, income: at(same), same, of: size[same].validators?.[i] ?? null } : { size, income: size.median_income_sol?.[i] ?? null, same: null };
}

/** Every epoch of the file as { epoch, t, stake, slots, skipped, parts: { commission, ... }, income, cost, net, peer: { income, net } }; starts = when each epoch began. commission: that of now, for an epoch in which it did not vote and so took nothing. */
export function incomeRows(own, all, when, commission = null) {
  const at = Object.fromEntries(own.fields.map((k, i) => [k, i])), starts = startsOf(when.starts), begins = (e) => starts[e - when.from_epoch] ?? null, place = new Map((all?.epochs || []).map((e, i) => [e, i]));
  const names = own.pool_fees?.fields?.slice(1) || [], bills = new Map((own.pool_fees?.rows || []).map(([e, ...sums]) => [e, names.map((k, i) => [k, sums[i]]).filter(([, v]) => v > 0)]));
  const rows = own.rows.map(r => {
    const v = (k) => r[at[k]] ?? null, parts = Object.fromEntries(SOURCES.map(([key, , , cols]) => [key, add(cols.map(v))])), stake = v('stake_sol'), size = (all?.by_stake || []).find(b => stake >= b.from_sol && (b.to_sol == null || stake < b.to_sol)), i = place.get(v('epoch'));
    return { epoch: v('epoch'), t: begins(v('epoch')), stake, slots: v('slots'), skipped: v('skipped'), parts, past: Object.entries(PAST).map(([k, name]) => [name, v(k)]).filter(([, x]) => x > 0), income: add(Object.values(parts)) ?? 0, cost: v('cost_sol'), pools: v('pool_fees_sol'), bills: bills.get(v('epoch')) || null, net: v('net_sol') == null ? null : v('net_sol') - (v('pool_fees_sol') || 0), peer: size && i != null ? peerOf(size, i, v('cost_sol') == null && parts.commission != null ? commission : parts.commission) : null };
  }).filter(r => r.t != null).sort((a, b) => a.epoch - b.epoch);
  return { rows, months: monthsOf(rows, starts, when.from_epoch), alpenglow: when.alpenglow_from_epoch, starts, first: when.from_epoch };
}

/**
 * The same by month. Where only every fourth epoch is known, a month is the average of its known epochs times the
 * number of epochs that began in it. In October 2026 the commission is known from Alpenglow on and counted from there:
 * the parts of a month add up to what came in. guess: at least one epoch of it is not known; open: the month is not over.
 */
export function monthsOf(rows, starts, first, own = rows[0]?.epoch, last = rows.at(-1)?.epoch) {
  const key = (t) => new Date(t).toISOString().slice(0, 7), began = new Map(), by = new Map();
  starts.forEach((t, i) => { const e = first + i; if (t != null && e >= own && e <= last) began.set(key(t), (began.get(key(t)) || 0) + 1); });
  for (const r of rows) by.set(key(r.t), [...(by.get(key(r.t)) || []), r]);
  return [...by].map(([m, xs]) => {
    const n = began.get(m) || xs.length, mean = (f) => { const v = xs.map(f).filter(x => x != null); return v.length ? (n * v.reduce((a, x) => a + x, 0)) / v.length : null; };
    const whole = xs.every(x => x.cost != null), end = Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 1);
    return { month: m, t: Date.parse(`${m}-01`), epochs: n, guess: xs.length < n, open: rows.at(-1).t + 3 * DAY < end, parts: Object.fromEntries(SOURCES.map(([k]) => [k, xs.some(x => x.parts[k] != null) ? mean(x => x.parts[k] ?? 0) : null])), income: mean(x => x.income), cost: whole ? mean(x => x.cost) : null, pools: mean(x => x.pools), by_pool: byPool(xs, mean(x => x.pools) || 0, n / (xs.filter(x => x.pools != null).length || 1)), net: whole ? mean(x => x.net) : null, peer: { ...xs.at(-1).peer, income: mean(x => x.peer?.income), same: xs.every(x => x.peer?.same) ? xs.at(-1).peer.same : null }, slots: mean(x => x.slots), skipped: mean(x => x.skipped) };
  });
}

/** What some epochs brought together: { n, days, parts, income, cost, net, slots, skipped, peer: income of the middle one }; net is null when one of them has none. */
export function sumOf(rows, next = null) {
  const total = (f) => add(rows.map(f)), fees = total(r => r.pools), last = rows.at(-1), long = rows.length > 1 ? (last.t - rows[0].t) / (rows.length - 1) : 1.08 * DAY;
  return { n: rows.length, days: ((next ?? last.t + long) - rows[0].t) / DAY, parts: Object.fromEntries(SOURCES.map(([k]) => [k, total(r => r.parts[k])])), income: total(r => r.income) ?? 0, cost: rows.every(r => r.cost != null) ? total(r => r.cost) : null, pools: fees, by_pool: byPool(rows, fees || 0), net: rows.every(r => r.net != null) ? total(r => r.net) : null, slots: total(r => r.slots), skipped: total(r => r.skipped), peer: rows.every(r => r.peer?.income != null) ? total(r => r.peer.income) : null };
}

/**
 * The epochs that began in a stretch of time, from and to in ms: { rows, monthly, s, guess }, null when none of them is known.
 * The rows are those epochs, and for a long stretch its months, of which only the days inside are counted. guess: some epochs
 * are not known, and the sums stand for them too.
 */
export function stretchOf(d, from, to) {
  const inside = (t) => t != null && t >= from && t < to, rows = d.rows.filter(r => inside(r.t)), exact = rows[0]?.epoch >= UNBROKEN;
  if (!rows.length) return null;
  const next = d.rows.find(r => r.t >= to)?.t ?? null, all = d.starts.map((t, i) => (inside(t) && d.first + i >= d.rows[0].epoch && d.first + i <= d.rows.at(-1).epoch ? t : null)), months = monthsOf(rows, all, d.first, d.first, Infinity);
  const monthly = months.length > 3;
  if (exact) return { rows: monthly ? months : rows, monthly, s: sumOf(rows, next), guess: false };
  const every = (f) => { const v = months.map(f); return v.every(x => x != null) ? v.reduce((a, x) => a + x, 0) : null }, any = (f) => add(months.map(f)), named = new Map(), known = all.filter(t => t != null);
  for (const [k, v] of months.flatMap(m => m.by_pool || [])) named.set(k, (named.get(k) || 0) + v);
  const s = { n: known.length, days: (known.at(-1) - known[0]) / DAY * (known.length > 1 ? known.length / (known.length - 1) : 1) || 1.08, parts: Object.fromEntries(SOURCES.map(([k]) => [k, any(m => m.parts[k])])), income: any(m => m.income) ?? 0, cost: every(m => m.cost), pools: any(m => m.pools), by_pool: named.size && months.every(m => m.by_pool || !(m.pools > 0.004)) ? [...named] : null, net: every(m => m.net), slots: any(m => m.slots), skipped: any(m => m.skipped), peer: every(m => m.peer?.income) };
  return { rows: monthly ? months : rows, monthly, s, guess: known.length > rows.length };
}

/** "+7.9%"; from four times as much on, times are easier to read than per cent. */
const against = (more) => { const v = Math.abs(more); return v < 0.05 ? 'As much' : more >= 300 ? `${more >= 900 ? Math.round(1 + more / 100) : (1 + more / 100).toFixed(1)} times` : `${more > 0 ? '+' : '-'}${v >= 10 ? Math.round(v) : v.toFixed(1)}%`; };
const sizeText = (b) => { const k = (v) => (v >= 1e6 ? `${v / 1e6}M` : `${v / 1000}K`); return !b ? '' : b.to_sol == null ? `over ${k(b.from_sol)} SOL` : b.from_sol ? `${k(b.from_sol)} to ${k(b.to_sol)} SOL` : `under ${k(b.to_sol)} SOL`; };
/** What the equals of a validator have in common, in words: as much stake, and a commission too or none either. peer of an epoch. */
const equals = (peer) => `${sizeText(peer.size)}${peer.same ? ` and ${peer.same === 'free' ? 'no' : 'a'} commission` : ''}`;
const monthName = (t) => `${new Date(t).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })} ${new Date(t).getUTCFullYear()}`;
const link = (l, text) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${text}</a>`;
/** The picture of each of SOURCES, drawn in its colour. */
const PICTURE = { commission: 'commission', blocks: 'blocks', tips: 'tips', past: 'past', bam: 'gift' };
/** One fact in a tile: a picture or a figure, what it is and, smaller, about what; the rest is in the tooltip. */
const tile = (mark, main, small, { tip = '', cls = '' } = {}) => `<div class="in-tile${cls}"${tip ? ` data-tip="${esc(tip)}"` : ''}>${mark}<p><b>${main}</b><small>${small}</small></p></div>`;
/** How it stands against its equals: income and that of the middle one of them. */
function vsHtml(income, middle, peer) {
  if (!income || !middle || !peer?.size) return '';
  const more = (100 * (income - middle)) / middle, even = Math.abs(more) < 0.05, times = more >= 300;
  return tile(`<strong>${against(more)}</strong>`, `${even || times ? `${times ? 'as much ' : ''}as` : 'against'} the middle one of its equals`, `${peer.of ? `${fmt(peer.of)} with ` : ''}${equals(peer)}`, { tip: `The middle one: ${sol(middle)} SOL`, cls: ` is-wide in-vs${even ? '' : more > 0 ? ' is-up' : ' is-down'}` });
}
/** What has been taken off before the sum that is left. */
const paidOf = (s) => (s.pools > 0.004 ? 'the tickets and the fees of pools' : 'the tickets');
/** Why this server is here and what its price rests on, for the tooltip of its row. */
function serverTip(row, servers) {
  const price = row.own ? 'The price is yours' : row.key === 'main' && servers.list ? `The price list of ${servers.list.provider}: $${fmt(servers.list.usd)} a month` : 'The price is a guess';
  const why = row.no || !row.place ? '' : row.key === 'testnet' ? 'The program of the Foundation asks for a node on testnet' : row.key === 'main' ? '' : servers.second?.kind === 'by_turns' ? 'It works on both by turns' : `Since May 2026 it went there ${plural(servers.second.times, 'time')}, so this is probably its spare server`;
  return [why, price].filter(Boolean).join('\n');
}
const priceHint = (servers) => (servers.own || servers.no ? `What you put in stays in this browser. <button type="button" class="in-forget">Forget it</button>` : 'The prices are a guess. Put in what you really pay: it stays in this browser.');
/** The shade of a cost: one orange, from strong to pale. */
const SHADE = { tickets: 100, pools: 76, main: 58, spare: 44, testnet: 32 }, shade = (key) => `color-mix(in srgb, var(--status-warning) ${SHADE[key]}%, var(--bg-card))`, LEFT = 'color-mix(in srgb, var(--status-good) 55%, var(--bg-card))';
const VIEWS = [['10', '10 epochs'], ['30', '30 epochs'], ['all', ''], ['months', 'By month']];
const iso = (t) => new Date(t).toISOString().slice(0, 10), monthOf = (y, m) => [Date.UTC(y, m, 1), Date.UTC(y, m + 1, 1)], yearOf = (y) => [Date.UTC(y, 0, 1), Date.UTC(y + 1, 0, 1)];
/** A stretch of days in words: a whole month or a whole year by its name, else its first and its last day. */
export function spanText([from, to]) {
  const a = new Date(from), z = new Date(to - DAY), y = a.getUTCFullYear(), is = ([p, q]) => p === from && q === to;
  if (is(yearOf(y))) return String(y);
  if (is(monthOf(y, a.getUTCMonth()))) return monthName(from);
  const day = (d, year) => `${d.getUTCDate()} ${d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}${year ? ` ${d.getUTCFullYear()}` : ''}`;
  return iso(from) === iso(z) ? day(a, true) : `${day(a, y !== z.getUTCFullYear())} to ${day(z, true)}`;
}
/** The rows of the card as a table for a spreadsheet: what came in by source, what was paid, what was left. */
export function incomeCsv(rows, monthly) {
  const names = [...new Set(rows.flatMap(r => (monthly ? r.by_pool : byPool([r], r.pools || 0)) || []).map(([n]) => n))], n = (v) => (v == null ? '' : String(Math.round(v * 1e6) / 1e6));
  const head = [...(monthly ? ['month', 'epochs', 'estimated'] : ['epoch', 'began']), ...SOURCES.map(([k]) => `${k}_sol`), 'came_in_sol', 'tickets_sol', 'pool_fees_sol', ...names.map(x => `fees_${x.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_sol`), 'left_sol'];
  const line = (r) => { const by = new Map((monthly ? r.by_pool : byPool([r], r.pools || 0)) || []); return [...(monthly ? [r.month, r.epochs, r.guess ? 'yes' : 'no'] : [r.epoch, new Date(r.t).toISOString().slice(0, 16) + 'Z']), ...SOURCES.map(([k]) => n(r.parts[k])), n(r.income), n(r.cost), n(r.pools), ...names.map(x => n(by.get(x) ?? 0)), n(r.net)]; };
  return `${[head, ...rows.map(line)].map(x => x.join(',')).join('\n')}\n`;
}

/** Money that waits for the identity that the validator had before: former { identity: how much } of the record (analyzer 3.37.0). */
const formerSum = (x) => Object.values(x?.former || {}).reduce((a, v) => a + (Number(v) || 0), 0);
const formerName = (x) => Object.keys(x?.former || {}).map(k => `${k.slice(0, 4)}...${k.slice(-4)}`).join(' and ');

/** Fills the card; false while there is nothing to show. */
export async function renderIncome(el, record, summary) {
  const d = await fetchIncome(record.vote_account, record.commission);
  if (!d || d.rows.length < 3) return false;
  const near = d.rows.filter(r => r.epoch >= UNBROKEN), price = priceOf(summary), usd = (v) => (price ? usdText(v * price.value) : ''), views = VIEWS.filter(([k]) => (k === 'months' ? d.months.length > 1 : k === 'all' ? near.length > 30 : k === '30' ? near.length > 10 : near.length));
  const card = el.closest('.v-card') || el, seg = card.querySelector('.in-seg'), part = (s) => el.querySelector(s);
  let view = views.some(([k]) => k === '30') ? '30' : views[0][0], chart = null, span = null, seen = { rows: [], monthly: false };
  seg.innerHTML = views.map(([k, name]) => `<button type="button" data-v="${k}" aria-pressed="${k === view}">${name || plural(near.length, 'epoch')}</button>`).join('') + `<button type="button" class="in-own" data-v="own" aria-pressed="false" aria-expanded="false" aria-label="Own dates" data-tip="Own dates">${icon('age', 15)}<span></span></button>`;
  // own dates: two fields and the times that are asked for most
  const firstDay = iso(d.rows[0].t), today = new Date(), picks = [0, 1, 2].map(k => monthOf(today.getUTCFullYear(), today.getUTCMonth() - k)).concat([0, 1].map(k => yearOf(today.getUTCFullYear() - k))).filter(([, to]) => to > d.rows[0].t);
  card.querySelector('.in-dates')?.remove();
  seg.insertAdjacentHTML('afterend', `<div class="in-dates" role="group" aria-label="Own dates" hidden><label>From <input type="date" min="${firstDay}" max="${iso(Date.now())}" /></label><label>to <input type="date" min="${firstDay}" max="${iso(Date.now())}" /></label><p class="in-picks">${picks.map(([a, z]) => `<button type="button" data-from="${a}" data-to="${z}">${z - a > 40 * DAY ? new Date(a).getUTCFullYear() : monthName(a).replace(/ \d+$/, '')}</button>`).join('')}</p><p class="in-none" role="status"></p></div>`);
  const pop = card.querySelector('.in-dates'), fields = [...pop.querySelectorAll('input')], ownButton = seg.querySelector('.in-own');
  el.innerHTML = `<div class="in-three donut-block"><section class="in-came"></section><div class="in-mid"><div class="donut-svg in-ring"></div><p class="in-when"></p></div><section class="in-paid"></section></div><div class="in-claims"></div>
    <div class="in-chart"></div><div class="in-foot"><ul class="in-key"></ul><span class="in-tools"><button type="button" class="in-csv">Save as CSV</button><details class="in-how"><summary>How it is counted</summary><p class="h-note in-note"></p></details></span></div>`;
  const all = record.commission >= 90 ? tile(icon('commission', 20), `Its commission is ${fmt(record.commission)}%`, 'what it pays on to its stakers is not seen from outside', { cls: ' is-wide' }) : '';
  // the last day comes from the chain (bam_subsidy, analyzer 3.30.0)
  const end = Date.parse(record.bam_subsidy?.claim_until), till = end ? new Date(end).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '';
  const bamOld = formerSum(record.bam_subsidy), waits = d.bam?.unclaimed?.length ? add(d.bam.unclaimed.map(x => x[1])) : 0;
  const bam = waits > 0.004 ? `<p class="in-claim"><b>${sol(waits)} SOL</b> of the subsidy waits to be claimed, for ${d.bam.unclaimed.length === 1 ? `epoch ${d.bam.unclaimed[0][0]}` : `${plural(d.bam.unclaimed.length, 'epoch')} from ${d.bam.unclaimed[0][0]} on`}. ${till ? `The oldest part can be claimed until ${till}; after that it goes back to Jito.` : `What is not claimed within ${d.meta.claim_epochs || 20} epochs goes back.`}${bamOld > 0.004 ? ` ${sol(bamOld)} JitoSOL of it was paid to its former identity, ${esc(formerName(record.bam_subsidy))}: only the key of that one can claim it.` : ''}</p>` : '';

  const dz = d.doublezero, dzOld = formerSum(record.doublezero_pay), paid = dz?.months || [], dzText = paid.length ? tile(icon('link', 20), `${usdText(paid.at(-1).usd)} in ${monthName(Date.parse(`${paid.at(-1).month}-01`)).replace(/ \d+$/, '')}`, 'DoubleZero, not added', { tip: `DoubleZero pays once a month, in dollars${paid.length > 1 ? `: ${usdText(paid.reduce((a, m) => a + m.usd, 0))} since ${monthName(Date.parse(`${paid[0].month}-01`))}` : ''}. It is not counted here` }) : '';
  // money that waits for somebody stands across the whole card, whatever time is chosen
  part('.in-claims').innerHTML = `${bam}${!dz ? '' : `${dzOld >= 0.5 ? `<p class="in-claim"><b>${usdText(dzOld)}</b> of DoubleZero waits for its former identity, ${esc(formerName(record.doublezero_pay))}. Only the key of that one can say where to pay it.</p>` : ''}${dz.waits - dzOld >= 0.5 && !dz.address ? `<p class="in-claim"><b>${usdText(dz.waits - dzOld)}</b> of DoubleZero waits: the validator has not said where to pay it.</p>` : ''}`}`;

  const field = (c) => `<label><span>$</span><input class="in-price" data-k="${c.key}" type="text" inputmode="numeric" size="5" maxlength="7" autocomplete="off" placeholder="0" value="${c.usd || ''}" aria-label="${c.name}, dollars a month" /><span>/mo</span></label>`;
  /** Where a server stands; and beside its name the way to say that it is another one, or to take that back. */
  const stands = (c) => (c.no ? (c.key === 'main' ? 'another host' : 'not counted') : c.place ? `${esc(c.place.provider)}${c.place.city ? `, ${esc(c.place.city)}` : ''}` : c.key === 'spare' ? 'if there is one' : '');
  const notMine = (c) => (c.no ? `<button type="button" class="in-not is-back" data-k="${c.key}" aria-label="${c.name}: undo">undo</button>` : c.place ? `<button type="button" class="in-not" data-k="${c.key}" aria-label="${c.name}: this one is not mine">not mine</button>` : '');

  /** What came in on the left, what was paid for it on the right, both as rings of one scale around what is left. s: a sum of epochs or a month; months: how much of a month it is; facts: what else there is to say. */
  function statement(s, months, when, ticket, facts) {
    const servers = serversOf(record), counted = price && s.net != null, solOf = (v) => (v * months) / price.value, came = SOURCES.filter(([k]) => s.parts[k] > 0.004 || (k === 'commission' && s.parts[k] != null)), of = shares(came.map(([k]) => s.parts[k]));
    const costs = s.net == null ? [] : [{ key: 'tickets', of: 'tickets', name: 'Tickets', note: ticket ? `${ticket} SOL an epoch` : '', v: s.cost, mark: icon('ticket', 18) }, ...(s.by_pool || (s.pools > 0.004 ? [['stake pools', s.pools]] : [])).filter(([, v]) => v > 0.004).map(([name, v], i) => ({ key: `pool${i}`, of: 'pools', name: `Fees of ${name}`, note: 'its part of what its stake brings', v, mark: MARKS[name] ? `<img src="/pools/${MARKS[name]}" alt="" width="22" height="22" loading="lazy">` : '' })),
      ...(counted ? servers.rows.map(r => ({ ...r, of: r.key, v: solOf(r.usd), price: true, tip: serverTip(r, servers), mark: r.place && !r.no ? providerMark(r.place.provider, summary) : icon('validator', 18) })) : [])];
    const out = add(costs.map(c => c.v)) || 0, left = s.income - out, sure = !counted || servers.rows[0].own, good = left >= 0, figure = s.net == null ? sol(s.income) : signed(left);
    part('.in-ring').className = `donut-svg in-ring${s.net == null || !sure ? '' : good ? ' is-good' : ' is-bad'}${figure.length > 6 ? ' is-long' : ''}`;
    part('.in-ring').innerHTML = renderRings([came.map(([key, label, color]) => ({ key, label, value: s.parts[key] || 0, color, text: `${sol(s.parts[key])} SOL` })), ...(costs.length ? [[...costs.map(c => ({ key: c.key, label: c.name, value: c.v, color: shade(c.of), text: `${sol(c.v)} SOL` })), { key: 'left', label: 'Left', value: Math.max(0, left), color: LEFT, text: `${sol(Math.max(0, left))} SOL` }]] : [])], { mid: [figure, `SOL ${s.net == null ? 'came in' : counted ? 'left in hand' : 'left'}${price ? `, ${usd(s.net == null ? s.income : left)}` : ''}`] });
    part('.in-when').innerHTML = `${when}${s.net == null || counted ? '' : `, after ${paidOf(s)}`}${sure ? '' : '<span>if its servers cost what stands here</span>'}`;
    part('.in-came').innerHTML = `<h3>Came in<b>${sol(s.income)} SOL</b></h3>
      <ul class="in-parts">${came.map(([k, name, color], i) => `<li data-ring="${k}"><span class="in-src" style="--c:${color}">${icon(PICTURE[k], 15)}</span><span>${name}</span><small>${of.some(Boolean) ? `${of[i] || (s.parts[k] > 0 ? '<1' : 0)}%` : ''}</small><b>${sol(s.parts[k])}</b></li>`).join('')}</ul><div class="in-facts">${facts}</div>`;
    part('.in-paid').innerHTML = !costs.length ? `<h3>Paid<b>not known</b></h3><p class="in-hint">What a validator pays for its votes is on record since Alpenglow, ${monthName(d.rows.find(r => r.cost != null)?.t ?? Date.UTC(2026, 9, 1))}. For days before it only what came in is known.</p>` : `<h3>Paid<b>${sol(out)} SOL</b></h3>
      <ul class="in-parts is-paid">${costs.map(c => `<li data-ring="${c.key}"${c.no ? ' class="is-no"' : ''}><i style="background:${shade(c.of)}"></i><span class="in-mark"${c.tip ? ` data-tip="${esc(c.tip)}"` : ''}>${c.mark}</span><span>${c.tip ? `<span data-tip="${esc(c.tip)}">${c.name}</span>` : c.name}${c.price ? ` ${notMine(c)}<em>${stands(c)}</em>` : `<em>${c.note}</em>`}</span>${c.price ? field(c) : ''}<b>${c.v > 0.004 ? `-${sol(c.v)}` : '0'}</b></li>`).join('')}</ul>${counted ? `<p class="in-hint">${priceHint(servers)}</p>` : ''}`;
    return counted ? servers : null;
  }
  function draw() {
    chart?.destroy();
    part('.in-chart').replaceChildren();
    const own = view === 'own' ? stretchOf(d, ...span) : null, monthly = view === 'months' || !!own?.monthly, rows = own ? own.rows : monthly ? d.months : view === 'all' ? near : near.slice(-Number(view)), s = own ? own.s : monthly ? null : sumOf(rows);
    const ticket = near.at(-1)?.cost, last = own ? (new Set(rows.map(r => r.peer?.same ?? '')).size === 1 ? rows.at(-1).peer : null) : near.at(-1)?.peer;
    seen = { rows, monthly }; el.shared = { d, shown: s && { rows, s, monthly, span: own ? span : null, guess: !!own?.guess } };
    let each = null;
    if (view === 'months') {
      const whole = rows.filter(r => !r.open), now = whole.at(-1), best = whole.reduce((a, r) => (r.income > a.income ? r : a), whole[0]);
      statement(now, 1, `in ${monthName(now.t)}`, null, `${vsHtml(now.income, now.peer.income, now.peer)}${best && best !== now ? tile(icon('change', 20), `${sol(best.income)} SOL`, `the most, in ${new Date(best.t).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}`) : ''}${dzText}`);
    } else {
      const servers = statement(s, s.days / MONTH, `in ${plural(s.n, 'epoch')}, ${own ? spanText(span) : `about ${plural(Math.round(s.days), 'day')}`}`, ticket, `${vsHtml(s.income, s.peer, last)}
        ${s.slots ? tile(icon('slot', 20), `${own?.guess ? 'About ' : ''}${plural(Math.round(s.slots), 'slot')}`, `as leader, ${s.skipped >= 0.5 ? `${fmt(Math.round(s.skipped))} skipped` : 'none skipped'}`) : ''}${dzText}${all}`);
      if (servers && !monthly) each = ((servers.usd / MONTH) * (s.days / s.n)) / price.value;
    }
    const told = SOURCES.filter(([k]) => rows.some(r => r.parts[k] > 0)), from = rows.findIndex(r => r.cost != null);
    const narrow = el.clientWidth < 520, every = Math.max(1, Math.ceil(rows.length / (narrow ? 4 : 8))), month = (r) => new Date(r.t).getUTCMonth();
    // by month: every January with its year and the months between at even steps; by epoch: counted back from the last one
    const ticks = monthly ? rows.map((r, i) => [i, month(r) ? monthText(r.t) : String(new Date(r.t).getUTCFullYear())]).filter(([i]) => month(rows[i]) % (rows.length <= 8 ? 1 : narrow ? 6 : 3) === 0)
      : rows.map((r, i) => [i, dayText(r.t, r.t)]).filter(([i], k) => (rows.length - 1 - k) % every === 0);
    const alike = monthly ? rows.findIndex(r => r.peer?.same) : 0;
    const known = monthly && told.some(([k]) => k === 'commission') ? rows.findIndex(r => r.parts.commission != null) : 0;
    part('.in-key').innerHTML = `${rows.some(r => r.peer?.income != null) ? `<li class="is-mark"><i></i>the middle one of its equals${alike > 0 ? `, before ${monthName(rows[alike].t)} of all with as much stake` : ''}</li>` : ''}${monthly || !ticket ? '' : `<li class="is-ticket"><i></i>the ticket, ${ticket} SOL</li>${each == null ? '' : `<li class="is-server"><i></i>the ticket and the servers, ${solText(ticket + each)} SOL</li>`}`}`;
    part('.in-note').innerHTML = `${last?.size ? `Its equals are ${last.of ? `${fmt(last.of)} ` : ''}validators with ${equals(last)}: with other stake or another commission a validator earns in another way. ` : ''}${monthly && d.rows[0].epoch < d.alpenglow ? `Until Alpenglow (epoch ${d.alpenglow}, October 2026) the chain did not write down the commission on staking rewards and the price of the votes, so there the columns lack both. ` : ''}${own ? (own.guess ? 'Before 7 November 2026 every fourth epoch is known, and the sums are counted from those. ' : '') : monthly && rows.some(r => r.guess) ? 'Before 7 November 2026 every fourth epoch is known, and a month is counted from those. ' : ''}Blocks are counted by Trillium, the subsidy by Jito. ${d.rows.some(r => r.pools != null) ? 'The fees of stake pools are read from their own bills. ' : ''}A server for mainnet is ${SERVER_PRICES.map(l => link(l, `$${fmt(l.usd)} at ${esc(l.provider)}`)).join(' and ')}, by their price lists. Not counted: private deals, what the operator gives back to its stakers${d.rows.some(r => r.pools != null) ? '' : ' or pays for stake'}, its work and taxes: <a href="/validator-earnings/#costs">what a validator pays for</a>.${price ? ` Dollars at the price of now, $${price.value.toFixed(2)} by ${esc(price.source)}.` : ''} <a rel="nofollow" href="/validator-earnings/?id=${encodeURIComponent(record.vote_account)}">What an epoch brings with other stake and commission</a>`;
    chart = columnChart(part('.in-chart'), {
      cols: rows.map(r => ({ parts: told.map(([k]) => r.parts[k]), mark: r.peer?.income ?? null, faint: monthly && r.open })), series: told.map(([, name, color]) => ({ name, color })), fmt: (v) => String(Number(v.toFixed(2))), title: `What came in, SOL by ${monthly ? 'month' : 'epoch'}`, height: el.clientWidth < 700 ? 220 : roomFor(card, [part('.in-chart')], { min: 130, max: 300 }), xticks: ticks,
      level: monthly || !ticket ? null : [{ v: ticket, from: Math.max(0, from) }, each == null ? null : { v: ticket + each, from: Math.max(0, from), strong: true }], since: known > 0 ? { i: known, text: narrow ? 'with commission' : 'from here on with the commission on rewards' } : null,
      when: (i) => (monthly ? `${monthName(rows[i].t)}${rows[i].open ? ', so far' : ''}, ${plural(rows[i].epochs, 'epoch')}` : `${dayText(rows[i].t, 0)}, epoch ${rows[i].epoch}`),
      rows: (i) => {
        const r = rows[i];
        return [{ name: 'Came in', text: `${sol(r.income)} SOL`, strong: true }, ...told.filter(([k]) => r.parts[k] !== 0).map(([k, name, color]) => ({ name: k === 'past' && r.past?.length ? `Past the blocks: ${r.past.map(x => x[0]).join(', ')}` : name, text: r.parts[k] == null ? 'not known' : sol(r.parts[k]), color })),
          ...(!monthly && r.parts.blocks === 0 && r.slots > r.skipped ? [{ name: 'Its blocks brought no fees', text: '', muted: true }] : []),
          ...(r.cost != null ? [{ name: monthly ? 'Tickets' : 'The ticket', text: `-${sol(r.cost)}`, muted: true }, ...(r.pools > 0 ? ((monthly ? r.by_pool : byPool([r], r.pools)) || [['stake pools', r.pools]]).map(([name, v]) => ({ name: `Fees of ${name}`, text: `-${sol(v)}`, muted: true })) : []), ...(r.net != null ? [{ name: 'Left', text: `${signed(r.net)} SOL`, strong: true }, ...(each == null ? [] : [{ name: 'In hand', text: `${signed(r.net - each)} SOL` }])] : [])] : []),
          ...(monthly && paid.some(m => m.month === r.month) ? [{ name: 'DoubleZero, apart', text: usdText(paid.find(m => m.month === r.month).usd) }] : []),
          ...(r.peer?.income != null ? [{ name: `The middle one ${r.peer.same ? 'of its equals' : 'with as much stake'}`, text: sol(r.peer.income), color: 'var(--text-primary)' }] : []), ...(r.slots != null ? [{ name: 'Leader slots', text: `${fmt(Math.round(r.slots))}${r.skipped ? `, ${fmt(Math.round(r.skipped))} skipped` : ''}`, muted: true }] : [])];
      },
    });
  }
  const open = (yes) => { pop.hidden = !yes; ownButton.setAttribute('aria-expanded', String(yes)); };
  function choose(v) {
    view = v; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === v)));
    ownButton.lastElementChild.textContent = v === 'own' ? spanText(span) : ''; pop.querySelectorAll('.in-picks button').forEach(b => b.setAttribute('aria-pressed', String(v === 'own' && +b.dataset.from === span[0] && +b.dataset.to === span[1])));
    draw();
  }
  /** Days that somebody has put in: they are taken when an epoch began in them. */
  function take(from, to) {
    const none = !(to > from) ? 'The last day comes before the first one' : stretchOf(d, from, to) ? '' : 'No epoch that is known began in these days';
    pop.querySelector('.in-none').textContent = none;
    if (!none) { span = [from, to]; choose('own'); }
  }
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b === ownButton) { open(pop.hidden); if (!pop.hidden) fields[0].focus(); return; } open(false); choose(b.dataset.v); });
  pop.addEventListener('change', () => { const [a, z] = fields.map(f => Date.parse(f.value)); if (a && z) take(a, z + DAY); });
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-from]'); if (!b) return; const a = +b.dataset.from, z = +b.dataset.to; fields[0].value = iso(Math.max(a, Date.parse(firstDay))); fields[1].value = iso(Math.min(z - DAY, Date.now())); take(a, z); });
  pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); ownButton.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && e.target instanceof Element && !pop.contains(e.target) && !ownButton.contains(e.target)) open(false); });
  part('.in-csv').addEventListener('click', () => {
    const a = document.createElement('a'), ends = seen.monthly ? [seen.rows[0].month, seen.rows.at(-1).month] : [seen.rows[0].epoch, seen.rows.at(-1).epoch];
    a.href = URL.createObjectURL(new Blob([incomeCsv(seen.rows, seen.monthly)], { type: 'text/csv' })); a.download = `${nameOf(record).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'validator'}-income-${ends.join('-to-')}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  el.addEventListener('input', (e) => {
    if (!e.target.matches('.in-price')) return;
    const v = Number(e.target.value.replace(/[^\d.]/g, '')), at = e.target.selectionStart, k = e.target.dataset.k;
    if (!/\d/.test(e.target.value) || !(v <= 1e6)) return;
    keepServer(record.vote_account, k, Math.round(v)); draw();
    const again = el.querySelector(`.in-price[data-k="${k}"]`); again?.focus({ preventScroll: true }); again?.setSelectionRange(Math.min(at, again.value.length), Math.min(at, again.value.length));
  });
  // an empty field is the wish to have the first number back
  el.addEventListener('change', (e) => { if (e.target.matches('.in-price') && !/\d/.test(e.target.value)) { keepServer(record.vote_account, e.target.dataset.k, null); draw(); } });
  el.addEventListener('click', (e) => {
    if (e.target.closest('.in-forget')) { keepServer(record.vote_account, null, null); draw(); el.querySelector('.in-price')?.focus({ preventScroll: true }); return; }
    const b = e.target.closest('.in-not');
    if (!b) return;
    // a guess of ours that an operator says is wrong is worth knowing: which of the servers and where it stands, nothing else
    const k = b.dataset.k, back = b.classList.contains('is-back'), row = serversOf(record).rows.find(x => x.key === k);
    if (!back) count('Not my server', { server: k, host: [row?.place?.provider, row?.place?.city].filter(Boolean).join(', ') || 'not known' });
    denyServer(record.vote_account, k, !back); draw();
    el.querySelector(`.in-not[data-k="${k}"]`)?.focus({ preventScroll: true });
  });
  onTaller(draw);
  draw();
  return true;
}

/** Rings around one middle in a picture, from the outside in: lists of [value, color, alpha]; whole = the sum that makes the turn. */
function ringsOn(p, cx, cy, r, wide, gap, rings, whole) {
  const { ctx } = p, full = 2 * Math.PI, arc = (radius, a, b, color, alpha) => { ctx.globalAlpha = alpha; ctx.strokeStyle = p.color(color); ctx.beginPath(); ctx.arc(cx, cy, radius, a - full / 4, b - full / 4); ctx.stroke(); };
  ctx.save(); ctx.lineWidth = wide;
  rings.forEach((list, k) => {
    const radius = r - wide / 2 - k * (wide + gap), cut = 3 / radius, shown = list.filter(([v]) => v / whole > 0.002);
    let at = 0;
    arc(radius, 0, full, 'border', 1);
    for (const [v, color, alpha = 1] of shown) { const part = (full * v) / whole, one = shown.length === 1 && v / whole > 0.999; arc(radius, at + (one ? 0 : cut / 2), Math.max(at + part - (one ? 0 : cut / 2), at + cut / 2 + 0.01), color, alpha); at += part; }
  });
  ctx.restore();
}

/** "in November 2026", "from 5 Dec to 20 Dec 2026", "on 20 Dec 2026" */
const inSpan = (span) => { const t = spanText(span); return `${/ to /.test(t) ? 'from' : /^\d{1,2} /.test(t) ? 'on' : 'in'} ${t}`; };
/** The time that the card shows, as a picture for openShare(), for its months the last 30 epochs: what came in and what was paid as rings with their lists, the columns below. The servers stay out: their prices are a guess, or the operator's own. */
export function incomePicture(el, record) {
  const { d, shown } = el.shared, near = d.rows.filter(r => r.epoch >= UNBROKEN).slice(-30), { rows, s, monthly, span, guess } = shown || { rows: near, s: sumOf(near), monthly: false, span: null }, told = SOURCES.filter(([k]) => s.parts[k] > 0.004), name = nameOf(record), days = plural(Math.round(s.days), 'day'), color = (c) => c.replace(/^var\(--(.*)\)$/, '$1');
  const taken = s.net == null ? 0 : s.income - s.net, peer = rows.at(-1).peer, more = s.peer && s.income ? (100 * (s.income - s.peer)) / s.peer : null, price = monthly ? null : rows.at(-1).cost, day = (r) => (monthly ? monthName(r.t) : dayText(r.t, 0));
  const costs = s.net == null ? [] : [['Tickets', s.cost, SHADE.tickets], ...(s.by_pool || (s.pools > 0.004 ? [['stake pools', s.pools]] : [])).filter(([, v]) => v > 0.004).map(([n, v]) => [`Fees of ${n}`, v, SHADE.pools])];
  return {
    record, subtitle: span ? `What it earned ${inSpan(span)}, ${plural(s.n, 'epoch')}` : `What it earned in ${plural(s.n, 'epoch')}, ${rows[0].epoch} to ${rows.at(-1).epoch}, about ${days}`,
    footer: guess ? 'Blocks by Trillium, BAM by Jito, the rest from the chain. No servers; before 7 Nov 2026 by every fourth epoch' : 'Blocks by Trillium, the BAM subsidy by Jito, the rest from the chain. The servers are not counted',
    text: `${name} earned ${sol(s.income)} SOL ${span ? inSpan(span) : `in ${plural(s.n, 'epoch')}, about ${days}`}${taken ? `. ${sol(taken)} SOL of it went to ${paidOf(s)}` : ''}.`,
    draw(p, { w, h, pad }) {
      const list = (x, wide, head, sum, items) => {
        p.text(head, x, 204, { size: 23, weight: 600 }); p.text(sum, x + wide, 204, { size: 23, weight: 700, face: 'mono', align: 'right' });
        p.line([[x, 218], [x + wide, 218]], 1, 'border');
        items.forEach(([label, v, c, alpha = 1], i) => { const y = 250 + i * 33; p.box(x, y - 14, 15, 15, 4, c, alpha); p.text(label, x + 27, y, { size: 20, fill: 'text-secondary', max: wide - 120 }); p.text(v, x + wide, y, { size: 20, face: 'mono', weight: 600, align: 'right' }); });
        return 250 + items.length * 33;
      };
      const side = 368, right = w - pad - side, whole = Math.max(s.income, taken) || 1;
      list(pad, side, 'Came in', `${sol(s.income)} SOL`, told.map(([k, long, c]) => [long, sol(s.parts[k]), color(c)]));
      ringsOn(p, w / 2, 292, 118, 21, 5, [told.map(([k, , c]) => [s.parts[k], color(c)]), ...(costs.length ? [[...costs.map(([, v, a]) => [v, 'status-warning', a / 100]), [Math.max(0, s.net), 'status-good', 0.55]]] : [])], whole);
      const figure = costs.length ? signed(s.net) : sol(s.income);
      p.text(figure, w / 2, 293, { size: figure.length > 6 ? 30 : 38, weight: 700, face: 'display', align: 'center' });
      p.text(costs.length ? 'SOL left' : 'SOL came in', w / 2, 318, { size: 17, fill: 'text-secondary', align: 'center' });
      let y = costs.length ? list(right, side, 'Paid', `${sol(taken)} SOL`, costs.map(([n, v, a]) => [n, `-${sol(v)}`, 'status-warning', a / 100])) + 16 : 204;
      if (more != null && peer?.size) {
        const up = Math.abs(more) < 0.05 ? 'text-primary' : more > 0 ? 'status-good' : 'status-critical';
        p.box(right, y - 6, side, 78, 12, up, 0.12);
        const wide = p.text(against(more), right + 18, y + 45, { size: 32, weight: 700, face: 'mono', fill: up });
        p.text(`${Math.abs(more) < 0.05 || more >= 300 ? `${more >= 300 ? 'as much ' : ''}as the middle one of` : 'against the middle one of'}`, right + wide + 36, y + 17, { size: 16, fill: 'text-secondary', max: side - wide - 48 });
        p.text(`${peer.of ? fmt(peer.of) : 'its'} equals: ${sizeText(peer.size)}`, right + wide + 36, y + 38, { size: 16, fill: 'text-secondary', max: side - wide - 48 });
        if (peer.same) p.text(`and ${peer.same === 'free' ? 'no' : 'a'} commission`, right + wide + 36, y + 59, { size: 16, fill: 'text-secondary' });
      }
      const x0 = pad, y0 = 432, wide = w - 2 * pad, high = 132, top = Math.max(...rows.map(r => Math.max(r.income, r.peer?.income || 0))) || 1, slot = wide / rows.length, bar = Math.max(4, slot - 6), Y = (v) => y0 + high * (1 - v / top);
      p.line([[x0, Y(0)], [x0 + wide, Y(0)]], 1, 'border');
      rows.forEach((r, i) => { let low = 0; for (const [k, , c] of told) { const v = r.parts[k] || 0; if (v > 0) { p.box(x0 + slot * i + (slot - bar) / 2, Y(low + v), bar, Math.max(1, Y(low) - Y(low + v) - 1), 2, color(c)); low += v; } } if (r.peer?.income != null) p.line([[x0 + slot * i + 1, Y(r.peer.income)], [x0 + slot * (i + 1) - 1, Y(r.peer.income)]], 3, 'text-primary'); });
      const dashed = (pts, by) => { p.ctx.save(); p.ctx.setLineDash(by); p.line(pts, 2, 'text-secondary'); p.ctx.restore(); }, ticket = price && price < top, at = y0 + high + 31;
      if (ticket) dashed([[x0, Y(price)], [x0 + wide, Y(price)]], [8, 7]);
      p.text(day(rows[0]), x0, at, { size: 17, fill: 'text-muted' }); p.text(day(rows.at(-1)), x0 + wide, at, { size: 17, fill: 'text-muted', align: 'right' });
      let x = w / 2 - (ticket ? 260 : 130);
      if (rows.some(r => r.peer?.income != null)) { p.line([[x, at - 6], [x + 26, at - 6]], 3, 'text-primary'); x += 36 + p.text('the middle one of its equals', x + 36, at, { size: 17, fill: 'text-secondary' }) + 34; }
      if (ticket) { dashed([[x, at - 6], [x + 26, at - 6]], [7, 5]); p.text(`the ticket, ${price} SOL`, x + 36, at, { size: 17, fill: 'text-secondary' }); }
    },
  };
}
