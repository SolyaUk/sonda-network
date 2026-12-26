/**
 * The pages of one validator and one provider are one file each, filled by scripts in the browser.
 * A function of Cloudflare Pages (functions/) writes the name, the main figures and, for a provider,
 * the list of its validators into the page before it leaves the server, from
 * current/<cluster>/cards.json: the same for people, for search engines and for programs that draw
 * previews of links in posts and chats. When anything here fails, everybody gets the page as it is.
 * The same file gives search engines the list of these pages, which the sitemap made with the site
 * cannot name.
 */
import { cardName, findCard, pctShort as pct, providerTitle, readCards, solShort, townOf, validatorTitle } from './cards.js';
import { CLUSTERS, clusterInText, stakeOwner } from './clusters.js';
import { eventsOf, feedUrl, newsOf } from './events.js';
import { grouped, order } from './plain.js';
import { crumbsOf, ldText } from './structured.js';
import { WEEK_ID, weekPath } from './week.js';
import { slotsOf } from './words-html.js';
import { providerWords, validatorWords, WORDS } from './words.js';

const SITE = 'https://sonda.network', DATA = 'https://data.sonda.network';

const slug = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const count = (n, one, many = `${one}s`) => `${grouped(n)} ${n === 1 ? one : many}`;

/** Title, text and address of one validator; id is a vote account or an identity. */
export function validatorPreview(rows, id, cluster) {
  const r = findCard(rows, id);
  if (!r) return null;
  const where = cluster === 'alpenglow-community' ? 'the community cluster of Solana' : `Solana ${clusterInText(cluster)}`;
  const facts = [`Stake ${solShort(r.stake_sol)} SOL, number ${r.stake_rank} of ${rows.length} on ${where}`];
  if (r.delinquent) facts.push('Not voting now');
  if (r.shared_fate_pct != null) facts.push(`Shares its risk with ${pct(r.shared_fate_pct, 1)} of stake`);
  if (r.online_90d_pct != null) facts.push(`Online ${pct(r.online_90d_pct)} of the last 90 days`);
  if (cluster === 'mainnet-beta' && r.commission_pct != null) facts.push(`Fees: ${pct(r.commission_pct)} of rewards${r.mev_commission_pct != null ? `, ${pct(r.mev_commission_pct)} of MEV` : ''}`);
  if (r.checks_passed != null) facts.push(`Checks passed: ${r.checks_passed} of ${r.checks_passed + (r.checks_failed || 0)}`);
  return { name: cardName(r), title: validatorTitle({ ...r, key: r.identity || r.vote }, cluster), text: `${facts.join('. ')}.`, vote: r.vote, path: `/validator/?id=${encodeURIComponent(r.vote)}`, picture: `og/${cluster}/${r.vote}.jpg` };
}

/** The same for a hosting provider; slugs are those of the site. */
export function providerPreview(rows, wanted, cluster) {
  const mine = rows.filter(r => r.provider && slug(r.provider) === wanted);
  if (!mine.length) return null;
  const stake = mine.reduce((a, r) => a + (r.stake_pct || 0), 0), cities = new Map();
  for (const r of mine) { const c = townOf(r); if (c) cities.set(c, (cities.get(c) || 0) + (r.stake_pct || 0)); }
  const top = [...cities].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c);
  return { name: mine[0].provider, title: providerTitle(mine[0].provider), text: `${count(mine.length, 'validator')} with ${pct(stake)} of ${stakeOwner(cluster)} stake${cities.size > 1 ? ` in ${count(cities.size, 'city', 'cities')}, most of it in ${top.join(', ')}` : top.length ? ` in ${top[0]}` : ''}. With its outages, the history of its stake and the opinion of stake pools about every city.`, path: `/datacenter/?provider=${encodeURIComponent(wanted)}`, picture: `og/${cluster}/providers/${wanted}.jpg` };
}

const ask = (env, name, seconds, wait) => fetch(`${env?.DATA_URL || DATA}/${name}.json`, { cf: { cacheTtl: seconds, cacheEverything: true }, signal: AbortSignal.timeout(wait) });

/** Pages with figures of their own, which change every day: here with the day of the data. The one for a pool is not linked anywhere yet. */
const MAIN = Object.keys(WORDS).filter(p => p !== '/jagpool/');
/** Only the last twelve weeks: older ones look alike to a search engine, and the page of this week leads to them. */
const weekUrls = (index) => (index?.weeks || []).filter(w => WEEK_ID.test(w.week)).sort((a, b) => order(b.week, a.week)).slice(0, 12).map(w => `<url><loc>${SITE}${weekPath(w.week)}</loc><lastmod>${w.to}</lastmod></url>`);
/** Addresses of these pages, of the page of every validator and of every provider with three validators or more, mainnet, as a sitemap. */
export function sitemapOf(rows, at, index = null) {
  const hosts = new Map(), on = /^\d{4}-\d\d-\d\d/.test(at || '') ? `<lastmod>${at.slice(0, 10)}</lastmod>` : '';
  for (const r of rows) if (r.provider && slug(r.provider)) hosts.set(slug(r.provider), (hosts.get(slug(r.provider)) || 0) + 1);
  const paths = [...MAIN, ...rows.map(r => `/validator/?id=${encodeURIComponent(r.vote)}`), ...[...hosts].filter(([, n]) => n > 2).map(([p]) => p).sort().map(p => `/datacenter/?provider=${encodeURIComponent(p)}`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...paths.map(p => `<url><loc>${SITE}${p}</loc>${on}</url>`), ...weekUrls(index)].join('\n')}\n</urlset>\n`;
}

/** The handler of /sitemap-live.xml. An empty list would tell search engines that the pages are gone, so without data it asks them to come later. */
export async function liveSitemap({ env }) {
  try {
    const [res, weeks] = await Promise.all([ask(env, `current/${CLUSTERS[0]}/cards`, 600, 3000), ask(env, `epochs/${CLUSTERS[0]}/weeks/index`, 3600, 3000).then(r => (r.ok ? r.json() : null)).catch(() => null)]), cards = res.ok ? await res.json() : null, rows = readCards(cards);
    if (rows.length) return new Response(sitemapOf(rows, cards.meta?.timestamp, weeks), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  } catch { /* the answer is below */ }
  return new Response('The list is not available now, please come later.\n', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '3600', 'cache-control': 'no-store' } });
}

const WAIT = 1500;
const find = {
  validator: (rows, meta, q, cluster) => { const p = validatorPreview(rows, q.get('id'), cluster); return p && { ...p, words: validatorWords(findCard(rows, q.get('id')), rows, meta, cluster) }; },
  datacenter: (rows, meta, q, cluster, outages) => { const id = q.get('provider'), p = providerPreview(rows, id, cluster); return p && { ...p, words: providerWords(rows.filter(r => r.provider === p.name), rows, meta, cluster, outages) }; },
};

/** The picture of this very page, drawn by the backend (link_cards.py): its address, or null while there is none. */
async function pictureOf(env, path) {
  try {
    const res = await fetch(`${env?.DATA_URL || DATA}/${path}`, { method: 'HEAD', cf: { cacheTtl: 900, cacheEverything: true }, signal: AbortSignal.timeout(800) });
    // a new drawing gets a new address: messengers keep a picture for weeks
    return res.ok ? `${DATA}/${path}?v=${(res.headers.get('etag') || res.headers.get('last-modified') || '1').replace(/\W/g, '').slice(-10)}` : null;
  } catch { return null; }
}

const plainText = (t) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** The last events of a validator as a list, for those who read the page without its scripts; '' without a file. */
async function eventsHtml(env, vote) {
  try {
    const res = await ask(env, `epochs/${CLUSTERS[0]}/timeline/${vote}`, 600, 800);
    return res.ok ? `<ol>${newsOf(eventsOf(await res.json())).slice(0, 20).map(e => `<li>${e.date}: ${plainText(e.text)}</li>`).join('')}</ol>` : '';
  } catch { return ''; }
}

/** A handler of Cloudflare Pages for one of the two pages. */
export function linkPreview(page) {
  return async ({ request, next, env }) => {
    const q = new URL(request.url).searchParams, asked = q.get('cluster'), cluster = CLUSTERS.includes(asked) ? asked : CLUSTERS[0];
    const shell = await next();
    try {
      if (!q.get(page === 'validator' ? 'id' : 'provider') || shell.status !== 200 || !shell.headers.get('content-type')?.includes('text/html')) return shell;
      // outages of a provider are kept for mainnet; without them the rest is still said
      const [res, more] = await Promise.all([ask(env, `current/${cluster}/cards`, 60, WAIT), page === 'datacenter' && cluster === CLUSTERS[0] ? ask(env, `epochs/${cluster}/outages`, 600, WAIT).then(r => (r.ok ? r.json() : null)).catch(() => null) : null]);
      const cards = res.ok ? await res.json() : null, card = cards && find[page](readCards(cards), cards.meta || {}, q, cluster, more);
      if (!card) return shell;
      const own = card.vote && cluster === CLUSTERS[0], [picture, events] = await Promise.all([pictureOf(env, card.picture), own ? eventsHtml(env, card.vote) : '']);
      const { title } = card, address = `${SITE}${card.path}${cluster === CLUSTERS[0] ? '' : `&cluster=${cluster}`}`, slots = slotsOf(card.words), set = (name, value) => ({ element(e) { e.setAttribute(name, value); } });
      const out = new HTMLRewriter()
        .on('head > title', { element(e) { e.setInnerContent(title); } })
        .on('meta[property="og:title"], meta[name="twitter:title"], meta[property="og:image:alt"]', set('content', title))
        .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set('content', card.text))
        .on('meta[property="og:image"], meta[name="twitter:image"]', { element(e) { if (picture) e.setAttribute('content', picture); } })
        .on('#v-name, #dc-name', { element(e) { e.setInnerContent(card.name); } })
        .on('#ld-way', { element(e) { e.setInnerContent(ldText(crumbsOf(`/${page}/`, [card.name, address.slice(SITE.length)])), { html: true }); } })
        // the first words stand where the page says that it loads, and go when the figures are drawn
        .on('#v-loading, #dc-loading', { element(e) { e.setInnerContent(`<p>${slots.lead}</p>`, { html: true }); } })
        .on('[data-words="body"]', { element(e) { if (!card.words.table) return; e.setInnerContent(slots.body, { html: true }); e.removeAttribute('hidden'); if (cluster !== CLUSTERS[0]) e.setAttribute('data-of', cluster); } })
        .on('#v-timeline', { element(e) { if (events) e.setInnerContent(events, { html: true }); } })
        .on('head', { element(e) { if (own) e.append(`<link rel="alternate" type="application/atom+xml" title="${plainText(card.name)}: what happened to this validator" href="${feedUrl(card.vote)}">`, { html: true }); e.append(`<link rel="canonical" href="${address.replace(/&/g, '&amp;')}"><meta property="og:url" content="${address.replace(/&/g, '&amp;')}">`, { html: true }); } })
        .transform(shell);
      out.headers.delete('etag');   // it is the mark of the page without these words
      return out;
    } catch {
      return shell;
    }
  };
}
