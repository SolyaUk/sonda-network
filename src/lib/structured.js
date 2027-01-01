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
  '/validators/': ['Validators'], '/validator/': [null, '/validators/'], '/missed-votes/': ['Missed votes', '/validators/'], '/zero-commission/': ['0% commission', '/validators/'], '/who-hears-whom/': ['Who hears whom', '/validators/'], '/validator-earnings/': ['What a validator earns', '/validators/'], '/best-days/': ['Best days', '/validator-earnings/'], '/compare/': ['Compare', '/validators/'], '/staking-rewards/': ['Staking rewards', '/validators/'], '/unstake/': ['Unstake', '/validators/'], '/jito-stake-pool/': ['Jito stake pool', '/validators/'], '/xshin/': ['Shinobi stake pool', '/validators/'], '/sol-strategies/': ['SOL Strategies stake pool', '/validators/'], '/jpool/': ['JPool', '/validators/'], '/jagpool/': ['JagPool', '/validators/'], '/sfdp/': ['SFDP rules', '/validators/'],
  '/datacenters/': ['Datacenters'], '/datacenter/': [null, '/datacenters/'], '/where/': ['Where to run a node', '/datacenters/'], '/moving/': ['What a move changes', '/where/'], '/maintenance/': ['Announced work', '/where/'], '/alerts/': ['Alerts', '/validators/'], '/spare-server/': ['A spare server', '/validators/'], '/departures/': ['When a host is left', '/where/'], '/join/': ['Snapshots and shred version', '/where/'],
  '/history/': ['History'], '/map/': ['Map', '/history/'], '/decentralization/': ['Decentralization', '/history/'], '/clients/': ['Clients', '/history/'], '/what-if/': ['What if it fails', '/decentralization/'], '/outages/': ['Outages', '/history/'], '/week/': ['This week', '/history/'], '/solana-validators-2026/': ['The year 2026', '/history/'],
  '/upgrades/': ['Next upgrades'], '/roadmap/': ['Roadmap for 2027', '/upgrades/'], '/inflation-cut/': ['Inflation cut', '/upgrades/'], '/validator-location/': ['Location of a validator', '/upgrades/'], '/post-quantum/': ['Post-quantum signatures', '/upgrades/'],
  '/endpoints/': ['Endpoints'], '/methodology/': ['Methodology'], '/changelog/': ['What is new'], '/privacy/': ['Privacy'], '/data/': ['Open data'], '/api/': ['API', '/data/'], '/mcp/': ['For AI assistants', '/data/'], '/embed/': ['Charts for your site', '/data/'],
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
  'who-hears-whom': ['Pairs of Solana validators that do not hear each other', 'Leaders of Solana mainnet whose blocks lack the votes of a validator that everybody else hears, counted from vote rewards on the chain: both servers, their places and the number of votes lost in the last full epoch.'],
  'missed-votes': ['Missed votes of Solana validators', 'The share of votes that every validator of Solana mainnet missed in the last full epoch, with its city, hosting provider and stake.'],
  'zero-commission': ['Solana validators with 0% commission', 'Every validator of Solana mainnet that takes nothing from its stakers, neither of the staking rewards nor of MEV: where it runs, what it paid over the last 30 epochs, the votes it missed, how much stake shares its risk, and whether it has ever raised a fee.'],
  'staking-rewards': ['What reached Solana stakers, validator by validator', 'What every validator of Solana mainnet left to its stakers over the last 30 epochs: its commission, the share of all possible rewards that reached them and the rate for a year.'],
  where: ['Places for a Solana node compared', 'Every place where Solana validators run, provider and city: how much stake shares its risk, how long validators there were offline in 90 days, and the outages that several of them had at once since December 2024.', '2024-12-01/..'],
  history: ['Shares of Solana stake by provider, country and client since May 2024', 'How the stake of Solana mainnet is split between hosting providers, countries and validator clients, month by month since May 2024.', SINCE],
  decentralization: ['How decentralized Solana is, epoch by epoch since May 2024', 'For every epoch of Solana mainnet since May 2024: how many validators, providers, cities and countries hold a third of the stake, the largest of each with its share, and the middle of the stake on the map.', SINCE],
  clients: ['Solana validator clients by stake, epoch by epoch since May 2024', 'The share of Solana stake that runs on each client, Agave, Jito, JitoBAM, Firedancer, Frankendancer, Harmonic, Rakurai and Paladin, for every epoch since May 2024.', SINCE],
  moving: ['What a place changes for a Solana validator', 'For every continent and city where validators of Solana mainnet moved since May 2024: the change of their vote rewards, what blocks made there bring, their stake 90 days later next to validators of the same size, and how many more or fewer are still there after a year.', SINCE],
  map: ['Cities where Solana validators run', 'Every city that holds at least a tenth of a percent of the stake of Solana mainnet: how many validators vote from there and its share of stake now, a year ago and in May 2024.', '2024-05-09/..'],
  'what-if': ['What happens to Solana if a hosting provider, a city or a country fails', 'Every hosting provider, city and country with at least half a percent of the stake of Solana mainnet: how many validators stand there, with how much stake, and what a failure of all of it would do: nothing, slower finality from 20% of the stake on, or no finality from 40% on.'],
  maintenance: ['Work announced by the hosting providers of Solana validators', 'Planned work and incidents from the status pages of TeraSwitch, Cherry Servers, OVHcloud, Servers.com, Latitude.sh and Vultr, read once an hour: the hours, the city, how many Solana validators stand there, and whether several of them went offline together in those hours.'],
  departures: ['When many Solana validators left one hosting provider at once', 'Hours since May 2026 in which at least 2% of all Solana stake left one hosting provider: when the first and the last validator went, how many there were and with how much stake, how much stood there before and after, and where they went. Found in a record of every minute.', '2026-05-25/..'],
  'validator-earnings': ['What Solana validators earn in an epoch, by stake', 'How many validators of Solana mainnet earn more in an epoch than the ticket of that epoch costs, and what the one in the middle earns, by the size of its stake. Commission, blocks and tips over the last ten epochs.'],
  roadmap: ["Solana's roadmap for 2027, change by change", 'The big changes planned for Solana: the proposal of each, the date that its authors named, and how far it is now, from an announcement to mainnet.'],
  'best-days': ['Best days of Solana validators since January 2024', 'What the fees in all blocks of Solana mainnet brought its validators for a day, for every epoch since January 2024, and what happened on fifteen days that stood out, with sources.', '2024-01-01/..'],
  week: ['What changed among Solana validators in the last seven days', 'Every validator of Solana mainnet that came, left, moved to another city or hosting provider or changed its commission in the last seven days, with its stake. Finished weeks since April 2026 have pages of their own.'],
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
