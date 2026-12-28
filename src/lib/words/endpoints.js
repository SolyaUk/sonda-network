/** Words of /endpoints. */
import { endpointName, endpointRows } from '../endpoint-rows.js';
import { order } from '../plain.js';
import { spanText } from '../status.js';
import { cityName, clock, day, list, NOW, num, PAST, speaker, up } from './base.js';

const PLURAL = { 'jito/block-engine': ['Jito block engine', 'Jito block engines'], 'jito/bam': ['BAM node', 'BAM nodes'], harmonic: ['Harmonic endpoint', 'Harmonic endpoints'], 'solana/entrypoint': ['mainnet entrypoint', 'mainnet entrypoints'] };

export function endpoints({ infra, endpoints: past, summary: s }) {
  const groups = { 'jito/block-engine': [0, 0], 'jito/bam': [0, 0], harmonic: [0, 0], 'solana/entrypoint': [0, 0], 'solana/rpc-official': [0, 0] };
  for (const r of infra?.records || []) {
    const e = r.endpoint, g = e && !e.shared && e.reachable != null && (e.provider === 'harmonic' ? 'harmonic' : `${e.provider}/${e.service}`);
    if (g && groups[g]) { groups[g][1]++; if (e.reachable) groups[g][0]++; }
  }
  if (!groups['jito/block-engine'][1]) return null;
  const at = s?.timestamp || infra?.meta?.timestamp, rows = endpointRows(infra, past), down = rows.filter(r => r.up === false), spot = (r) => (r.city ? `in ${cityName(r.city)}` : r.label);
  const say = (g) => { const [ok, all] = groups[g], [a, b] = PLURAL[g]; return ok === all ? `${all === 1 ? `the ${a}` : `all [[${all}]] ${b}`}` : `[[${ok} of ${all}]] ${b}`; };
  const main = ['jito/block-engine', 'jito/bam', 'harmonic'].filter(g => groups[g][1]), entry = groups['solana/entrypoint'], rpc = groups['solana/rpc-official'], lead = [];
  if (down.length) lead.push(`${up(list(down.slice(0, 3).map(r => `the ${endpointName(r)} ${spot(r)}`.trim())))}${down.length > 3 ? ` and ${num(down.length - 3)} more` : ''} ${down.length === 1 ? 'does' : 'do'} not answer now.`);
  const fine = entry[1] && entry[0] === entry[1] && rpc[0] === rpc[1] && rpc[1];
  const every = fine && main.every(g => groups[g][0] === groups[g][1]);
  lead.push(every ? `At ${clock(at)} on ${day(at)} all ${list([...main.map(g => `[[${groups[g][1]}]] ${PLURAL[g][groups[g][1] === 1 ? 0 : 1]}`), `${entry[1]} mainnet entrypoints`, 'the public RPC'])} answered.`
    : `At ${clock(at)} on ${day(at)} ${list(main.map(say))} we can check answered${fine ? `, and so did the ${entry[1]} mainnet entrypoints and the public RPC` : ''}.`);
  if (!fine && entry[1]) lead.push(`Of the mainnet entrypoints ${entry[0]} of ${entry[1]} answered, and the public RPC ${rpc[0] ? 'did too' : 'did not'}.`);
  const engines = rows.filter(r => r.group === 'jito/block-engine' && r.past?.up_90d_pct != null), worst = engines.length ? Math.min(...engines.map(r => r.past.up_90d_pct)) : null;
  if (worst != null) lead.push(`Over 90 days every Jito block engine was up at least [[${worst >= 100 ? '100' : (Math.floor(worst * 100) / 100).toFixed(2)}%]] of the time.`);
  const part = (v) => (v >= 100 ? '100%' : `${Math.min(99.99, v).toFixed(2)}%`);
  return {
    title: 'Jito, BAM and Solana RPC endpoints', at, epoch: s?.epoch, lead, asks: [],
    about: down.length ? `Not answering now: ${list(down.slice(0, 3).map(r => `${endpointName(r)} ${spot(r)}`.trim()))}${down.length > 3 ? ` and ${num(down.length - 3)} more` : ''}. Below, every region day by day.` : 'All of them answer now. Below, every region day by day for 90 days.',
    table: {
      name: 'Every endpoint by service and region', columns: [['service', 'Service'], ['region', 'Region'], ['provider', 'Host'], ['state', 'Now'], ['up_30d_pct', 'Up in 30 days', part], ['up_90d_pct', 'Up in 90 days', part], ['down_90d_min', 'No answer in 90 days', (v) => (v ? spanText(v) : 'never'), 'minutes']],
      rows: rows.sort((x, y) => order(x.group, y.group) || order(x.region, y.region)).map(r => ({ service: endpointName(r), region: r.city || r.label || r.region, country_code: r.cc || null, provider: r.host || null, state: r.up == null ? 'not checked' : r.up ? 'answers' : 'does not answer', up_30d_pct: r.past?.up_30d_pct ?? null, up_90d_pct: r.past?.up_90d_pct ?? null, down_90d_min: r.past?.down_90d_min ?? null })),
    },
  };
}

export const PAGES = {
  '/endpoints/': { file: 'endpoints', read: { infra: `${NOW}infrastructure`, endpoints: `${PAST}endpoints`, summary: `${NOW}network_summary` }, say: endpoints },
};
export const wordsOf = speaker(PAGES);
