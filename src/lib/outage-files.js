/** Every stop of mainnet as rows for a table: /outages.csv, /outages.md. The same facts as /outages.json. */
import { CHECKED, CLOSE_CALLS, LAUNCH, STOPS } from '../data/mainnet-outages.js';
import { longDate } from './history.js';

/** 304 -> "5 h 4 min", 360 -> "6 h", 31 -> "31 min" */
const spell = (m) => (m == null ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`), utc = (t) => (t ? t.replace(/Z$/, '').replace('T', ' ') : '');
export const COLUMNS = [['started_utc', 'Started, UTC'], ['ended_utc', 'Ended, UTC'], ['duration', 'Duration'], ['cause', 'Cause'], ['source', 'Source']];
const row = (kind) => (x) => ({ cluster: 'mainnet', kind, started_utc: utc(x.from), ended_utc: utc(x.to), duration: spell(x.minutes), minutes: x.minutes ?? '', stake_off: x.stake ? x.stake.replace(/^almost /, '~') : '', cause: x.what, source: x.source.name, source_url: new URL(x.source.url, 'https://sonda.network').href });
const stops = STOPS.map(row('stop')), close = CLOSE_CALLS.map(row('close call'));

const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
export function csv() { const all = [...stops, ...close], keys = Object.keys(all[0]); return `${keys.join(',')}\n${all.map(r => keys.map(k => cell(r[k])).join(',')).join('\n')}\n`; }

const table = (rows) => `| ${COLUMNS.map(c => c[1]).join(' | ')} |\n|${COLUMNS.map(() => '---').join('|')}|\n${rows.map(r => `| ${COLUMNS.map(([k]) => (k === 'source' ? `[${r.source}](${r.source_url})` : String(r[k] || '').replace(/\|/g, '\\|'))).join(' | ')} |`).join('\n')}`;
export function markdown() {
  const minutes = STOPS.reduce((a, x) => a + x.minutes, 0);
  return `# Every outage of Solana mainnet\n\nSolana mainnet has stopped ${stops.length} times since its launch on ${longDate(LAUNCH)}, for ${Math.round(minutes / 60)} hours altogether. The last stop was on ${longDate(STOPS[0].from)}. The list was last compared with the public reports on ${longDate(CHECKED)}.\n\n${table(stops)}\n\n## Close calls\n\nDays when a large part of the stake was gone and the chain went on.\n\n${table(close)}\n\nWeeks of congestion, as in January 2022, are not in the list: blocks went on. The state of all clusters now: https://sonda.network/outages/\n\nSource: SONDA (https://sonda.network). The same as a table: https://sonda.network/outages.csv, as JSON: https://sonda.network/outages.json\n`;
}
