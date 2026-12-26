/**
 * The history as tables (contract R15.48): datasets/*.csv on data.sonda.network, one row for one
 * fact, once an epoch, listed with the meaning of every column in datasets/index.json. A copy of
 * that list is kept with the site (src/data/datasets.json, tools/past-months.mjs), so that the page
 * and search engines of datasets have the words at once; the browser brings the counts up to date.
 */
import { fmt } from './formatters.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const sizeText = (bytes) => (bytes >= 950000 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);
/** "55,843 rows since May 2021, 2.1 MB" */
export const extentText = (d) => `${fmt(d.rows)} rows${d.from ? ` since ${MONTHS[+d.from.slice(5, 7) - 1]} ${d.from.slice(0, 4)}` : ' for today'}, ${sizeText(d.bytes)}`;
/** What search engines of datasets want to read: a sentence with the names of the columns. */
export const aboutTable = (d) => `${d.description.replace(/\.?$/, '.')} Solana mainnet, CSV. Columns: ${d.columns.map(c => c.name).join(', ')}.`;
