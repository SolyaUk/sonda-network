/** The year 2026 as open data: what /solana-validators-2026/ is drawn from, with its words. */
import y from '../data/year-2026.json';
import { answerOf, monthRows, yearWords } from '../lib/year.js';

const plain = answerOf;
export const GET = () => {
  const w = yearWords(y);
  return new Response(`${JSON.stringify({ title: w.title, page: 'https://sonda.network/solana-validators-2026/', as_of: y.to.date, complete: y.complete, cluster: 'mainnet-beta', summary: plain(w.lead), questions: w.asks.map(([question, a]) => ({ question, answer: plain(a) })), months: monthRows(y), ...y, source: 'SONDA', cite: `SONDA, https://sonda.network/solana-validators-2026/, ${y.to.date}` })}\n`);
};
