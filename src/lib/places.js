/**
 * Mark, name and link of a country, a city, a provider or a client. One look for all pages
 * that list them: the homepage, the history page, the provider and the validator page.
 */
import { providerLogoUrl } from './data.js';
import { esc } from './ui.js';
import { circleFlagSvg, slugOf } from './validator-table.js';

// Safari and Firefox call these "Hong Kong SAR China" and "Macao SAR China", Chrome does not
const PLAIN = { HK: 'Hong Kong', MO: 'Macao' };
let regionNames = null;
export function countryName(cc) {
  if (!/^[A-Z]{2}$/.test(cc || '')) return 'Unresolved';
  if (PLAIN[cc]) return PLAIN[cc];
  try {
    regionNames = regionNames || new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(cc) || cc;
  } catch { return cc; }
}

/** For a sentence: "the Netherlands", "the United States", "Germany" */
export function inSentence(cc) {
  const name = countryName(cc);
  return /^(United |Netherlands|Philippines|Bahamas|Maldives|Seychelles|Dominican Republic|Isle of Man|Cayman Islands|Faroe Islands)/.test(name) ? `the ${name}` : name;
}

export const flagMark = (cc) => (/^[A-Z]{2}$/.test(cc || '') ? circleFlagSvg(cc.toLowerCase()) : '');

export function providerMark(name, summary) {
  const src = providerLogoUrl(summary, name, '');
  return `<span class="dc-logo" data-initial="${esc((name || '?').charAt(0).toUpperCase())}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
}

/** "Frankfurt am Main, DE" -> ["Frankfurt am Main", "DE"] */
export function cityParts(key) {
  const at = String(key).lastIndexOf(', ');
  return at > 0 ? [key.slice(0, at), key.slice(at + 2)] : [String(key), ''];
}

/** dim: country | city | provider | client. href is null when there is nothing to open. */
export function placeMark(dim, key, { summary = null, cluster = '' } = {}) {
  const c = encodeURIComponent(cluster);
  if (dim === 'country') {
    const label = countryName(key);
    return label === 'Unresolved' ? { marker: '', label, href: null, hint: '' }
      : { marker: flagMark(key), label, href: `/validators?cluster=${c}&country=${key}`, hint: `Open the validators of ${inSentence(key)}` };
  }
  if (dim === 'provider') return { marker: providerMark(key, summary), label: key, href: `/datacenter?provider=${slugOf(key)}&cluster=${c}`, hint: 'Open the provider page' };
  if (dim === 'city') {
    const [name, cc] = cityParts(key);
    return { marker: flagMark(cc), label: name, href: `/validators?cluster=${c}&city=${encodeURIComponent(name)}`, hint: `Open the validators of ${name}` };
  }
  if (dim === 'client') return { marker: '', label: key, href: `/validators?cluster=${c}&client=${encodeURIComponent(key)}`, hint: `Open the validators running ${key}` };
  return { marker: '', label: key, href: null, hint: '' };
}
