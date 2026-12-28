/** Every stop of mainnet as Markdown, for those who read a page as text. */
import { markdown } from '../lib/outage-files.js';

export const GET = () => new Response(markdown());
