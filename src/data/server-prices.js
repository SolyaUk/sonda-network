/**
 * What a server for mainnet costs in the public price lists of the hosts where Solana validators stand,
 * read on PRICES_READ. A validator needs 12 cores from 2.8 GHz and 256 GB of memory or more
 * (docs.anza.xyz/operations/requirements): taken is the cheapest server of a list that has them, a month
 * without a contract, without tax and without traffic above what is included. exact: the list names the
 * whole server; otherwise it is a price "from", to which memory or disks still come. A host that is not
 * here names no price (Allnodes, velia.net) or has not been read yet. Which server a validator really
 * has is not seen from outside: a price from here is a guess, and the site says so.
 */
export const PRICES_READ = '2026-12-27';
export const SERVER_PRICES = [
  { provider: 'Cherry Servers', usd: 761, exact: true, what: '24 cores, 384 GB, 100 TB of traffic', url: 'https://www.cherryservers.com/solana-servers/solana-validator-node' },
  { provider: 'Latitude.sh', usd: 1482, exact: true, what: '24 cores, 384 GB, 20 TB of traffic', url: 'https://www.latitude.sh/pricing' },
  { provider: 'TeraSwitch', usd: 529, exact: false, what: '24 cores with 128 GB, more memory costs more', url: 'https://teraswitch.com/bare-metal' },
];
/** A node on testnet needs less. */
export const TESTNET_PRICE = { provider: 'TeraSwitch', usd: 265, what: '24 cores with 128 GB', url: 'https://teraswitch.com/bare-metal' };
/** Where nothing better is known: about the middle between the two whole prices above. */
export const GUESS = 1100;
