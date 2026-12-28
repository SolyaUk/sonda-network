/** What the pages about new features of the network share. */
import { stepsOf, USUAL } from '../upgrades.js';
import { num } from './base.js';

export const goes = (f) => { const next = stepsOf(f).findIndex(x => x.state !== 'on'); return next === 0 ? 'New features go live on testnet first, then on devnet, then on mainnet, and this one is not on testnet yet.' : next === 1 ? 'It is live on testnet already. Devnet is next, then mainnet.' : 'It is live on testnet and on devnet already. Mainnet is next.'; };

/** How ready the network was for what it has switched on since May 2024. */
export function usualText(releases) {
  const n = releases?.opened?.length, less = releases?.opened_below_95;
  return n ? [`Since May 2024 Solana has switched on [[${num(n)}]] features on mainnet. For ${less ? `[[${num(n - less)}]] of them` : 'all of them'} more than ${USUAL}% of the stake was ready on the day.`] : [];
}
