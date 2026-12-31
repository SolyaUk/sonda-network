/**
 * A validator's name as a sentence takes it: "zim.one | 0% fee + MEV" is zim.one there. Every thirteenth of them puts what it offers,
 * or its site, after a bar or a dash. The whole name stays at the top of its page and in every list.
 */
const TAIL = /\s+[|\u2502\u00b7\u2022]+\s*|\s+-\s+/u, OFFER = /%|\bfees?\b|\bAPY\b|\bMEV\b|^(validator|node|solana)\b/i;
export function said(full) {
  const head = String(full || '').split(TAIL)[0].trim();
  return head.length > 2 && head !== full && /\p{L}/u.test(head) && !OFFER.test(head) ? head : full;
}
