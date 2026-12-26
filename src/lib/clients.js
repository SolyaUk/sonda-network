/**
 * Which software the validators run (/clients): the clients, whose code each of them goes back
 * to, and their order in a chart where the bands of one code lie together. Only numbers and
 * strings here, no page: the words of the page use it too.
 */
import { order } from './plain.js';
/** firedancer: written anew by Jump Crypto; both: its network part with the rest of Agave; agave: Agave, once Solana Labs, and what is built on it. */
const CODE = { Firedancer: 'firedancer', HarmonicFiredancer: 'firedancer', FireBAM: 'firedancer', FireYuca: 'firedancer', Frankendancer: 'both', HarmonicFrankendancer: 'both', FrankenBAM: 'both', Unknown: null, Sig: 'own', Mithril: 'own', MithrilHarmonic: 'own', MithrilYuca: 'own' };
export const codeOf = (client) => (client in CODE ? CODE[client] : 'agave');
export const CODES = { firedancer: 'Firedancer code', both: 'Half Firedancer, half Agave', agave: 'Agave code', own: 'Other code' };

const ORDER = ['HarmonicFiredancer', 'Firedancer', 'FireBAM', 'FireYuca', 'HarmonicFrankendancer', 'Frankendancer', 'FrankenBAM', 'JitoBAM', 'Jito', 'HarmonicAgave', 'Rakurai', 'Agave', 'Paladin'];
const GROUPS = ['firedancer', 'both', 'agave', 'own', null], rank = (c) => { const i = ORDER.indexOf(c); return GROUPS.indexOf(codeOf(c)) * 100 + (i < 0 ? 99 : i); };
/** Names of the clients from the bottom of the chart up. */
export const stacked = (names) => [...names].sort((a, b) => rank(a) - rank(b) || order(a, b));

/** Share of the stake on one kind of code at one epoch: clients = { name: shares by epoch }. */
export const codeShare = (clients, code, i) => Object.entries(clients).reduce((s, [name, v]) => s + (codeOf(name) === code ? v[i] || 0 : 0), 0);
