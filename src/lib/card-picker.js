/**
 * A search box over the validators of mainnet, by the small list cards.json, and buttons for those that
 * the reader follows. For pages that need no more of a validator than its name, logo and stake.
 */
import { cardName, findCard, solShort } from './cards.js';
import { followedIn } from './follow.js';
import { suggest } from './suggest.js';
import { esc } from './ui.js';
import { logoHtml } from './validator-table.js';

/** The logo of a row of cards.json, or the picture that stands in for it. */
export const face = (x, size) => logoHtml({ vote_account: x.vote, identity_pubkey: x.identity, name: x.name, logo: x.logo_v ? `assets/validators/${x.vote}.png?v=${x.logo_v}` : null }, size);
/** The name of a validator with its stake, as a link to its page. */
export const whoHtml = (x) => `<a class="pk-who" href="/validator/?id=${encodeURIComponent(x.vote)}&cluster=mainnet-beta">${face(x, 34)}<span>${esc(cardName(x))}<small>${solShort(x.stake_sol)} SOL of stake</small></span></a>`;
/** Keeps the choice in the address of the page. */
export function keepId(vote) { const u = new URL(location.href); u.searchParams.set('id', vote); history.replaceState(history.state, '', u); }

/** input, picks: elements; choose(vote). Gives a function that takes the rows once they are here. */
export function cardPicker({ input, picks, choose }) {
  let rows = [];
  const word = /[^\p{L}\p{N}]+/u;
  suggest(input, {
    label: 'Validators',
    find(q) {
      const t = q.toLowerCase();
      if (!t) return [];
      const fit = (x) => { const n = cardName(x).toLowerCase(); return n === t || x.vote === q || x.identity === q ? 0 : n.startsWith(t) ? 1 : n.split(word).some(w => w.startsWith(t)) ? 2 : n.includes(t) ? 3 : x.vote.toLowerCase().startsWith(t) || x.identity?.toLowerCase().startsWith(t) ? 4 : 9; };
      return rows.map(x => [fit(x), x]).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0] || b[1].stake_sol - a[1].stake_sol).slice(0, 7).map(([, x]) => ({ item: x.vote, html: `${face(x, 24)}<span>${esc(cardName(x))}</span><small>${solShort(x.stake_sol)}</small>` }));
    },
    take(vote) { input.value = ''; choose(vote); },
  });
  picks.addEventListener('click', (e) => { const v = e.target.closest('button')?.dataset.vote; if (v) choose(v); });
  return (list) => {
    rows = list;
    const mine = followedIn('mainnet-beta').map(([v]) => findCard(rows, v)).filter(Boolean).slice(0, 6);
    picks.hidden = !mine.length;
    picks.innerHTML = mine.length ? `<span>You follow</span>${mine.map(x => `<button type="button" data-vote="${esc(x.vote)}">${face(x, 18)}${esc(cardName(x))}</button>`).join('')}` : '';
  };
}
