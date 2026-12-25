/**
 * Names of countries. No page is needed here, so the functions of Cloudflare Pages use them too.
 * Those with validators or nodes are named here: browsers call some of them differently (Hong
 * Kong SAR China, Turkiye), and a function has no time to load all the names of the world.
 */
const NAMES = Object.fromEntries(('AE:United Arab Emirates|AL:Albania|AR:Argentina|AT:Austria|AU:Australia|BE:Belgium|BG:Bulgaria|BR:Brazil|CA:Canada|CH:Switzerland|CL:Chile|CO:Colombia|CY:Cyprus|CZ:Czechia|DE:Germany|DK:Denmark|EE:Estonia|ES:Spain|FI:Finland|FR:France|GB:United Kingdom|GE:Georgia|GR:Greece|HK:Hong Kong|HR:Croatia|HU:Hungary|ID:Indonesia|IE:Ireland|IL:Israel|IN:India|IS:Iceland|IT:Italy|JP:Japan|KR:South Korea|KY:Cayman Islands|KZ:Kazakhstan|LI:Liechtenstein|LT:Lithuania|LU:Luxembourg|LV:Latvia|MA:Morocco|MD:Moldova|MO:Macao|MT:Malta|MX:Mexico|MY:Malaysia|NG:Nigeria|NL:Netherlands|NO:Norway|NZ:New Zealand|PA:Panama|PH:Philippines|PL:Poland|PT:Portugal|RO:Romania|RS:Serbia|RU:Russia|SE:Sweden|SG:Singapore|SI:Slovenia|SK:Slovakia|TH:Thailand|TR:Turkey|TW:Taiwan|UA:Ukraine|US:United States|UY:Uruguay|VN:Vietnam|ZA:South Africa').split('|').map(x => x.split(':')));
let regionNames = null;
export function countryName(cc) {
  if (!/^[A-Z]{2}$/.test(cc || '')) return 'Unresolved';
  if (NAMES[cc]) return NAMES[cc];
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
