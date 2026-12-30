/**
 * A ring over its list, one card of a row (.rc-row): the groups of a distribution, the largest first, all the others as one.
 * The homepage draws its decentralization metrics (spread.js) and the nodes that are not validators (nodes.js) with it.
 */
import { halfOf, PIE_PALETTE, renderDonut } from './charts.js';
import { fmt } from './formatters.js';
import { placeMark } from './places.js';
import { esc } from './ui.js';

export const OTHERS = 'color-mix(in srgb, var(--text-muted) 30%, transparent)';
export const share = (v) => (v >= 9.95 ? `${Math.round(v)}%` : v >= 0.05 ? `${v.toFixed(1)}%` : '<0.1%');

/**
 * What a ring and its list are drawn from: groups = { key: value } with keys of `dim` (provider, country, city), the first
 * `most` of them and the rest together. whole: the sum that makes 100 per cent, when some of it is in no group.
 * Returns { count, half, items: [{ key, label, value, pct, color, mark, href }] }.
 */
export function ringItems(groups, dim, { most = 6, whole = 0, many = 'more', summary = null, cluster = '', links = true } = {}) {
  const all = Object.entries(groups || {}).filter(([k, v]) => v > 0 && k !== '??' && k !== 'Unknown').sort((a, b) => b[1] - a[1]);
  const sum = Math.max(whole, all.reduce((s, [, v]) => s + v, 0)) || 1, top = all.slice(0, most), rest = sum - top.reduce((s, [, v]) => s + v, 0);
  const items = top.map(([key, value], i) => { const p = placeMark(dim, key, { summary, cluster }); return { key, label: p.label, value, pct: (100 * value) / sum, color: PIE_PALETTE[i], mark: p.marker, href: links ? p.href : null }; });
  if (rest / sum > 0.0005) items.push({ key: 'others', label: all.length > top.length ? `${fmt(all.length - top.length)} ${many}` : 'not known', value: rest, pct: (100 * rest) / sum, color: OTHERS, mark: '', href: null });
  return { count: all.length, half: halfOf(all.map(([, v]) => v)), items };
}

/** rows: how many of the items the list shows, all others are only on the ring; note of an item: a second figure before its share. lines: what stands outside the ring, see renderDonut. */
export function ringCard({ title, count = '', items, mid, lines = [], says = '', rows = items.length, text = (it) => share(it.pct), after = '', foot = '' }) {
  const ring = renderDonut(items.map(it => ({ ...it, text: text(it), title: it.title ?? `${it.label}: ${text(it)}` })), { size: 190, ringR: 76, innerR: 55, mid, lines }).svg;
  return `<article class="rc donut-block"><h3>${esc(title)}<span>${typeof count === 'number' ? fmt(count) : esc(count)}</span></h3><div class="donut-svg">${ring}</div>${says ? `<p class="rc-says">${says}</p>` : ''}
    <ul>${items.slice(0, rows).map(it => `<li data-ring="${esc(it.key)}"><i style="background:${it.color}"></i>${it.href ? `<a href="${esc(it.href)}">${it.mark || ''}<span>${esc(it.label)}</span></a>` : `<div>${it.mark || ''}<span>${esc(it.label)}</span></div>`}<b>${it.note ? `<small>${esc(it.note)}</small>` : ''}${text(it)}</b></li>`).join('')}${after}</ul>${foot}</article>`;
}
