/** The archive of /outages as open data. */
import { CHECKED, CLOSE_CALLS, LAUNCH, STOPS } from '../data/mainnet-outages.js';

const source = ({ url, name }) => ({ name, url: new URL(url, 'https://sonda.network').href });
const event = ({ from, to, minutes, stake, what, source: s }) => ({ from, to, minutes, stake, what, source: source(s) });

export const GET = () => new Response(`${JSON.stringify({
  about: 'Every stop of Solana mainnet since its launch, kept by SONDA. Times are UTC. Free to use with SONDA (https://sonda.network) named as the source.',
  launch: LAUNCH, checked: CHECKED, stops: STOPS.map(event), close_calls: CLOSE_CALLS.map(event),
}, null, 2)}\n`);
