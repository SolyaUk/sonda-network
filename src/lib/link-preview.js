/**
 * What a link to one validator or one provider says in posts and chats. These pages are filled by
 * scripts in the browser, and programs that draw previews run no scripts: all they saw was
 * "Validator". For them a function of Cloudflare Pages (functions/) writes the name and the main
 * figures into the head and the heading, from current/<cluster>/cards.json. People get the page as it is, and so
 * does everyone when anything here fails. The same file gives search engines the list of these
 * pages: they are one file each, so the sitemap made with the site cannot name them.
 */
import { findCard, pctShort as pct, providerTitle, readCards, shortKey, solShort, validatorTitle } from './cards.js';
import { CLUSTERS, clusterInText, stakeOwner } from './clusters.js';

const SITE = 'https://sonda.network', DATA = 'https://data.sonda.network';
const PREVIEWS = /bot\b|bot[/;) ]|crawl|spider|preview|facebookexternalhit|facebookcatalog|meta-external|whatsapp|telegram|discord|slack|skype|viber|embed|unfurl|mastodon|pinterest|vkshare|iframely/i;

const slug = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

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
  return { name: r.name || shortKey(r.vote), title: validatorTitle({ ...r, key: r.vote }, cluster), text: `${facts.join('. ')}.`, path: `/validator/?id=${encodeURIComponent(r.vote)}` };
}

/** The same for a hosting provider; slugs are those of the site. */
export function providerPreview(rows, wanted, cluster) {
  const mine = rows.filter(r => r.provider && slug(r.provider) === wanted);
  if (!mine.length) return null;
  const stake = mine.reduce((a, r) => a + (r.stake_pct || 0), 0), cities = new Map();
  for (const r of mine) if (r.city) cities.set(r.city, (cities.get(r.city) || 0) + (r.stake_pct || 0));
  const top = [...cities].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c);
  return { name: mine[0].provider, title: providerTitle(mine[0].provider), text: `${count(mine.length, 'validator')} with ${pct(stake)} of ${stakeOwner(cluster)} stake${cities.size > 1 ? ` in ${count(cities.size, 'city', 'cities')}, most of it in ${top.join(', ')}` : top.length ? ` in ${top[0]}` : ''}. With its outages, the history of its stake and the opinion of stake pools about every city.`, path: `/datacenter/?provider=${encodeURIComponent(wanted)}` };
}

const find = {
  validator: (rows, q, cluster) => validatorPreview(rows, q.get('id'), cluster),
  datacenter: (rows, q, cluster) => providerPreview(rows, q.get('provider'), cluster),
};

const askCards = (env, cluster, seconds) => fetch(`${env?.DATA_URL || DATA}/current/${cluster}/cards.json`, { cf: { cacheTtl: seconds, cacheEverything: true }, signal: AbortSignal.timeout(3000) });

/** Addresses of the pages of every validator and provider of mainnet, as a sitemap. */
export function sitemapOf(rows) {
  const providers = [...new Set(rows.map(r => r.provider && slug(r.provider)).filter(Boolean))].sort();
  const paths = [...rows.map(r => `/validator/?id=${encodeURIComponent(r.vote)}`), ...providers.map(p => `/datacenter/?provider=${encodeURIComponent(p)}`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
}

/** The handler of /sitemap-live.xml. An empty list would tell search engines that the pages are gone, so without data it asks them to come later. */
export async function liveSitemap({ env }) {
  try {
    const res = await askCards(env, CLUSTERS[0], 600), rows = res.ok ? readCards(await res.json()) : [];
    if (rows.length) return new Response(sitemapOf(rows), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  } catch { /* the answer is below */ }
  return new Response('The list is not available now, please come later.\n', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '3600', 'cache-control': 'no-store' } });
}

/** A handler of Cloudflare Pages for one of the two pages. */
export function linkPreview(page) {
  return async ({ request, next, env }) => {
    const shell = await next();
    try {
      if (!PREVIEWS.test(request.headers.get('user-agent') || '') || shell.status !== 200 || !shell.headers.get('content-type')?.includes('text/html')) return shell;
      const q = new URL(request.url).searchParams, asked = q.get('cluster'), cluster = CLUSTERS.includes(asked) ? asked : CLUSTERS[0];
      const res = await askCards(env, cluster, 60);
      const card = res.ok ? find[page](readCards(await res.json()), q, cluster) : null;
      if (!card) return shell;
      const { title } = card, address = `${SITE}${card.path}${cluster === CLUSTERS[0] ? '' : `&cluster=${cluster}`}`, set = (name, value) => ({ element(e) { e.setAttribute(name, value); } });
      const out = new HTMLRewriter()
        .on('head > title', { element(e) { e.setInnerContent(title); } })
        .on('meta[property="og:title"], meta[name="twitter:title"], meta[property="og:image:alt"]', set('content', title))
        .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set('content', card.text))
        // the heading and the first lines of the page too: some search engines and assistants run no scripts either
        .on('#v-name, #dc-name', { element(e) { e.setInnerContent(card.name); } })
        .on('#v-loading, #dc-loading', { element(e) { e.setInnerContent(card.text); } })
        .on('head', { element(e) { e.append(`<link rel="canonical" href="${address.replace(/&/g, '&amp;')}"><meta property="og:url" content="${address.replace(/&/g, '&amp;')}">`, { html: true }); } })
        .transform(shell);
      out.headers.delete('etag');   // it is the mark of the page without these words
      return out;
    } catch {
      return shell;
    }
  };
}
