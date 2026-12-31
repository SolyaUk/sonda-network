import { continentOf } from './countries.js';
import { hideNames } from './names.js';
import { said } from './said-name.js';

/** Rows of current/<cluster>/cards.json, every validator in short, and how their figures read. */
export function readCards(cards) {
  const fields = cards?.fields || [];
  return hideNames((cards?.rows || []).map(row => { const r = {}; for (let i = 0; i < fields.length; i++) r[fields[i]] = row[i]; return r; }));
}

/**
 * A row in the shape of a record of validators.json, for code that was written for records: who it is, where it stands, its stake,
 * commissions and software; what it is connected to and how it did, when the file has these columns (hasMore). What a row does not
 * know is not there. Seven times lighter than the records themselves.
 */
export function asRecord(x) {
  const r = {
    vote_account: x.vote, identity_pubkey: x.identity, name: x.name ?? null, name_hidden: x.name_hidden, logo: x.logo_v ? `assets/validators/${x.vote}.png?v=${x.logo_v}` : null, role: 'validator', delinquent: !!x.delinquent,
    activated_stake_lamports: (x.stake_sol || 0) * 1e9, stake_percentage: x.stake_pct, commission: x.commission_pct, mev_commission: x.mev_commission_pct == null ? null : Math.round(x.mev_commission_pct * 100),
    client_type: x.client, version: x.version, shared_fate: x.shared_fate_pct == null ? null : { pct: x.shared_fate_pct }, other_server: x.other_server ?? null,
    checks: x.checks_failed == null ? null : { failed: x.checks_failed, passed: x.checks_passed }, uptime: x.online_90d_pct == null ? null : { online_90d_pct: x.online_90d_pct },
    geolocation: x.city || x.country_code || x.provider ? { city: x.city, metro: x.metro, country_code: x.country_code, continent_code: continentOf(x.country_code), provider: x.provider, latitude: x.lat, longitude: x.lon, basis: x.basis } : null,
  };
  if (x.dz === undefined) return r;
  const last = x.missed_votes_pct == null ? null : { admitted: x.admitted_last, missed_own_pct: x.missed_votes_pct };
  return Object.assign(r, {
    role: x.in_gossip ? 'validator' : 'validator-inactive', dz_connected: x.dz > 0, dz_multicast_publisher: x.dz === 2, bam_node: x.bam ? 'bam' : null, sfdp_state: x.sfdp, skip_rate: x.skip_pct, mainnet_pubkey: x.mainnet_pubkey ?? null,
    uptime: r.uptime && { ...r.uptime, outages_90d: x.outages_90d, month: x.outages_90d != null }, commission_record: x.raised == null ? null : { last_raise: x.raised || null, mev_last_raise: null },
    commission_ahead: x.commission_next_pct == null ? null : { from_pct: x.commission_from_pct, to_pct: x.commission_next_pct, from_epoch: x.commission_from_epoch },
    votes: last || x.admitted != null ? { admitted: x.admitted, previous: last } : null,
  });
}
/** Has the file what the homepage asks of every validator? */
export const hasMore = (cards) => !!cards?.fields?.includes('dz');

/** By vote account or identity. */
export const findCard = (rows, id) => rows.find(x => x.vote === id || x.identity === id) || null;

/** Solya on mainnet and on testnet: the example where nobody is chosen. By its accounts, a name can change. */
export const EXAMPLES = ['HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC', '6QuNUWCjuvZYpu9hJX8Jrhyt9dszZERVsFPTTEAa3MVz'];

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
  return `${said(name) || shortKey(key)}: ${KIND[cluster] || 'Solana'} validator${city ? ` in ${city}${provider ? `, ${provider}` : ''}` : provider ? ` at ${provider}` : ''} | SONDA`;
}
export const providerTitle = (name) => `${name}: Solana validators, stake, cities, outages | SONDA`;
