/**
 * What search engines read of a page besides its words, in the terms of schema.org: where it
 * stands on the site and, where there is a table worth taking away, the open data of the page.
 * The layout writes both when the site is made; the functions of Cloudflare Pages add the time of
 * the data and the name of a validator or a provider.
 */
import { PLACES } from '../data/places.js';
import { countryName, placePath } from './countries.js';

const SITE = 'https://sonda.network', SCHEMA = 'https://schema.org';
export const CREATOR = { '@type': 'Organization', '@id': `${SITE}/#sonda`, name: 'SONDA', url: SITE };
/** A script of the page: a name with a tag in it must not end the script. */
export const ldText = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

/** page -> [its name, the page above it] */
const TREE = {
  '/validators/': ['Validators'], '/validator/': [null, '/validators/'], '/missed-votes/': ['Missed votes', '/validators/'], '/staking-rewards/': ['Staking rewards', '/validators/'], '/jito-stake-pool/': ['Jito stake pool', '/validators/'],
  '/datacenters/': ['Datacenters'], '/datacenter/': [null, '/datacenters/'], '/where/': ['Where to run a node', '/datacenters/'], '/join/': ['Snapshots and shred version', '/where/'],
  '/history/': ['History'], '/decentralization/': ['Decentralization', '/history/'], '/clients/': ['Clients', '/history/'], '/outages/': ['Outages', '/history/'],
  '/upgrades/': ['Next upgrades'], '/inflation-cut/': ['Inflation cut', '/upgrades/'], '/validator-location/': ['Location of a validator', '/upgrades/'], '/post-quantum/': ['Post-quantum signatures', '/upgrades/'],
  '/endpoints/': ['Endpoints'], '/methodology/': ['Methodology'], '/data/': ['Open data'], '/mcp/': ['For AI assistants', '/data/'], '/embed/': ['Live card', '/data/'],
  ...Object.fromEntries(PLACES.map(cc => [placePath(cc), [countryName(cc), '/validators/']])),
};
/** The way to a page from the first one; last: [name, address] of a page that is made when it is asked for. Null for the first page itself. */
export function crumbsOf(path, last = null) {
  const way = last ? [last] : [];
  for (let at = path; TREE[at]; at = TREE[at][1]) if (TREE[at][0]) way.unshift([TREE[at][0], at]);
  return way.length ? { '@context': SCHEMA, '@type': 'BreadcrumbList', itemListElement: [['SONDA', '/'], ...way].map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${at}` })) } : null;
}

const SINCE = '2024-05-09/..';
/** files of a page -> [name, what is there, since when; without it: the present state] */
const DATASETS = {
  validators: ['Solana validators: place, provider, stake and fees', 'Every validator of Solana mainnet with its city, country, hosting provider, stake, commissions, time online in the last 90 days and missed votes. Updated every one to two minutes.'],
  datacenters: ['Hosting providers of Solana validators by stake', 'How much of all Solana stake and how many validators every hosting provider has, in how many cities, and how its share has changed over 30 days.'],
  'missed-votes': ['Missed votes of Solana validators', 'The share of votes that every validator of Solana mainnet missed in the last full epoch, with its city, hosting provider and stake.'],
  'staking-rewards': ['What reached Solana stakers, validator by validator', 'What every validator of Solana mainnet left to its stakers over the last 30 epochs: its commission, the share of all possible rewards that reached them and the rate for a year.'],
  where: ['Places for a Solana node compared', 'Every place where Solana validators run, provider and city: how much stake shares its risk, how long validators there were offline in 90 days, and the outages that several of them had at once since December 2024.', '2024-12-01/..'],
  history: ['Shares of Solana stake by provider, country and client since May 2024', 'How the stake of Solana mainnet is split between hosting providers, countries and validator clients, month by month since May 2024.', SINCE],
  decentralization: ['How decentralized Solana is, epoch by epoch since May 2024', 'For every epoch of Solana mainnet since May 2024: how many validators, providers, cities and countries hold a third of the stake, the largest of each with its share, and the middle of the stake on the map.', SINCE],
  clients: ['Solana validator clients by stake, epoch by epoch since May 2024', 'The share of Solana stake that runs on each client, Agave, Jito, JitoBAM, Firedancer, Frankendancer, Harmonic, Rakurai and Paladin, for every epoch since May 2024.', SINCE],
  endpoints: ['Jito, BAM, Harmonic and Solana RPC endpoints: up or down', 'Whether the public endpoints of Solana answer, checked once a minute, and how much of the last 30 and 90 days they did, region by region.'],
};
/** Open data as schema.org has it. files: [what it is, type, address] */
export const dataset = ({ name, about, url, since, at, files, more = {} }) => ({
  '@context': SCHEMA, '@type': 'Dataset', name, description: about, url: `${SITE}${url}`, isAccessibleForFree: true, creator: CREATOR, ...(since || at ? { temporalCoverage: since || at.slice(0, 10) } : {}), ...(at ? { dateModified: at } : {}), ...more,
  distribution: files.map(([what, type, address]) => ({ '@type': 'DataDownload', name: what, encodingFormat: type, contentUrl: address })),
});
/** The same for a page with words; at: the time of its data, which only the function knows. Null for a page whose table is no data set. */
export function datasetOf(file, at = null) {
  const [name, about, since] = DATASETS[file] || [];
  return name ? dataset({ name, about, url: `/${file}/`, since, at, files: [[`${name}, a table`, 'text/csv', `${SITE}/${file}.csv`], [name, 'application/json', `${SITE}/${file}.json`]] }) : null;
}
