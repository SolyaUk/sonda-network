/** The hour in which one provider was left by many at once, in one line of its page. */
import { departuresOf } from './departures.js';
import { plural } from './formatters.js';
import { longDate } from './history.js';
import { loadIfAny } from './load.js';
import { esc } from './ui.js';

export async function departureLine(provider, cluster) {
  if (cluster !== 'mainnet-beta') return '';
  const own = departuresOf(await loadIfAny('/epochs/mainnet-beta/departures.json')).filter(e => e.provider === provider);
  return own.map(e => `On ${longDate(e.start * 1000)}, ${plural(e.left.validators, 'validator')} with ${e.left.stake_pct.toFixed(1)}% of all stake left ${esc(provider)} at once. <a href="/departures/#${esc(e.id)}">Minute by minute, and where they went</a>`).join(' ');
}
