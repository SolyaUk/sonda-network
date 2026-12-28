/** Words of /where: places for a node. */
import { countryName } from '../countries.js';
import { ENOUGH, STEADY, togetherIn, YEARS } from '../place-limits.js';
import { spanText } from '../status.js';
import { C, cityName, hostName, inPlaceOf, known, list, NOW, num, one, PAST, providerLink, speaker, up, word } from './base.js';

/** The first lines of /where/: how different places are, how many there are and how many are good at everything. average: shared risk of the network. */
export function placesLead(places, average) {
  const enough = places.filter(p => p.watched >= ENOUGH), told = enough.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  const best = enough.filter(p => p.shared_fate_pct != null && average != null && p.shared_fate_pct < average && p.offline_90d_min != null && p.offline_90d_min <= STEADY && togetherIn(p)?.events === 0), out = [];
  const at = (p) => `${hostName(p.provider)} in ${inPlaceOf(cityName(p.city), p.country_code)}`;
  if (told.length > 5) {
    const most = told[told.length - 1];
    out.push(`A validator at ${at(most)} shares its provider or its country with [[${one(most.shared_fate_pct)}]] of all Solana stake, one at ${at(told[0])} with [[${one(told[0].shared_fate_pct)}]].`);
  }
  out.push(`Of [[${num(enough.length)}]] places with enough validators to compare, [[${num(best.length)}]] pass every check.`);
  return out;
}

/** Places that nobody saw down for two years: how many there are and the larger ones, provider by provider. */
function steadyFor(places) {
  const calm = places.filter(p => p.since_2024?.events === 0 && p.since_2024.days >= YEARS && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => b.validators - a.validators), by = new Map();
  if (calm.length < 3) return null;
  for (const p of calm.slice(0, 7)) by.set(p.provider, [...(by.get(p.provider) || []), inPlaceOf(cityName(p.city), p.country_code)]);
  return [`[[${up(word(calm.length))}]] places have gone two years without a single outage that hit several validators at once.`, `Among them are ${list([...by].map(([provider, cities]) => `${hostName(provider)} in ${list(cities)}`))}.`, 'The past of a place promises nothing for a new server.'];
}

function where({ outages, summary }) {
  const all = outages?.places || [], enough = all.filter(p => p.shared_fate_pct != null && p.validators >= ENOUGH && known(p.provider) && p.city).sort((a, b) => a.shared_fate_pct - b.shared_fate_pct);
  if (enough.length < 8) return null;
  const calm = steadyFor(all);
  return {
    title: 'Places for a Solana node compared', at: outages.meta?.updated, epoch: outages.meta?.to_epoch,
    lead: placesLead(all, summary?.metrics?.validators?.decentralization?.shared_fate?.pct ?? null),
    asks: [['What is shared risk?', ['It is the part of all stake that stands at the same provider or in the same country. If that provider fails or that country cuts the network off, all of it goes offline together. The smaller it is, the more a new node adds to the network.']], ...(calm ? [['Which places have been steady for years?', calm]] : [])],
    table: {
      name: 'Places with three validators or more, the lowest shared risk first',
      columns: [C.provider, C.city, C.country, ['shared_risk_pct', 'Shared risk', one], ['offline_90d_min', 'Offline in 90 days, median node', (v) => spanText(v)], ['outages_since_2024', 'Outages of several nodes since December 2024', (v) => (v == null ? 'not enough nodes to tell' : num(v))], ['outages_together', 'Since May 2026', num], C.validators],
      rows: enough.map(p => ({ provider: p.provider, city: p.city, country: countryName(p.country_code), country_code: p.country_code, shared_risk_pct: p.shared_fate_pct, offline_90d_min: p.offline_90d_min, outages_since_2024: p.since_2024?.events ?? null, outages_together: p.events, validators: p.validators, href: `${providerLink(p.provider)}&city=${encodeURIComponent(p.city)}` })),
    },
  };
}

export const PAGES = {
  '/where/': { file: 'where', read: { outages: `${PAST}outages`, summary: `${NOW}network_summary` }, say: where },
};
export const wordsOf = speaker(PAGES);
