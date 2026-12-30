/**
 * Names that are not shown. A validator names itself, and where the name breaks a rule below the
 * key of the node stands instead. Nothing else changes: the node stays in every list and count,
 * and its page says which rule it was. The rules in words: /methodology#names.
 */
const RULES = {
  'armed-group': 'It reads as the name of an armed group',
};
/** vote account -> the rule */
const NOT_SHOWN = new Map([
  ['B1WYgvQDukMuV9kpNnXg3BwA34Fjti7V6Bo7eiWSiNhQ', 'armed-group'],   // testnet
]);

/** Records of validators.json or rows of cards.json; changes them in place. */
export function hideNames(records) {
  for (const r of records || []) {
    const rule = NOT_SHOWN.get(r.vote_account ?? r.vote);
    if (!rule) continue;
    for (const key of ['name', 'website', 'details', 'logo', 'logo_v', 'icon_url']) if (key in r) r[key] = null;
    r.name_hidden = rule;
  }
  return records;
}

/** Why the name of a record is not shown, as a sentence without the full stop; empty for all others. */
export const whyHidden = (r) => RULES[r?.name_hidden] || '';
