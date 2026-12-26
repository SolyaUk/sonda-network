import { hideNames } from './names.js';

/** Rows of current/<cluster>/cards.json, every validator in short, and how their figures read. */
export function readCards(cards) {
  const fields = cards?.fields || [];
  return hideNames((cards?.rows || []).map(row => { const r = {}; for (let i = 0; i < fields.length; i++) r[fields[i]] = row[i]; return r; }));
}

/** By vote account or identity. */
export const findCard = (rows, id) => rows.find(x => x.vote === id || x.identity === id) || null;

/** The city without its district: "Oslo (Alna District)" is Oslo. metro is the big city next to a small one, when the data name it. */
export const townOf = ({ metro, city }) => metro || String(city || '').replace(/ \([^()]*\)$/, '');

export const shortKey = (key) => `${key.slice(0, 4)}...${key.slice(-4)}`;
/** What stands for a validator in a list: its name, or its identity in short where there is none. */
export const cardName = (r) => r.name || shortKey(r.identity || r.vote);
export const solShort = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : `${Math.round(v)}`);
/** 1.5%, 99.98%, 100%: never 100% for a little less. */
export const pctShort = (v, digits = 2) => (v < 100 && +v.toFixed(digits) === 100 ? `${(100 - 10 ** -digits).toFixed(digits)}%` : `${+v.toFixed(digits)}%`);

const KIND = { testnet: 'Solana testnet', devnet: 'Solana devnet', 'alpenglow-community': 'Solana community cluster' };
/** Title of the page of a validator, for the tab, search engines and previews of links. */
export function validatorTitle({ name, key, provider, ...where }, cluster) {
  const city = townOf(where);
  return `${name || shortKey(key)}: ${KIND[cluster] || 'Solana'} validator${city ? ` in ${city}${provider ? `, ${provider}` : ''}` : provider ? ` at ${provider}` : ''} | SONDA`;
}
export const providerTitle = (name) => `${name}: Solana validators, stake, cities, outages | SONDA`;
