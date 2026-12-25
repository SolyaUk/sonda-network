/**
 * Every stop of Solana mainnet since its launch, and the days when a large part of the stake
 * was gone and the chain went on. Kept by hand from the reports linked in `source`; the page
 * /outages and the open file /outages.json are made from it. `minutes` is the length given by
 * the report, or the time between `from` and `to`; `to` is null where the report has only the length.
 *
 * When mainnet stops again, add the event on top and set CHECKED.
 */
export const LAUNCH = '2020-03-16T00:00Z';
export const CHECKED = '2026-12-25';

const foundation = (path) => ({ name: 'Solana Foundation', url: `https://solana.com/${path}` });

export const STOPS = [
  {
    from: '2024-02-06T09:53Z', to: '2024-02-06T14:57Z', minutes: 304,
    what: 'A bug in the cache of compiled programs sent validators into an endless loop of compiling the same program.',
    source: { name: 'Anza', url: 'https://medium.com/@jeff.washington/2024-02-06-solana-mainnet-beta-outage-report-619bd75b3ce0' },
  },
  {
    from: '2023-02-25T05:46Z', to: '2023-02-26T01:28Z', minutes: 1182,
    what: 'An abnormally large block choked Turbine, the protocol that spreads blocks. The chain crept on with votes only until validators went back to the previous version and restarted.',
    source: foundation('news/02-25-23-solana-mainnet-beta-outage-report'),
  },
  {
    from: '2022-09-30T22:41Z', to: '2022-10-01T06:57Z', minutes: 496,
    what: 'A spare server ran next to the main one under the same identity and made a second version of a block. A bug in the choice of forks kept the others away from the right one.',
    source: foundation('news/09-30-22-solana-mainnet-beta-outage-report'),
  },
  {
    from: '2022-06-01T16:30Z', to: '2022-06-01T21:00Z', minutes: 270,
    what: 'A bug let a failed transaction with a durable nonce be processed twice, and validators could not agree on the block that held it.',
    source: foundation('news/06-01-22-solana-mainnet-beta-outage-report-2'),
  },
  {
    from: '2022-04-30T20:30Z', to: '2022-05-01T03:30Z', minutes: 420,
    what: 'Bots racing for an NFT mint sent 6 million transactions a second. Votes no longer got through and validators ran out of memory.',
    source: foundation('news/04-30-22-solana-mainnet-beta-outage-report-mitigation'),
  },
  {
    from: '2021-09-14T12:11Z', to: '2021-09-15T05:30Z', minutes: 1020,
    what: 'Bots flooded the network when the sale of a new token began. Validators ran out of memory and crashed.',
    source: foundation('news/9-14-network-outage-initial-overview'),
  },
  {
    from: '2020-12-04T13:46Z', to: null, minutes: 360,
    what: 'Two copies of one validator sent out different blocks for the same slot. The network split into parts that could not get the blocks of each other.',
    source: foundation('news/mainnet-beta-stall---postmortem'),
  },
];

export const CLOSE_CALLS = [
  {
    from: '2026-08-12', stake: 'almost 29%', minutes: 31,
    what: 'A wrong route at one hosting provider, TeraSwitch, took 88 validators offline for about half an hour. With a third of the stake gone, new blocks would no longer have become final.',
    source: { name: 'SONDA', url: '/history/?cluster=mainnet-beta#outages' },
  },
  {
    from: '2022-11-02', stake: '20%',
    what: 'The hosting provider Hetzner blocked its Solana servers, and more than 1,000 validators were gone within hours. Most were back at other providers in a few days.',
    source: foundation('news/validator-health-report-march-2023'),
  },
];
