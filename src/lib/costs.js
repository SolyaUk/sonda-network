/**
 * What a validator pays for besides the ticket: its servers, in dollars a month.
 *   main     the one on mainnet: the price of the operator, or the public price list of the host where it
 *            stands, or a guess that says so
 *   spare    the second server it updates over (`second_server` of the record, analyzer 3.38.0), a guess too;
 *            where no second one is seen it costs nothing until its price is typed in
 *   testnet  the node on testnet that the program of the Foundation asks its members for
 * What the operator types in is kept by the browser and sent nowhere: { "<vote>": { main: 480, spare: 0, no: ['testnet'] } },
 * no = "this server is not mine".
 */
import { GUESS, SERVER_PRICES, SPARE_GUESS, TESTNET_GUESS } from '../data/server-prices.js';

export const MONTH = 30.44;
const KEY = 'sonda:server';
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
/** The prices of one validator; for some hours of 28 December 2026 it was one number, the server on mainnet. */
const ownOf = (vote) => { const v = kept()[vote]; return typeof v === 'number' ? { main: v } : v || {}; };
/** usd null: forget this price; which null: forget all of them. */
export function keepServer(vote, which, usd) {
  const all = kept(), own = { ...ownOf(vote) };
  if (usd == null) delete own[which]; else own[which] = usd;
  if (which == null || !Object.keys(own).length) delete all[vote]; else all[vote] = own;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* a closed storage: the number holds until the page is left */ }
}
/** "This one is not mine": the server is no longer named, and one that nobody can do without still costs something. */
export function denyServer(vote, which, on = true) {
  const all = kept(), own = { ...ownOf(vote) }, no = new Set(own.no || []);
  if (on) no.add(which); else no.delete(which);
  if (no.size) own.no = [...no]; else delete own.no;
  if (Object.keys(own).length) all[vote] = own; else delete all[vote];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* as above */ }
}
/** { rows: [{ key, name, usd, own, no, place }], usd: all of them, own: how many prices are the operator's, second }. place: { provider, city } where it stands, as far as is seen; no: the operator says that it is not theirs. */
export function serversOf(record) {
  const own = ownOf(record.vote_account), no = new Set(own.no || []), g = record.geolocation || {};
  // two servers by turns are two servers of one kind; "maybe" is a second one seen once or long ago: not counted
  const kind = record.second_server?.kind, second = kind === 'spare' || kind === 'by_turns' ? record.second_server : null, main = second?.main || { provider: g.provider || g.asn_name, city: g.city };
  const priceAt = (place, key) => (no.has(key) ? null : SERVER_PRICES.find(p => p.provider === place?.provider)) || null, list = priceAt(main, 'main');
  const rows = [['main', 'Server', list?.usd ?? GUESS, main], ['spare', kind === 'by_turns' ? 'Second server' : 'Spare server', !second || no.has('spare') ? 0 : kind === 'by_turns' ? priceAt(second.second, 'spare')?.usd ?? GUESS : SPARE_GUESS, second?.second], ...(record.is_sfdp || own.testnet != null ? [['testnet', 'Node on testnet', no.has('testnet') ? 0 : TESTNET_GUESS, record.sfdp?.testnet?.place]] : [])]
    .map(([key, name, usd, place]) => ({ key, name, usd: own[key] ?? usd, own: own[key] != null, no: no.has(key), place: place?.provider ? place : null }));
  return { rows, usd: rows.reduce((a, r) => a + r.usd, 0), own: rows.filter(r => r.own).length, no: no.size, list, second };
}
export { SERVER_PRICES };
