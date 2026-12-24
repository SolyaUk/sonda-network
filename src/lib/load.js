/**
 * Files of data.sonda.network. The server lets a browser keep a file for a minute and answers
 * "not changed" to a question about a file the browser already has, so:
 *   the first time a page needs a file it takes the copy of the browser while that is less
 *   than a minute old: walking from page to page does not load the same figures again;
 *   when the page asks again, or is reloaded, the server is asked every time and sends the
 *   file only when there is a new one.
 * The head of the page (BaseLayout) asks for its first files before the scripts arrive and
 * leaves the answers in window.sondaEarly.
 */
export const R2_BASE = 'https://data.sonda.network';

const asked = new Set();
/** The answer to a request for `path`, such as "/current/testnet/validators.json". */
export async function load(path) {
  const url = R2_BASE + path, again = asked.has(url), early = window.sondaEarly?.[url];
  asked.add(url);
  if (early) {
    delete window.sondaEarly[url];
    const res = await early.catch(() => null);
    if (res?.ok) return res;
  }
  const reloaded = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  return fetch(url, { cache: again || early || reloaded ? 'no-cache' : 'default' });
}

export async function loadJson(path) {
  const res = await load(path);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}`);
  return res.json();
}
/** null when there is no such file (yet) or it could not be read. */
export const loadIfAny = (path) => loadJson(path).catch(() => null);
