/**
 * Validators that take nothing from their stakers, neither of the rewards nor of MEV: who they are, in which order
 * they stand, and a row of the tables. From cards.json; only strings and numbers, so the function of Cloudflare Pages
 * writes the same rows into the page before it leaves the server.
 */
import { cardName, pctShort, readCards, townOf } from './cards.js';
import { countryName, townName } from './countries.js';
import { flag } from './formatters.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const far = (v) => v ?? Infinity;
/** The least stake that goes dark together with it first, then fewer missed votes, then the smaller one. Who is offline stands at the end. */
const order = (a, b) => (a.delinquent - b.delinquent) || (far(a.shared_fate_pct) - far(b.shared_fate_pct)) || (far(a.missed_votes_pct) - far(b.missed_votes_pct)) || (a.stake_sol - b.stake_sol);

/** What the tables can be sorted by: [key, name, smaller first]. */
export const SORTS = { paid: [(r) => r.apy_pct, false], missed: [(r) => r.missed_votes_pct, true], stake: [(r) => r.stake_sol, false], fate: [(r) => r.shared_fate_pct, true] };

/** { of: validators in the network, list, steady, others, groups }: steady = never raised a fee, no outage in 90 days. null without the columns that say so. */
export function withoutFees(cards) {
  const all = readCards(cards).filter(r => r.in_gossip);
  if (!all.length || all[0].raised === undefined || all[0].outages_90d === undefined) return null;
  const list = all.filter(r => r.commission_pct === 0 && !r.mev_commission_pct).sort(order), steady = list.filter(r => r.raised === false && r.outages_90d === 0), own = new Set(steady.map(r => r.vote));
  const fee = (from, to) => all.filter(r => r.commission_pct > from && r.commission_pct <= to).length;
  return {
    of: all.length, list, steady, others: list.filter(r => !own.has(r.vote)), stake_sol: list.reduce((a, r) => a + (r.stake_sol || 0), 0),
    groups: [['none', 'Nothing at all', list.length], ['mev', 'Only some of MEV', all.filter(r => r.commission_pct === 0 && r.mev_commission_pct > 0).length], ['low', '1 to 5%', fee(0, 5)], ['mid', '6 to 10%', fee(5, 10)], ['high', 'More than 10%', fee(10, 99.999)], ['all', 'All of it', fee(99.999, 100)]].filter(([, , n]) => n),
  };
}

export const hrefOf = (r) => `/validator/?id=${encodeURIComponent(r.vote)}`;
export const placeText = (r) => [...new Set([townOf(r) && townName(townOf(r)), r.country_code && countryName(r.country_code)].filter(Boolean))].join(', ');
export const missedText = (v) => (v == null ? 'not known' : v > 0 && v < 0.0005 ? '<0.001%' : pctShort(v, v < 0.1 ? 3 : 2));
const solText = (v) => Math.round(v || 0).toString().replace(/\B(?=(\d{3})+$)/g, ',');
/** What there is to know of one that is not among the steady ones. */
export const notesOf = (r) => [r.delinquent ? 'offline now' : '', r.raised ? 'raised a fee before' : '', r.outages_90d > 0 ? `${r.outages_90d} ${r.outages_90d === 1 ? 'outage' : 'outages'} in 90 days` : r.outages_90d == null ? 'watched for less than a month' : ''].filter(Boolean);

/** One row. face: its logo as HTML, drawn in the browser; top: the widest bar; late: a row behind the button. */
export function rowHtml(r, { face = '', top = 40, late = false } = {}) {
  const fate = r.shared_fate_pct, notes = notesOf(r);
  return `<tr data-vote="${esc(r.vote)}"${late ? ' class="is-late"' : ''}><td class="zc-who"><a class="jp-name" href="${hrefOf(r)}">${face || '<span class="vlogo-wrap" style="width:26px;height:26px"></span>'}<span>${esc(cardName(r))}</span></a>${notes.length ? `<small${r.delinquent ? ' class="is-off"' : ''}>${esc(notes.join(', '))}</small>` : ''}</td>`
    + `<td class="zc-where" data-label="Where">${r.country_code ? `<span class="zc-flag" aria-hidden="true">${flag(r.country_code)}</span>` : ''}${esc(placeText(r) || 'not known')}</td>`
    + `<td data-label="Paid a year">${r.apy_pct == null ? 'too new' : `${r.apy_pct.toFixed(2)}%`}</td><td data-label="Missed votes">${missedText(r.missed_votes_pct)}</td><td data-label="Stake, SOL">${solText(r.stake_sol)}</td>`
    + `<td class="zc-fate" data-label="Goes dark with it">${fate == null ? 'not known' : `<b>${fate < 9.95 ? fate.toFixed(1) : Math.round(fate)}%</b><span><i style="width:${Math.min(100, (100 * fate) / top).toFixed(1)}%"></i></span>`}</td></tr>`;
}
/** The rows of a table; the first `few` are open, the others wait for the button and are in the page all the same. */
export const rowsHtml = (list, few, face = () => '') => { const top = Math.max(...list.map(r => r.shared_fate_pct || 0), 1); return list.map((r, i) => rowHtml(r, { face: face(r), top, late: i >= few })).join(''); };
