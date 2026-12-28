/**
 * What a validator pays for besides the ticket: its servers, in dollars a month.
 *   main     the one on mainnet: the price of the operator, or the public price list of the host where it
 *            stands, or a guess that says so
 *   spare    the second server it updates over (`second_server` of the record, analyzer 3.38.0), a guess too;
 *            where no second one is seen it costs nothing until its price is typed in
 *   testnet  the node on testnet that the program of the Foundation asks its members for
 * What the operator types in is kept by the browser and sent nowhere.
 */
import { GUESS, PRICES_READ, SERVER_PRICES, SPARE_GUESS, TESTNET_GUESS } from '../data/server-prices.js';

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
/** { rows: [{ key, name, usd, own }], usd: all of them, own: how many prices are the operator's, list, second }. */
export function serversOf(record) {
  const own = ownOf(record.vote_account), listed = (provider) => SERVER_PRICES.find(p => p.provider === provider) || null, list = listed(record.geolocation?.provider);
  // two servers by turns are two servers of one kind; "maybe" is a second one seen once or long ago: not counted
  const kind = record.second_server?.kind, second = kind === 'spare' || kind === 'by_turns' ? record.second_server : null, main = list?.usd ?? GUESS;
  const rows = [['main', 'Server', main], ['spare', kind === 'by_turns' ? 'Second server' : 'Spare server', second ? (kind === 'by_turns' ? listed(second.second?.provider)?.usd ?? GUESS : SPARE_GUESS) : 0], ...(record.is_sfdp || own.testnet != null ? [['testnet', 'Node on testnet', TESTNET_GUESS]] : [])]
    .map(([key, name, usd]) => ({ key, name, usd: own[key] ?? usd, own: own[key] != null }));
  return { rows, usd: rows.reduce((a, r) => a + r.usd, 0), own: rows.filter(r => r.own).length, list, second };
}
export const pricesDay = () => new Date(`${PRICES_READ}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export { SERVER_PRICES };
