/** The year 2026 in words and one table, for those who read Markdown. */
import y from '../data/year-2026.json';
import { listOf, labelOf, mdOf, monthRows, one, yearWords } from '../lib/year.js';

const plain = (a) => mdOf(a.join(' '));
const changes = (dim, side) => listOf(y[dim][side].slice(0, 5).map(([k, a, b]) => `${labelOf(dim, k)} (${one(a)} to ${one(b)})`));
export const GET = () => {
  const w = yearWords(y), rows = monthRows(y), keys = Object.keys(rows[0]);
  const parts = [
    `# ${w.title}`, plain(w.lead), `Solana mainnet, ${y.from.date} to ${y.to.date}.${y.complete ? '' : ' The year is not over.'}`,
    ...w.cards.map(c => `- ${c.name}: ${c.bars ? `${c.was}, then ${c.now}` : `${c.was} on 1 January, ${c.now} ${y.complete ? 'at the end of the year' : 'now'}`}. ${c.say}`),
    '## Where the stake went', `Hosting providers that gained the most: ${changes('provider', 'gained')}. That lost the most: ${changes('provider', 'lost')}.`, `Cities that gained the most: ${changes('city', 'gained')}. That lost the most: ${changes('city', 'lost')}.`,
    ...w.asks.flatMap(([q, a]) => [`## ${q}`, plain(a)]),
    '## Month by month', `| ${keys.join(' | ')} |\n|${keys.map(() => '---').join('|')}|\n${rows.map(r => `| ${keys.map(k => r[k] ?? '').join(' | ')} |`).join('\n')}`,
    `Source: SONDA, https://sonda.network/solana-validators-2026/, ${y.to.date}. The same as data: https://sonda.network/solana-validators-2026.json, https://sonda.network/solana-validators-2026.csv`,
  ];
  return new Response(`${parts.reduce((t, p, i) => `${t}${i ? (p.startsWith('- ') && parts[i - 1].startsWith('- ') ? '\n' : '\n\n') : ''}${p}`, '')}\n`);
};
