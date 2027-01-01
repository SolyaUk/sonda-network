/**
 * What a page says, in words: a few sentences with the answer, questions people ask, and a
 * table. Made from the same files that the pages draw their charts from, on mainnet. The page
 * shows it to everybody, and the same words go out as JSON, Markdown and CSV (words-page.js).
 *
 * The words of every page stand in a module of their own, words/<page>.js, and a page takes only
 * that one: here they come together for the functions, the previews and the feeds.
 *
 * A question is [question, sentences]; with a third value it has a place of its own on the page,
 * the slot of that name, and does not stand among the others.
 *
 * Only strings and numbers here, no page and no network. In a text [[30.7%]] marks a figure:
 * bold on the page, plain everywhere else. A sentence whose figure is not known is left out.
 */
import { ABOUT } from '../data/about.js';
import { speaker } from './words/base.js';
import { PAGES as alerts } from './words/alerts.js';
import { PAGES as bestDays } from './words/best-days.js';
import { PAGES as clients } from './words/clients.js';
import { PAGES as compare } from './words/compare.js';
import { PAGES as datacenters } from './words/datacenters.js';
import { PAGES as decentralization } from './words/decentralization.js';
import { PAGES as departures } from './words/departures.js';
import { PAGES as endpoints } from './words/endpoints.js';
import { PAGES as history } from './words/history.js';
import { PAGES as places } from './words/in.js';
import { PAGES as inflationCut } from './words/inflation-cut.js';
import { PAGES as jagpool } from './words/jagpool.js';
import { PAGES as jitoStakePool } from './words/jito-stake-pool.js';
import { PAGES as join } from './words/join.js';
import { PAGES as maintenance } from './words/maintenance.js';
import { PAGES as mapPage } from './words/map.js';
import { PAGES as missedVotes } from './words/missed-votes.js';
import { PAGES as moving } from './words/moving.js';
import { PAGES as overview } from './words/overview.js';
import { PAGES as pools } from './words/pools.js';
import { PAGES as postQuantum } from './words/post-quantum.js';
import { PAGES as sfdp } from './words/sfdp.js';
import { PAGES as spareServer } from './words/spare-server.js';
import { PAGES as stakingRewards } from './words/staking-rewards.js';
import { PAGES as unstake } from './words/unstake.js';
import { PAGES as zeroCommission } from './words/zero-commission.js';
import { PAGES as roadmap } from './words/roadmap.js';
import { PAGES as upgrades } from './words/upgrades.js';
import { PAGES as validatorEarnings } from './words/validator-earnings.js';
import { PAGES as validatorLocation } from './words/validator-location.js';
import { PAGES as validators } from './words/validators.js';
import { PAGES as week } from './words/week.js';
import { PAGES as whatIf } from './words/what-if.js';
import { PAGES as where } from './words/where.js';
import { PAGES as whoHearsWhom } from './words/who-hears-whom.js';

export { jitoRows, jitoVerdictText } from './words/jito-stake-pool.js';
export { providerWords, validatorWords } from './words/one.js';
export { weekPage } from './words/week.js';

/** path of the page -> the name of its files, what it reads, what it says; a file with "?" may be missing */
export const WORDS = { ...overview, ...datacenters, ...validators, ...where, ...history, ...endpoints, ...jitoStakePool, ...places, ...decentralization, ...clients, ...missedVotes, ...whoHearsWhom, ...compare, ...stakingRewards, ...zeroCommission, ...jagpool, ...pools, ...unstake, ...bestDays, ...upgrades, ...roadmap, ...sfdp, ...validatorLocation, ...inflationCut, ...join, ...validatorEarnings, ...moving, ...departures, ...mapPage, ...whatIf, ...maintenance, ...week, ...postQuantum, ...alerts, ...spareServer };
export const wordsOf = speaker(WORDS, ABOUT);
