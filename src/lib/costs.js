/**
 * What a validator pays for besides the ticket: its server. The price comes from the operator, who types
 * it in and whose browser keeps it (nothing is sent anywhere), or from the public price list of the host
 * where the validator stands, or it is a guess that says so.
 */
import { GUESS, PRICES_READ, SERVER_PRICES } from '../data/server-prices.js';

export const MONTH = 30.44;
const KEY = 'sonda:server';
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
/** usd null: forget it. */
export function keepServer(vote, usd) {
  const all = kept();
  if (usd == null) delete all[vote]; else all[vote] = usd;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* a closed storage: the number holds until the page is left */ }
}
/** { usd, from: 'own' | 'list' | 'guess', list }: dollars a month. A price list is a guess too: which server it is, is not seen. */
export function serverOf(record) {
  const own = kept()[record.vote_account], list = SERVER_PRICES.find(p => p.provider === record.geolocation?.provider) || null;
  return own != null ? { usd: own, from: 'own', list } : list?.exact ? { usd: list.usd, from: 'list', list } : { usd: GUESS, from: 'guess', list };
}
export const pricesDay = () => new Date(`${PRICES_READ}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export { SERVER_PRICES };
