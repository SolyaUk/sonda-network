/**
 * What the operator of a validator should know today: current/<cluster>/todo.json of the collector,
 *   { meta, kinds: { offline: 54, ... }, validators: { "<vote>": [{ kind, text }] } }
 * the most urgent first. Who is not in the file has nothing to do. Kinds: offline, tips, ticket, subsidy,
 * upgrade, provider, program, votes, doublezero, pool, maintenance. Where the file does not exist yet, nothing is said.
 */
import { copyButtonHtml, esc } from './ui.js';
import { loadIfAny } from './load.js';
import { plainWork } from './notices.js';

/** Bad now, bad soon, good to know. */
const TONE = { offline: 'bad', tips: 'bad', ticket: 'bad', provider: 'bad', subsidy: 'todo', upgrade: 'todo', program: 'todo', votes: 'todo', doublezero: 'todo', pool: 'todo', maintenance: '' };
export const toneOf = (kind) => TONE[kind] ?? '';
export const fetchTodo = (cluster) => loadIfAny(`/current/${cluster}/todo.json`).then(d => (d?.validators ? d : null)).catch(() => null);
/** Its lines, [] for nothing to do, null while the file is not known. */
export const todoFor = (file, vote) => (file ? (file.validators[vote] || []).filter(x => x?.text) : null);

/** A command inside a sentence stands apart and can be copied: "One command does that, ...: doublezero-solana feeds ... -k IDENTITY_KEYPAIR. It pays ..." */
const withCommand = (text) => { const m = /\bdoublezero-solana [^.]+/.exec(text); return m ? `${esc(text.slice(0, m.index))}<code>${esc(m[0])}</code>${copyButtonHtml(m[0], 'Copy the command')}${esc(text.slice(m.index + m[0].length))}` : esc(text); };
export function todoHtml(lines) {
  if (!lines) return '';
  return `<div class="us-head"><span class="v-card-tag">For the operator</span></div>${lines.length ? `<ul class="td-list">${lines.map(x => `<li class="is-${toneOf(x.kind) || 'plain'}">${withCommand(x.kind === 'provider' || x.kind === 'maintenance' ? plainWork(x.text) : x.text)}</li>`).join('')}</ul>` : '<p class="us-text td-none"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>Nothing to do today</p>'}`;
}
