import { hideNames } from './names.js';

/** Rows of current/<cluster>/cards.json, every validator in short, and how their figures read. */
export function readCards(cards) {
  return hideNames((cards?.rows || []).map(row => Object.fromEntries(cards.fields.map((f, i) => [f, row[i]]))));
}

/** By vote account or identity. */
export const findCard = (rows, id) => rows.find(x => x.vote === id || x.identity === id) || null;

export const shortKey = (key) => `${key.slice(0, 4)}...${key.slice(-4)}`;
export const solShort = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : `${Math.round(v)}`);
/** 1.5%, 99.98%, 100%: never 100% for a little less. */
export const pctShort = (v, digits = 2) => (v < 100 && +v.toFixed(digits) === 100 ? `${(100 - 10 ** -digits).toFixed(digits)}%` : `${+v.toFixed(digits)}%`);
