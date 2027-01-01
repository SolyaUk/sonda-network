/**
 * Cloudflare Pages: writes the words of a page into its slots before it leaves the server, the
 * same for everybody, and answers /<page>.json, .md and .csv. The charts are drawn by scripts
 * in the browser; search engines and assistants mostly run none, and this is what they read.
 *
 * The words are made once in five minutes in each place of Cloudflare and kept there. When
 * the data do not come in time or anything here fails, the page goes out without them.
 */
import { OF_EVERY } from './clusters.js';
import { jitoRows, jitoVerdictText, weekPage, WORDS, wordsOf } from './words.js';
import { csv, json, markdown, slotsOf } from './words-html.js';
import { crumbsOf, ldText } from './structured.js';
import { weekPath } from './week.js';
import { readCards, shortKey } from './cards.js';
import { idsOf, previewOf } from './compare.js';
import months from '../data/past-months.json';
import past from '../data/past-lines.json';
import early from '../data/past-2021.json';

const DATA = 'https://data.sonda.network', KEEP = 300, WAIT = 2500;
const FILES = new Map(Object.entries(WORDS).map(([path, w]) => [w.file, path]));
const KINDS = { json: ['application/json', json], md: ['text/markdown', markdown], csv: ['text/csv', csv] };

const ask = async (env, name) => {
  const res = await fetch(`${env?.DATA_URL || DATA}/${name}.json`, { cf: { cacheTtl: 60, cacheEverything: true }, signal: AbortSignal.timeout(WAIT) });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
};
async function wordsFor(path, env) {
  // a file with a question mark may be missing: the words do without it
  const names = Object.entries(WORDS[path].read), data = await Promise.all(names.map(([, name]) => (name.startsWith('?') ? ask(env, name.slice(1)).catch(() => null) : ask(env, name))));
  return wordsOf(path, { months, past, early, ...Object.fromEntries(names.map(([k], i) => [k, data[i]])) });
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
  if (!WORDS[path] || shell.status !== 200 || !shell.headers.get('content-type')?.includes('text/html') || (cluster && cluster !== 'mainnet-beta' && OF_EVERY.test(path))) return shell;
  try {
    const id = path === '/jito-stake-pool/' ? url.searchParams.get('id') : null, ids = path === '/compare/' ? idsOf(url.searchParams.get('ids')) : [];
    // a link to one validator or to a comparison says in its preview what it is about
    const own = id ? ofValidator(id, env) : ids.length > 1 ? ask(env, WORDS[path].read.cards).then(d => previewOf(readCards(d), ids)) : null;
    const made = Promise.all([kept(`${WORDS[path].file}.slots`, async () => { const w = await wordsFor(path, env); return w ? JSON.stringify(slotsOf(w)) : null; }, ctx), own?.catch(() => null)]);
    const [text, one] = await Promise.race([made, new Promise((_, no) => { setTimeout(() => no(new Error('late')), WAIT); })]);
    if (!text) return shell;
    const slots = JSON.parse(text), rewriter = new HTMLRewriter().on('[data-words]', { element(e) { const html = slots[e.getAttribute('data-words')]; if (!html) return; e.setInnerContent(html, { html: true }); e.removeAttribute('hidden'); } });
    const set = (value) => ({ element(e) { e.setAttribute('content', value); } }), title = one?.title || (slots.head && bareText(slots.head));   // a title with the month in it: a build may be weeks old
    if (title) rewriter.on('head > title', { element(e) { e.setInnerContent(title); } }).on('meta[property="og:title"], meta[name="twitter:title"], meta[property="og:image:alt"]', set(title));
    if (one) rewriter.on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set(one.text));
    const out = rewriter.transform(shell);
    out.headers.delete('etag');   // it is the mark of the page without these words
    return out;
  } catch {
    return shell;
  }
}

/** The text that stands in the head for a page: plain, without the marks of the words. */
const bareText = (html) => html.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** /week/<year>-W<nn>/: one finished week. The page is that of the last seven days, with the words, the title and the address of this one. */
export async function weekAnswer(ctx) {
  const { request, env, next } = ctx, url = new URL(request.url), id = url.pathname.match(/^\/week\/(20\d\d-W\d\d)(\/?)$/);
  if (!id) return /^\/week\/?$/.test(url.pathname) ? answer(ctx) : next();
  if (!id[2]) return Response.redirect(`${url.origin}${weekPath(id[1])}${url.search}`, 308);
  const shell = await env.ASSETS.fetch(new Request(new URL('/week/', url), { headers: request.headers })), address = `https://sonda.network${weekPath(id[1])}`;
  if (shell.status !== 200) return shell;
  try {
    const text = await kept(`week-${id[1]}.page`, async () => {
      const [week, flow] = await Promise.all([ask(env, `epochs/mainnet-beta/weeks/${id[1]}`), ask(env, 'epochs/mainnet-beta/stake_flow').catch(() => null)]), w = weekPage({ week, flow }, id[1]);
      return w ? JSON.stringify({ title: w.title, slots: slotsOf({ ...w, file: null, page: address, at: new Date(w.at).toISOString() }) }) : null;
    }, ctx);
    const { title, slots } = JSON.parse(text), set = (name, value) => ({ element(e) { e.setAttribute(name, value); } }), about = bareText(slots.lead);
    const out = new HTMLRewriter()
      .on('[data-words]', { element(e) { const html = slots[e.getAttribute('data-words')]; if (!html) return; e.setInnerContent(html, { html: true }); e.removeAttribute('hidden'); } })
      .on('#wk-h1', { element(e) { e.setInnerContent(title); } })
      .on('head > title', { element(e) { e.setInnerContent(`${title} | SONDA`); } })
      .on('meta[property="og:title"], meta[name="twitter:title"], meta[property="og:image:alt"]', set('content', `${title} | SONDA`))
      .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set('content', about.length > 300 ? `${about.slice(0, 297).replace(/\s\S*$/, '')}...` : about))
      .on('link[rel="canonical"]', set('href', address)).on('meta[property="og:url"]', set('content', address))
      // the files are those of the last seven days
      .on('link[rel="alternate"][href^="/week."], script[data-words="dataset"]', { element(e) { e.remove(); } })
      .on('#ld-way', { element(e) { e.setInnerContent(ldText(crumbsOf('/week/', [title.replace(/^Solana validator news, /, '').replace(/^./, c => c.toUpperCase()), weekPath(id[1])])), { html: true }); } })
      .transform(shell);
    out.headers.delete('etag');
    return out;
  } catch (e) {
    // no such week: a page that is not there
    if (/: 404$/.test(e?.message)) { const none = await env.ASSETS.fetch(new URL('/404.html', url)); return new Response(none.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } }); }
    return shell;
  }
}
