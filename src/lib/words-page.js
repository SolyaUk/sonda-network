/**
 * Cloudflare Pages: writes the words of a page into its slots before it leaves the server, the
 * same for everybody, and answers /<page>.json, .md and .csv. The charts are drawn by scripts
 * in the browser; search engines and assistants mostly run none, and this is what they read.
 *
 * The words are made once in five minutes in each place of Cloudflare and kept there. When
 * the data do not come in time or anything here fails, the page goes out without them.
 */
import { jitoRows, jitoVerdictText, WORDS, wordsOf } from './words.js';
import { csv, json, markdown, slotsOf } from './words-html.js';
import { shortKey } from './cards.js';
import months from '../data/past-months.json';
import past from '../data/past-lines.json';

const DATA = 'https://data.sonda.network', KEEP = 300, WAIT = 2500;
const FILES = new Map(Object.entries(WORDS).map(([path, w]) => [w.file, path]));
const KINDS = { json: ['application/json', json], md: ['text/markdown', markdown], csv: ['text/csv', csv] };

const ask = async (env, name) => {
  const res = await fetch(`${env?.DATA_URL || DATA}/${name}.json`, { cf: { cacheTtl: 60, cacheEverything: true }, signal: AbortSignal.timeout(WAIT) });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
};
async function wordsFor(path, env) {
  const names = Object.entries(WORDS[path].read), data = await Promise.all(names.map(([, name]) => ask(env, name)));
  return wordsOf(path, { months, past, ...Object.fromEntries(names.map(([k], i) => [k, data[i]])) });
}

/** What `make` returns, a text, from the memory of this place of Cloudflare or anew. */
async function kept(key, make, ctx) {
  const store = globalThis.caches?.default, at = new Request(`https://sonda.network/__words/${key}`), had = await store?.match(at).catch(() => null);
  if (had) return had.text();
  const text = await make();
  if (text && store) ctx.waitUntil(store.put(at, new Response(text, { headers: { 'cache-control': `public, max-age=${KEEP}` } })).catch(() => {}));
  return text;
}

async function fileAnswer(path, kind, ctx) {
  const [type, write] = KINDS[kind], file = WORDS[path].file;
  try {
    const text = await kept(`${file}.${kind}`, async () => { const w = await wordsFor(path, ctx.env); return w ? write(w) : null; }, ctx);
    if (text) return new Response(text, { headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': `public, max-age=${KEEP}`, 'access-control-allow-origin': '*', link: `<https://sonda.network${path}>; rel="canonical"`, 'x-content-type-options': 'nosniff' } });
  } catch { /* the answer is below */ }
  return new Response('The data are not available now, please come later.\n', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '300', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
}

/** /jito-stake-pool/?id=<vote account>: a link to one validator says in its preview what happens to it. */
async function ofValidator(id, env) {
  const d = jitoRows(await ask(env, WORDS['/jito-stake-pool/'].read.jito)), x = d.forecast && d.rows.find(r => r.vote === id);
  if (!x) return null;
  const name = x.name || shortKey(x.vote), text = jitoVerdictText(x, d);
  return { title: `${name} ${text.split(':')[0].split('.')[0]} | SONDA`, text: `${name} ${text}. If everybody else stays as they are, at the scoring of epoch ${d.scoring_epoch}.` };
}

export async function answer(ctx) {
  const { request, env, next } = ctx, url = new URL(request.url), file = url.pathname.match(/^\/((?:in\/)?[a-z-]+)\.(json|md|csv)$/);
  if (file && FILES.has(file[1])) return fileAnswer(FILES.get(file[1]), file[2], ctx);
  if (request.method === 'HEAD') return next();   // there is no page to write into
  const shell = await next(), path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`, cluster = url.searchParams.get('cluster');
  if (!WORDS[path] || shell.status !== 200 || !shell.headers.get('content-type')?.includes('text/html') || (cluster && cluster !== 'mainnet-beta')) return shell;
  try {
    const id = path === '/jito-stake-pool/' ? url.searchParams.get('id') : null;
    const made = Promise.all([kept(`${WORDS[path].file}.slots`, async () => { const w = await wordsFor(path, env); return w ? JSON.stringify(slotsOf(w)) : null; }, ctx), id ? ofValidator(id, env).catch(() => null) : null]);
    const [text, one] = await Promise.race([made, new Promise((_, no) => { setTimeout(() => no(new Error('late')), WAIT); })]);
    if (!text) return shell;
    const slots = JSON.parse(text), rewriter = new HTMLRewriter().on('[data-words]', { element(e) { const html = slots[e.getAttribute('data-words')]; if (!html) return; e.setInnerContent(html, { html: true }); e.removeAttribute('hidden'); } });
    if (one) {
      const set = (value) => ({ element(e) { e.setAttribute('content', value); } });
      rewriter.on('head > title', { element(e) { e.setInnerContent(one.title); } }).on('meta[property="og:title"], meta[name="twitter:title"], meta[property="og:image:alt"]', set(one.title)).on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set(one.text));
    }
    const out = rewriter.transform(shell);
    out.headers.delete('etag');   // it is the mark of the page without these words
    return out;
  } catch {
    return shell;
  }
}
