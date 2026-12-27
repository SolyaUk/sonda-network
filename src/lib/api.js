/**
 * The public API: what the server for assistants (mcp.js) answers, by a plain GET without a key.
 *   /api/find-validators?country=Japan&max_commission_pct=0&limit=5
 * A list is written with commas (hosting_providers=AWS,Hetzner). What is wrong with a request is
 * said in words with the status 400. The page /api/ and openapi.json are made from the same LIST.
 */
import { callTool, LIST } from './mcp.js';

export const pathOf = (name) => `/api/${name.replaceAll('_', '-')}`;
/** Everything that can be asked: { path, name, title, description, arguments: [[name, its schema, needed], ...] }. */
export const QUESTIONS = LIST.map(({ name, title, description, inputSchema: s }) => ({ path: pathOf(name), name, title, description, arguments: Object.entries(s.properties).map(([key, p]) => [key, p, (s.required || []).includes(key)]) }));

const HEAD = { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };
const send = (status, body, more = {}) => new Response(body == null ? null : `${JSON.stringify(body)}\n`, { status, headers: { ...HEAD, 'cache-control': status === 200 ? 'public, max-age=60' : 'no-store', ...more } });
const YES = { true: true, 1: true, yes: true, '': true, false: false, 0: false, no: false };

/** The words of an address as the values that a question takes. What does not fit stays a word, and the check of mcp.js names it. */
export function argumentsOf(schema, search) {
  const out = {};
  for (const key of new Set(search.keys())) {
    const p = schema.properties[key], all = search.getAll(key), one = all[0].trim();
    out[key] = !p ? one : p.type === 'array' ? all.flatMap(v => v.split(',')).map(v => v.trim()).filter(Boolean) : p.type === 'integer' || p.type === 'number' ? (one !== '' && Number.isFinite(Number(one)) ? Number(one) : one) : p.type === 'boolean' ? YES[one.toLowerCase()] ?? one : one;
  }
  return out;
}

export async function api({ request, env, params, waitUntil }) {
  if (request.method === 'OPTIONS') return send(204, null, { 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-allow-headers': '*', 'access-control-max-age': '86400' });
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(405, { error: 'Ask by GET.', about: 'https://sonda.network/api/' }, { allow: 'GET, HEAD, OPTIONS' });
  const name = String(params.tool || '').toLowerCase().replaceAll('-', '_'), tool = LIST.find(t => t.name === name);
  if (!tool) return send(404, { error: `There is no "${String(params.tool).slice(0, 60)}".`, known: LIST.map(t => pathOf(t.name)), about: 'https://sonda.network/api/' });
  const search = new URL(request.url).searchParams;
  if (search.size > 40) return send(400, { error: 'Too many arguments.' });
  // the same question within a minute is answered from the memory of this place of Cloudflare
  const store = globalThis.caches?.default, at = `https://sonda.network${pathOf(name)}?${new URLSearchParams([...search].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))}`, had = await store?.match(at).catch(() => null);
  if (had) return request.method === 'HEAD' ? new Response(null, had) : had;
  const r = await callTool(name, argumentsOf(tool.inputSchema, search), env, request);
  if (!r.isError) {
    const answer = send(200, r.structuredContent);
    if (store && waitUntil) waitUntil(store.put(at, answer.clone()).catch(() => {}));
    return answer;
  }
  const said = r.content[0].text, down = said.startsWith('The data of SONDA');
  return send(down ? 503 : 400, { error: said, about: `https://sonda.network/api/#${name.replaceAll('_', '-')}` }, down ? { 'retry-after': '60' } : {});
}
