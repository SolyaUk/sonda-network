/**
 * Names of countries. No page is needed here, so the functions of Cloudflare Pages use them too.
 * Those with validators or nodes are named here: browsers call some of them differently (Hong
 * Kong SAR China, Turkiye), and a function has no time to load all the names of the world.
 */
import { PLACES } from '../data/places.js';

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

/** Address of the page of a country, or of a city that is counted like one: /in/germany/. null where there is no such page. */
export const placePath = (cc) => (PLACES.includes(cc) ? `/in/${countryName(cc).toLowerCase().replace(/[^a-z]+/g, '-')}/` : null);

const CONTINENT = {
  EU: 'AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK',
  NA: 'AG AI AW BB BL BM BQ BS BZ CA CR CU CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS MX NI PA PM PR SV SX TC TT US VC VG VI',
  AS: 'AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE',
  SA: 'AR BO BR CL CO EC FK GF GY PE PY SR UY VE', OC: 'AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS',
};
const LANDS = { EU: 'Europe', NA: 'North America', AS: 'Asia', SA: 'South America', OC: 'Oceania', AF: 'Africa' };
/** "South America" for SA; null for a code that is not one. */
export const continentName = (code) => LANDS[code] || null;
/** The short name of a city in a sentence. */
const TOWN = { 'Frankfurt am Main': 'Frankfurt', Siauliai: 'Šiauliai' };
export const townName = (city) => TOWN[city] || city;
/** Code of the continent of a country: EU, NA, AS, SA, OC, AF for the rest; null when there is no country. */
export const continentOf = (cc) => (!/^[A-Z]{2}$/.test(cc || '') || cc === 'XX' || cc === 'ZZ' ? null : Object.keys(CONTINENT).find(k => CONTINENT[k].includes(cc)) || 'AF');
