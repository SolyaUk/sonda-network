/**
 * The words of a page (words/<page>.js) as HTML, Markdown, CSV and JSON. The function of Cloudflare
 * Pages writes the HTML into the slots [data-words] of the page and answers /<page>.json,
 * .md and .csv; the page of the Jito pool draws the same slots again when its data change.
 */
import { datasetOf, ldText } from './structured.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LINK = /\u0001([^\u0001-\u0003]*)\u0002([^\u0001-\u0003]*)\u0003/g;   // a word and where it leads (link() of words/base.js)
const CODE = /\u0004([^\u0004\u0005]*)\u0005/g;   // an option or a key (code() of words/base.js)
/** An address that is written out breaks after a slash and not in the middle of a word. */
const breaks = (word) => (/^https:\/\//.test(word) ? word.replace(/([^/:])\//g, '$1/<wbr>') : word);
const bold = (t) => esc(t).replace(/\[\[(.+?)\]\]/g, '<b>$1</b>').replace(LINK, (_, word, href) => `<a href="${href}"${/^https:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${breaks(word)}</a>`).replace(CODE, '<code>$1</code>');
const bare = (t) => t.replace(/\[\[(.+?)\]\]/g, '$1').replace(LINK, '$1').replace(CODE, '$1');
/** Sentences as HTML, the figures in bold. */
export const say = (sentences) => sentences.map(bold).join(' ');
const plain = (sentences) => sentences.map(bare).join(' ');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (at) => `${+at.slice(8, 10)} ${MONTHS[at.slice(5, 7) - 1]} ${at.slice(0, 4)}`;
const source = (w) => `SONDA, ${w.page}, ${day(w.at)}, ${w.at.slice(11, 16)} UTC`;
const show = ([key, , read], r) => (r[key] == null ? '' : read ? read(r[key]) : String(r[key]));

const COPY = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

/** columns: [key, title, how it is written, true when that is a word all the same (a date)]. */
function tableHtml({ columns, rows, name }) {
  const isWord = (c) => !c[2] || c[3];
  return `<details class="wd-table"><summary>${esc(name)}, as a table</summary><div class="wd-scroll"><table><thead><tr>${columns.map(c => `<th${isWord(c) ? '' : ' class="is-num"'}>${esc(c[1])}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${columns.map((c, i) => { const t = esc(show(c, r)); return `<td${isWord(c) ? '' : ' class="is-num"'}>${!i && r.href ? `<a href="${esc(r.href)}">${t}</a>` : t}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

/** What goes into the slots of the page: lead at the top, body at the end, and a slot for each question that has its own. */
export function slotsOf(w) {
  const out = { lead: say(w.lead), ...(w.head ? { head: esc(w.head) } : {}), ...(w.about ? { about: esc(plain([w.about])) } : {}) }, asks = w.asks.filter(a => !a[2]), files = `/${w.file}`, open = datasetOf(w.file, w.at);
  if (open) out.dataset = ldText(open);
  Object.assign(out, w.html);   // rows of a table that the page shows itself
  for (const [q, a, slot] of w.asks) if (slot) { out[slot] = say(a); out[`${slot}-title`] = esc(q); }   // a question that changes with the figures has its heading written too
  if (!w.table) return out;
  out.body = `${asks.length ? `<div class="wd-asks">${asks.map(([q, a]) => `<div><h2>${esc(q)}</h2><p>${say(a)}</p></div>`).join('')}</div>` : ''}${[w.table, ...(w.more || [])].filter(t => !t.drawn).map(tableHtml).join('')}
<p class="wd-cite"><span>${esc(source(w))} <button type="button" class="copy-btn" data-copy="${esc(source(w))}" data-tip="Copy, to name the source" aria-label="Copy the name of the source">${COPY}</button></span>${w.file ? ` <span>${w.table.history ? `Every epoch since ${esc(w.table.since)}: <a href="${files}.csv">CSV</a>. Same data: ` : `Same data: <a href="${files}.csv">CSV</a>, `}<a href="${files}.json">JSON</a>, <a href="${files}.md">Markdown</a></span>` : ''}</p>`;
  return out;
}

const cell = (t) => String(t).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ').replace(/</g, '&lt;');
const rowsText = (columns, rows) => `| ${columns.map(c => cell(c[1])).join(' | ')} |\n|${columns.map(() => '---').join('|')}|\n${rows.map(r => `| ${columns.map(c => cell(show(c, r))).join(' | ')} |`).join('\n')}\n\n`;
export function markdown(w) {
  const { columns, name } = w.table, rows = w.table.all || w.table.rows;
  const text = (a) => plain(a.map(t => t.replace(CODE, '`$1`'))).replace(/</g, '&lt;');   // a name with a tag in it stays a name
  return `# ${w.title}\n\n${w.about ? `${text([w.about])}\n\n` : ''}${text(w.lead)}\n\n${w.asks.map(([q, a]) => `## ${q}\n\n${text(a)}\n\n`).join('')}## ${w.table.all ? `${w.title}, all ${rows.length}` : name}\n\n${rowsText(columns, rows)}${(w.more || []).map(t => `## ${t.name}\n\n${rowsText(t.columns, t.rows)}`).join('')}${w.table.history ? `Every epoch since ${w.table.since}: https://sonda.network/${w.file}.csv\n` : ''}Source: ${source(w)}\nHow it is counted: https://sonda.network/methodology/\n`;
}

/** What a column is called in the files: a name of its own where the key only stands for one (a provider in the table of months). */
const fieldOf = (w, key) => w.table.named?.[key] ? w.table.named[key].toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') + '_pct' : key;
function records(w) {
  return (w.table.all || w.table.rows).map(({ href, ...r }) => (w.table.named ? Object.fromEntries(Object.entries(r).map(([k, v]) => [fieldOf(w, k), v])) : r));
}
/** A name chosen by an operator must not become a formula in a spreadsheet. */
const field = (v) => { if (v == null) return ''; const t = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v); return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function csv(w) {
  const rows = w.table.history?.() || records(w), keys = Object.keys(rows[0] || {});
  return `${keys.map(field).join(',')}\n${rows.map(r => keys.map(k => field(r[k])).join(',')).join('\n')}\n`;
}
export function json(w) {
  const rows = records(w);
  return `${JSON.stringify({ title: w.title, page: w.page, as_of: w.at, cluster: 'mainnet-beta', epoch: w.epoch, ...(w.about ? { about: plain([w.about]) } : {}), summary: plain(w.lead), questions: w.asks.map(([question, a]) => ({ question, answer: plain(a) })), rows, ...Object.fromEntries((w.more || []).map(t => [t.key, t.rows])), ...(w.table.history ? { every_epoch: `https://sonda.network/${w.file}.csv` } : {}), source: 'SONDA', how: 'https://sonda.network/methodology/', cite: `SONDA, ${w.page}, ${day(w.at)}` }).replace(/\},\{/g, '},\n{')}\n`;
}
