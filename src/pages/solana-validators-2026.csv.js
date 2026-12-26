/** The year 2026 month by month, as a table for a spreadsheet. */
import y from '../data/year-2026.json';
import { monthRows } from '../lib/year.js';

export const GET = () => { const rows = monthRows(y), keys = Object.keys(rows[0]); return new Response(`${keys.join(',')}\n${rows.map(r => keys.map(k => r[k] ?? '').join(',')).join('\n')}\n`); };
