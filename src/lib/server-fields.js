/**
 * The servers of a validator as rows with a price that can be typed over and "not mine": for the income card of its page
 * and for the calculator. What they cost is in costs.js; the looks are in styles/servers.css.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { denyServer, keepServer, serversOf } from './costs.js';
import { count } from './share.js';

/** Why this server is here and what its price rests on, for the tooltip of its row. */
export function serverTip(row, servers) {
  const price = row.own ? 'The price is yours' : row.key === 'main' && servers.list ? `The price list of ${servers.list.provider}: $${fmt(servers.list.usd)} a month` : 'The price is a guess';
  const why = row.no || !row.place ? '' : row.key === 'testnet' ? 'The program of the Foundation asks for a node on testnet' : row.key === 'main' ? '' : servers.second?.kind === 'by_turns' ? 'It works on both by turns' : `Since May 2026 it went there ${plural(servers.second.times, 'time')}, so this is probably its spare server`;
  return [why, price].filter(Boolean).join('\n');
}
export const priceHint = (servers) => (servers.own || servers.no ? `What you put in stays in this browser. <button type="button" class="in-forget">Forget it</button>` : 'The prices are a guess. Put in what you really pay: it stays in this browser.');
export const priceField = (c) => `<label class="in-cost"><span>$</span><input class="in-price" data-k="${c.key}" type="text" inputmode="numeric" size="5" maxlength="7" autocomplete="off" placeholder="0" value="${c.usd || ''}" aria-label="${c.name}, dollars a month" /><span>/mo</span></label>`;
/** Where a server stands; and beside its name the way to say that it is another one, or to take that back. */
export const standsAt = (c) => (c.no ? (c.key === 'main' ? 'another host' : 'not counted') : c.place ? `${esc(c.place.provider)}${c.place.city ? `, ${esc(c.place.city)}` : ''}` : c.key === 'spare' ? 'if there is one' : '');
export const notMine = (c) => (c.no ? `<button type="button" class="in-not is-back" data-k="${c.key}" aria-label="${c.name}: undo">undo</button>` : c.place ? `<button type="button" class="in-not" data-k="${c.key}" aria-label="${c.name}: this one is not mine">not mine</button>` : '');

/** Listens in el, once for all that will be drawn there: recordOf() gives the validator, draw() draws it again. */
export function listenServers(el, recordOf, draw) {
  el.addEventListener('input', (e) => {
    if (!e.target.matches('.in-price')) return;
    const v = Number(e.target.value.replace(/[^\d.]/g, '')), at = e.target.selectionStart, k = e.target.dataset.k;
    if (!/\d/.test(e.target.value) || !(v <= 1e6)) return;
    keepServer(recordOf().vote_account, k, Math.round(v)); draw();
    const again = el.querySelector(`.in-price[data-k="${k}"]`); again?.focus({ preventScroll: true }); again?.setSelectionRange(Math.min(at, again.value.length), Math.min(at, again.value.length));
  });
  // an empty field is the wish to have the first number back
  el.addEventListener('change', (e) => { if (e.target.matches('.in-price') && !/\d/.test(e.target.value)) { keepServer(recordOf().vote_account, e.target.dataset.k, null); draw(); } });
  el.addEventListener('click', (e) => {
    if (e.target.closest('.in-forget')) { keepServer(recordOf().vote_account, null, null); draw(); el.querySelector('.in-price')?.focus({ preventScroll: true }); return; }
    const b = e.target.closest('.in-not');
    if (!b) return;
    // a guess of ours that an operator says is wrong is worth knowing: which of the servers and where it stands, nothing else
    const r = recordOf(), k = b.dataset.k, back = b.classList.contains('is-back'), row = serversOf(r).rows.find(x => x.key === k);
    if (!back) count('Not my server', { server: k, host: [row?.place?.provider, row?.place?.city].filter(Boolean).join(', ') || 'not known' });
    denyServer(r.vote_account, k, !back); draw();
    el.querySelector(`.in-not[data-k="${k}"]`)?.focus({ preventScroll: true });
  });
}
