/** Every stop of mainnet as a table for a spreadsheet. */
import { csv } from '../lib/outage-files.js';

export const GET = () => new Response(csv());
