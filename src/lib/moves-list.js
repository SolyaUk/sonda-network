/** Rows of moves: when, who, from where, where to, with how much stake. Used by the history and the provider page. */
import { shortenIdentity } from './formatters.js';
import { esc } from './ui.js';
import { logoHtml, validatorHref } from './validator-table.js';
import { countryName, flagMark, providerMark } from './places.js';
import { dayText } from './history.js';

// a tail that grows out of the old place and a head that points at the new one
const ARROW = '<i></i><svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2l7 6-7 6"/></svg>';

/** A place; what is the same on both sides is dimmed, so the eye lands on what has changed. */
function side(p, other, summary, cls = '') {
  const sameCity = p.city === other.city && p.country_code === other.country_code, sameProv = p.provider === other.provider;
  return `<span class="mv-place${cls}">${flagMark(p.country_code)}<span class="${sameCity ? 'is-same' : ''}" data-tip="${esc(`${p.city}, ${countryName(p.country_code)}`)}">${esc(p.city)}</span>${providerMark(p.provider, summary)}<span class="mv-prov${sameProv ? ' is-same' : ''}">${esc(p.provider)}</span></span>`;
}

/** people: Map vote account -> current record, for names and logos; a validator that is gone shows its key. */
export function movesHtml(moves, { summary = null, cluster = '', people = new Map() } = {}) {
  return moves.map(m => {
    const r = people.get(m.vote), name = r?.name || shortenIdentity(m.identity || m.vote, 6, 6);
    const who = `${logoHtml(r || { identity_pubkey: m.identity, vote_account: m.vote }, 24)}<span>${esc(name)}</span>`;
    return `<div class="mv">
      <span class="mv-when" data-tip="Epoch ${m.epoch}${m.back ? '\nBack in a place it had used before' : ''}">${dayText(m.time)}${m.back ? ' <span class="mv-back">back</span>' : ''}</span>
      ${r ? `<a class="mv-who" href="${esc(validatorHref(r, cluster))}">${who}</a>` : `<span class="mv-who" data-tip="No longer in the validator set">${who}</span>`}
      ${side(m.a, m.b, summary, ' is-from')}<span class="mv-arrow" role="img" aria-label="moved to">${ARROW}</span>${side(m.b, m.a, summary)}
      <span class="mv-stake" data-tip="Share of stake at the time of the move">${m.stake < 0.005 ? '&lt;0.01' : m.stake.toFixed(2)}%<i> of stake</i></span>
    </div>`;
  }).join('');
}
