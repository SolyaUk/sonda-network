/**
 * Where a group of validators stands: a row for every city with a bar of its stake, and a map that
 * is as close as the cities allow. Rows and circles carry the same attributes, so the page has one
 * handler for a click on either (the cities of a provider are filters of its list).
 */
import { esc, NOT_BUTTON } from './ui.js';
import { fmt, fmtShare, plural } from './formatters.js';
import { circleFlagSvg } from './validator-table.js';
import { citiesOf, worldMap } from './world-map.js';

const STATE = { include: ' is-active', exclude: ' is-excluded' };
/**
 * rows: [{ city, cc, country, count, delinquent, pct, nodes, tip, state }], the largest first; pct is
 * the share of all stake, nodes a chip with what else stands there. Where the rows count something
 * else than validators: unit, and width for the bar. shown: how many before "Show all"; still: rows
 * that are not filters.
 */
export function placeRowsHtml(rows, { shown = Infinity, still = false } = {}) {
  const long = (r) => r.width ?? r.pct ?? 0, top = Math.max(...rows.map(long), 0.001);
  return rows.map((r, i) => `<div class="gp-row dc-city${STATE[r.state] || ''}${r.count ? '' : r.only ? ' is-net-only' : ' is-dim'}${i >= shown ? ' is-extra' : ''}${still ? ' is-still"' : `" role="button" tabindex="0" aria-pressed="${r.state === 'include'}"`} data-city="${esc(r.city)}"${r.tip ? ` data-tip="${esc(r.tip)}"` : ''}>
    <span class="gp-name">${r.cc ? circleFlagSvg(r.cc.toLowerCase(), { tip: '' }) : '<span class="vpin-none">?</span>'}<b class="dc-city-name">${esc(r.city)}</b>${still ? '' : NOT_BUTTON}</span>
    <span class="gp-bar" aria-hidden="true"><i style="width:${long(r) ? Math.max(1.5, (100 * long(r)) / top).toFixed(1) : 0}%"></i></span>
    <span class="gp-pct">${r.count && r.pct != null ? fmtShare(r.pct) : ''}</span>
    <span class="gp-count">${r.count ? `<b>${fmt(r.count)}</b> <span class="gp-unit">${r.unit || 'validator'}${r.count === 1 ? '' : 's'}</span>${r.delinquent ? `<span class="vagg-delinq">${fmt(r.delinquent)}</span>` : ''}` : 'no validators'}</span>
    <span class="gp-nodes">${r.nodes || ''}</span></div>`).join('');
}

/** The map of the group: draw(records, total, stateOf) with total = all stake of the cluster, or of something else that `of` names. */
export function placeMap(el, { of = '' } = {}) {
  let map = null;
  return {
    draw(records, total, stateOf = () => null) {
      const cities = citiesOf(records, total), on = { include: ' is-in', exclude: ' is-out' };
      el.hidden = !cities.length;
      if (!cities.length) return;
      const options = { cities, of, view: 'fit', names: 10, attrs: (c) => `data-city="${esc(c.city)}" class="${(on[stateOf(c.city)] || '').trim()}"` };
      if (map) map.update(options); else map = worldMap(el, options);
      el.querySelector('svg').setAttribute('aria-label', `Map of ${plural(cities.length, 'city', 'cities')}: ${cities.slice(0, 5).map(c => c.city).join(', ')}`);
    },
  };
}
