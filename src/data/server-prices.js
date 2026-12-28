/**
 * What a server for mainnet costs in the public price lists of the hosts where Solana validators stand,
 * read on PRICES_READ. A validator needs 12 cores from 2.8 GHz and 256 GB of memory or more
 * (docs.anza.xyz/operations/requirements): taken is the cheapest server of a list that has them, a month
 * without a contract, without tax and without traffic above what is included. Only lists
 * that name the whole server are here, not a price "from", to which memory or disks still come. A host that is not
 * here names no price (Allnodes, velia.net) or has not been read yet. Which server a validator really
 * has is not seen from outside: a price from here is a guess, and the site says so.
 */
export const PRICES_READ = '2026-12-27';
export const SERVER_PRICES = [
  { provider: 'Cherry Servers', usd: 761, what: '24 cores, 384 GB, 100 TB of traffic', url: 'https://www.cherryservers.com/solana-servers/solana-validator-node' },
  { provider: 'Latitude.sh', usd: 1482, what: '24 cores, 384 GB, 20 TB of traffic', url: 'https://www.latitude.sh/pricing' },
];
/** Where nothing better is known: about the middle between the two prices above. */
export const GUESS = 1100;
/** A second server that waits for an update or a bad day: half of the first. */
export const SPARE_GUESS = 550;
/** A node on testnet can be smaller: servers with 128 GB start at 80 to 350 dollars at the hosts where such nodes stand (read on 28 December 2026). */
export const TESTNET_GUESS = 150;
