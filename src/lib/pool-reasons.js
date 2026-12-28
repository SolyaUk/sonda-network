/**
 * xSHIN gives its reasons as free text. They are shown as the pool states them, except the
 * blacklist ones, which name other validators and groups: those read "blacklisted by the
 * pool". The text comes from a third party, so it is cut to a sane length; callers escape it.
 */
export function shinobiReasons(list) {
  const out = (Array.isArray(list) ? list : []).map(t => {
    const s = String(t || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/^blacklisted/i.test(s)) return 'blacklisted by the pool';
    const cut = s.length > 70 ? `${s.slice(0, 67)}...` : s;
    return cut.charAt(0).toLowerCase() + cut.slice(1);
  }).filter(Boolean);
  return [...new Set(out)];
}
