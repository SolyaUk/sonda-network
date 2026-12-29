/**
 * Who stands where a host has announced work: logos, each a link to the page of a validator.
 * /maintenance/ takes them from cards.json, the page of a host from the records that it has already.
 */
import { face } from './card-picker.js';
import { cardName, solShort, townOf } from './cards.js';
import { fmt } from './formatters.js';
import { esc } from './ui.js';

/** Rows of cards.json that stand at this host in the cities of the notice, or everywhere when it names none; the largest stake first. */
export function thereOf(n, cards) {
  const towns = new Set((n.cities || []).map(c => `${c.city}|${c.country_code}`));
  return cards.filter(r => r.provider === n.provider && (!towns.size || towns.has(`${townOf(r)}|${r.country_code}`) || towns.has(`${r.city}|${r.country_code}`))).sort((a, b) => b.stake_sol - a.stake_sol);
}

/** The first `few` of them; rest(n) draws what stands after them, for example a link to all the others. unfold: the others wait hidden for restButton(). draw: the logo of one. */
export function facesHtml(list, { few = 5, way = '', rest = () => '', unfold = false, draw = (r) => face(r, 22) } = {}) {
  if (!list.length) return '';
  const shown = list.length > few + 1 ? few : list.length;
  return `<span class="mt-faces">${(unfold ? list : list.slice(0, shown)).map((r, i) => `<a href="/validator/?id=${encodeURIComponent(r.vote)}${way}"${i < shown ? '' : ' hidden'} aria-label="${esc(cardName(r))}" data-tip="${esc(`${cardName(r)}\n${solShort(r.stake_sol)} SOL of stake`)}">${draw(r)}</a>`).join('')}${rest(shown)}</span>`;
}
/** "+24", a button that brings out the others. */
export const restButton = (list, shown) => (list.length > shown ? `<button type="button" class="mt-rest" data-all aria-label="+${fmt(list.length - shown)}, show all ${fmt(list.length)}">+${fmt(list.length - shown)}</button>` : '');
export function openFaces(box) {
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-all]');
    if (!b) return;
    const row = b.closest('.mt-faces');
    row.querySelectorAll('a[hidden]').forEach(a => { a.hidden = false; });
    row.classList.add('is-all'); b.remove(); row.querySelector('a')?.focus({ preventScroll: true });
  });
}
