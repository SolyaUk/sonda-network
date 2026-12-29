/** What the words of several pages share: how a figure, a day and a list are said, links, columns of tables. */
import { cardName, pctShort, townOf } from '../cards.js';
import { placePath, townName } from '../countries.js';

export const SITE = 'https://sonda.network';

// by hand and not by Intl: a function of Cloudflare has ten milliseconds, and Intl takes most of them the first time
export const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
export const one = (v) => (v > 0 && v < 0.05 ? 'less than 0.1%' : `${v.toFixed(1)}%`);
export const sol = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M SOL` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K SOL` : `${Math.round(v)} SOL`);
export const points = (v) => (Math.abs(v) < 0.05 ? '0' : `${v > 0 ? '+' : '-'}${Math.abs(v).toFixed(1)}`);
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const up = (t) => t.replace(/^./, c => c.toUpperCase());
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const word = (n) => NUMBERS[n] ?? num(n);
export const many = (n, a, b = `${a}s`) => `${num(n)} ${n === 1 ? a : b}`;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "12 August 2026"; year false: without it, as long as it is the year of now. */
export const day = (t, year = true) => { const d = new Date(t), y = d.getUTCFullYear(); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year || y !== new Date().getUTCFullYear() ? ` ${y}` : ''}`; };
export const monthYear = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
export const clock = (t) => `${new Date(t).toISOString().slice(11, 16)} UTC`;
export const slug = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const two = (v) => (v == null ? null : Math.round(v * 100) / 100);
export const known = (k) => k && !/^(unknown|unresolved|null|undefined|\?\?)\b/i.test(k);

/** "Frankfurt am Main, DE" -> "Frankfurt"; in a sentence everybody knows which one. */
export const cityName = (key) => { const at = key.lastIndexOf(', '); return townName(at > 0 ? key.slice(0, at) : key); };

/** [name, share] of an object of shares, the largest first. */
export const shares = (o) => Object.entries(o || {}).filter(([k, v]) => v > 0 && known(k)).sort((a, b) => b[1] - a[1]);
export const providerLink = (name) => `/datacenter/?provider=${slug(name)}`;

/** A word of a sentence that opens a page: words-html.js makes a link of it, in plain text the word alone stays. Some addresses come with the data: only pages of the site and of the web become links. */
export const link = (text, href) => (/^((https?|webcal):\/\/|\/(?!\/)|#)/.test(href || '') ? `\u0001${text}\u0002${href}\u0003` : text);

/** An option of a program or a key: in letters of equal width. */
export const code = (text) => `\u0004${text}\u0005`;
export const hostName = (name) => link(name, known(name) && slug(name) ? providerLink(name) : null);

/** A country, or a city of it, opens the page of the country. */
export const inPlaceOf = (text, cc) => link(text, placePath(cc));
export const cityLink = (key) => inPlaceOf(cityName(key), key.slice(-2));
export const stakeOf = (s) => { const v = s.metrics.cluster_health?.total_active_stake; return v ? Number(v) / 1e9 : null; };
export const coefficient = (s, what) => s.metrics.validators.decentralization?.current?.[`nakamoto_${what}`]?.value ?? null;

// Columns of tables: [key, heading, how a value reads]; a value without a reader is a word
export const C = {
  provider: ['provider', 'Provider'], city: ['city', 'City'], country: ['country', 'Country'], name: ['name', 'Validator'],
  share: ['stake_pct', 'Share of stake', one], stake: ['stake_sol', 'Stake', sol], validators: ['validators', 'Validators', num], cities: ['cities', 'Cities', num],
  change: ['change_30d_points', 'Change in 30 days, points', points],
};
export const validatorRow = (r) => ({ name: cardName(r), vote_account: r.vote, city: townOf(r) || null, country_code: r.country_code, provider: r.provider, stake_sol: Math.round(r.stake_sol), commission_pct: r.commission_pct, mev_commission_pct: r.mev_commission_pct, online_90d_pct: r.online_90d_pct, missed_votes_pct: r.missed_votes_pct, href: `/validator/?id=${r.vote}` });
export const VALIDATOR_COLUMNS = [C.name, C.city, C.provider, C.stake, ['commission_pct', 'Commission', pctShort], ['mev_commission_pct', 'Commission on MEV', pctShort], ['online_90d_pct', 'Online in 90 days', pctShort], ['missed_votes_pct', 'Missed votes', (v) => pctShort(v, v < 0.1 ? 3 : 2)]];

/** When the epoch of the snapshot ends, by the usual time of a slot; null when it is not known. */
export function epochEnd(s) {
  const c = s?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms;
  return ms && s.epoch_completed_percent != null ? Date.parse(s.timestamp) + (1 - s.epoch_completed_percent / 100) * 432000 * ms : null;
}

export const about = (t) => { const r = Math.round(t / 600000) * 600000; return `about ${clock(r)} on [[${day(r)}]]`; };

/** The plan of the Solana Foundation of 17 December 2026 for post-quantum signatures, in words where a sentence needs it. */
export const PQ_PLAN = { month: 'February 2027', over: Date.UTC(2027, 2, 1), news: 'https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus' };

/** The next release that mainnet has not been asked to install yet. */
export const nextRelease = (u) => (u?.calendar || []).find(c => c.recommended?.[0] && !c.recommended[1]) || null;

/**
 * wordsOf(path, data) of some pages: what a page says, with its address, the time of the data and its epoch; null when there is
 * nothing to say. still: the lines under the headings that never change (data/about.js), for the files next to a page; the page has them already.
 */
export const speaker = (pages, still = null) => (path, data) => {
  const page = pages[path], w = page?.say(data);
  return w ? { ...w, ...(still ? { about: w.about ?? still[path] ?? null } : {}), file: page.file, page: `${SITE}${path}`, at: new Date(w.at ?? data.summary?.timestamp).toISOString(), epoch: w.epoch ?? data.summary?.epoch ?? null } : null;
};
export const NOW = 'current/mainnet-beta/', PAST = 'epochs/mainnet-beta/';
export const hm = (t) => new Date(t).toISOString().slice(11, 16), spell = (n) => (n <= 10 ? word(n) : num(n)), TIMES = [null, 'once', 'twice', 'three times', 'four times', 'five times'];
