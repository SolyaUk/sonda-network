/** What is new on the site as an Atom feed: one entry for every day. */
import { NEWS } from '../data/news.js';

const SITE = 'https://sonda.network', esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const at = (day) => `${day}T12:00:00Z`;
const body = (n) => `${n.big.length ? `<ul>${n.big.map(([name, what, href]) => `<li><a href="${SITE}${href}">${esc(name)}</a>. ${esc(what)}</li>`).join('')}</ul>` : ''}${n.small.length ? `<ul>${n.small.map(t => `<li>${typeof t === 'string' ? esc(t) : `<a href="${t[1]}">${esc(t[0])}</a>`}</li>`).join('')}</ul>` : ''}`;
const title = (n) => { const names = n.big.map(b => b[0]); return names.length > 3 ? `${names.slice(0, 3).join(', ')} and more` : names.join(', ') || n.small.map(t => (typeof t === 'string' ? t : t[0])).join(', '); };

export const GET = () => new Response(`<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>What is new on SONDA</title>
<link href="${SITE}/changelog/"/>
<link rel="self" type="application/atom+xml" href="${SITE}/changelog.xml"/>
<id>${SITE}/changelog/</id>
<updated>${at(NEWS[0].day)}</updated>
<author><name>SONDA</name><uri>${SITE}</uri></author>
${NEWS.map(n => `<entry>
<title>${esc(title(n))}</title>
<link href="${SITE}/changelog/#${n.day}"/>
<id>${SITE}/changelog/#${n.day}</id>
<updated>${at(n.day)}</updated>
<content type="html">${esc(body(n))}</content>
</entry>`).join('\n')}
</feed>
`, { headers: { 'content-type': 'application/atom+xml; charset=utf-8' } });
