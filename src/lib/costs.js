/**
 * What a validator pays for besides the ticket: its servers, in dollars a month.
 *   main     the one on mainnet: the price of the operator, or the public price list of the host where it
 *            stands, or a guess that says so
 *   testnet  the node on testnet that the program of the Foundation asks its members for: the lowest price read
 *   spare    a second server to update over: nothing until its price is typed in, one can serve several validators
 * What the operator types in is kept by the browser and sent nowhere.
 */
import { GUESS, PRICES_READ, SERVER_PRICES, TESTNET_PRICE } from '../data/server-prices.js';

export const MONTH = 30.44;
const KEY = 'sonda:server';
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
/** The prices of one validator; until 28 December 2026 there was one number, the server on mainnet. */
const ownOf = (vote) => { const v = kept()[vote]; return typeof v === 'number' ? { main: v } : v || {}; };
/** usd null: forget this price; which null: forget all of them. */
export function keepServer(vote, which, usd) {
  const all = kept(), own = { ...ownOf(vote) };
  if (usd == null) delete own[which]; else own[which] = usd;
  if (which == null || !Object.keys(own).length) delete all[vote]; else all[vote] = own;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* a closed storage: the number holds until the page is left */ }
}
/**
 * { rows: [{ key, name, short, usd, own }], usd: all of them, own: how many prices are the operator's, list }.
 * A price list is a guess too: which server it is, is not seen.
 */
export function serversOf(record) {
  const own = ownOf(record.vote_account), list = SERVER_PRICES.find(p => p.provider === record.geolocation?.provider) || null, member = !!record.is_sfdp;
  const rows = [['main', 'Server on mainnet', 'Server', list?.exact ? list.usd : GUESS], ...(member || own.testnet != null ? [['testnet', 'Node on testnet', 'Testnet node', TESTNET_PRICE.usd]] : []), ['spare', 'Spare server', 'Spare server', 0]]
    .map(([key, name, short, usd]) => ({ key, name, short, usd: own[key] ?? usd, own: own[key] != null }));
  return { rows, usd: rows.reduce((a, r) => a + r.usd, 0), own: rows.filter(r => r.own).length, list };
}
export const pricesDay = () => new Date(`${PRICES_READ}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export { SERVER_PRICES, TESTNET_PRICE };
