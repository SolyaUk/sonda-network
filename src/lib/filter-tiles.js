/**
 * The short form of the filter cards on /validators and /datacenters: a tile for every card with
 * its name, a bar of shares and what is largest. A click opens that one card under the tiles, in
 * its full width; the last tile shows all the cards at once, as they were before.
 *
 * filterTiles(section, { key, open }) returns { draw(tiles), one() }.
 *   tiles: [{ id, name, count, bar: [[percent, colour], ...], text (HTML), chosen: [texts] }]
 *   key: name in localStorage for the choice between the two forms; open(id): a card was opened
 *   alone (id) or all of them together (null), so that what was hidden can be drawn.
 * The class is-collapsed on the section means tiles, data-one the card that is open.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';

/** "12 entries", or "3 of 12 entries" while the other filters leave some of them empty. */
export const entriesText = (live, all) => `${live < all ? `${fmt(live)} of ` : ''}${plural(all, 'entry', 'entries')}`;

/**
 * The button under a long card. While the other filters leave some rows empty it does not promise a
 * number, and among the tiles, where empty rows are not shown, it is there only for what is hidden.
 */
export const moreHtml = (live, all, visible, open = false) => (all > visible ? `<button class="vagg-more${live > visible ? '' : ' is-needless'}" type="button" data-more="${live < all ? '' : all}">${moreText(live < all ? '' : all, open)}</button>` : '');
export const moreText = (n, open) => (open ? 'Show less' : `Show all ${n}`.trim());

/** "Frankfurt 36%, Amsterdam 18%" for the line under the bar; the first one alone on a phone and where both would not fit. */
export function twoLargest(list) {
  const [a, b] = list.slice(0, 2).map(([name, v]) => `${town(name)} ${v}`);
  return !a ? 'no match' : esc(a) + (b && a.length + b.length < 35 ? `<span class="ft-more">, ${esc(b)}</span>` : '');
}
const town = (name) => (name === 'Frankfurt am Main' ? 'Frankfurt' : name);

const GRID = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>';

const tile = (t, one) => `<button type="button" class="ft${t.chosen?.length ? ' is-on' : ''}" data-tile="${t.id}" aria-expanded="${t.id === one}">
  <span class="ft-name">${esc(t.name)}${t.count ? `<small>${esc(String(t.count))}</small>` : ''}</span>
  ${t.bar ? `<span class="ft-bar" aria-hidden="true">${t.bar.map(([w, c]) => (w > 0 ? `<i style="width:${w.toFixed(2)}%;background:${c}"></i>` : '')).join('')}</span>` : '<span class="ft-knobs" aria-hidden="true"><i></i><i></i></span>'}
  <span class="ft-text">${t.chosen?.length ? `<span class="sr-only">chosen: </span>${esc(t.chosen.join(', '))}` : t.text}</span></button>`;

/** The data are here, or will not come: the empty tiles (components/FilterWait.astro) and the empty room of the table go. */
export function waitOver() {
  document.querySelector('.ft-wait')?.remove();
  document.querySelector('.vtable-wrap.is-waiting')?.classList.remove('is-waiting');
}

export function filterTiles(section, { key, open }) {
  const head = section.querySelector('.vagg-head'), title = section.querySelector('.vagg-title'), buttons = section.querySelectorAll('.vagg-toggle, .vagg-toggle-pill'), word = section.querySelector('.vagg-toggle-txt');
  const box = document.createElement('div');
  let tiles = [];
  box.className = 'ft-grid';
  head.after(box);

  const mark = () => {
    const one = section.dataset.one || '', all = !section.classList.contains('is-collapsed');
    section.querySelectorAll('.vagg-card').forEach(c => c.classList.toggle('is-one', !all && c.dataset.card === one));
    box.querySelectorAll('.ft').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.tile === one)));
    title.textContent = all ? 'Breakdown' : 'Filter by';
    word.textContent = 'Compact view';
    buttons.forEach(b => b.setAttribute('aria-expanded', String(all)));
  };
  const show = (all, one = '') => {
    section.classList.toggle('is-collapsed', !all);
    if (one && !all) section.dataset.one = one; else delete section.dataset.one;
    mark();
    if (all || one) open?.(all ? null : one);
  };
  // on a narrow screen always the tiles: the list is what a phone user came for
  let stored = null;
  try { stored = localStorage.getItem(key); } catch { /* the usual form */ }
  show(window.innerWidth > 900 && stored === '1');

  const choose = (all) => { show(all); try { localStorage.setItem(key, all ? '1' : '0'); } catch { /* for this visit only */ } };
  buttons.forEach(b => b.addEventListener('click', () => choose(section.classList.contains('is-collapsed'))));
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.ft');
    if (!b) return;
    if (b.dataset.tile === 'all') { choose(true); section.scrollIntoView({ block: 'nearest' }); return; }
    show(false, section.dataset.one === b.dataset.tile ? '' : b.dataset.tile);
  });

  return {
    one: () => section.dataset.one || null,
    draw(list) {
      tiles = list;
      waitOver();
      const focus = box.contains(document.activeElement) ? document.activeElement.dataset.tile : null;
      // the last tile takes what is left of its row, in five, four, three and two columns
      box.style.cssText = [5, 4, 3, 2].map(c => `--span-${c}:${c - (tiles.length % c)}`).join(';');
      if (section.dataset.one && !tiles.some(t => t.id === section.dataset.one)) delete section.dataset.one;
      box.innerHTML = tiles.map(t => tile(t, section.dataset.one)).join('') + `<button type="button" class="ft ft-all" data-tile="all">${GRID}<span class="ft-name">All charts</span></button>`;
      mark();
      if (focus) box.querySelector(`[data-tile="${focus}"]`)?.focus();
    },
  };
}
