/**
 * What the list pages do when a filter has nothing to show. After a cluster switch, filters
 * the new cluster has no data for go away, and a note names them; an empty result says so
 * in words and offers a way out.
 */
import { clusterInText } from './clusters.js';
import { esc } from './ui.js';

/**
 * Removes from `params` every filter value that nothing on the cluster answers to.
 * keys: filters to look at; isList(key): comma separated values; has(key, value) -> boolean.
 * Returns what went: [{ key, value }], an excluded value with its "!".
 */
export function dropMissing(params, keys, isList, has) {
  const gone = [];
  for (const key of keys) {
    const raw = params.get(key);
    if (!raw) continue;
    const values = isList(key) ? raw.split(',').map(v => v.trim()).filter(Boolean) : [raw];
    const keep = values.filter(v => has(key, v.replace(/^!/, '')));
    for (const value of values) if (!keep.includes(value)) gone.push({ key, value });
    if (keep.length) params.set(key, keep.join(',')); else params.delete(key);
  }
  return gone;
}

/** "Not on devnet: Jito BAM, Version: 4.2.1. These filters were removed." An exclusion of what is not there is not worth a word. */
export function droppedText(gone, cluster, chipText) {
  const names = gone.filter(g => !g.value.startsWith('!')).map(g => chipText(g.key, g.value));
  if (!names.length) return '';
  return `Not on ${clusterInText(cluster)}: ${names.join(', ')}. ${names.length === 1 ? 'This filter was' : 'These filters were'} removed.`;
}

/** Block shown instead of an empty table. `one`: "validator" or "provider"; q: the search text. */
export function noMatchHtml(one, cluster, q, hasFilters) {
  const where = `on ${clusterInText(cluster)}`;
  const text = q && !hasFilters ? `No ${one} ${where} matches "${esc(q)}".`
    : q ? `No ${one} ${where} matches "${esc(q)}" and all of these filters.`
      : `No ${one} ${where} matches all of these filters.`;
  return `<p>${text}</p><button type="button" class="filter-clear" data-clear-all>Clear ${q && !hasFilters ? 'the search' : q ? 'filters and search' : 'all filters'} &times;</button>`;
}
