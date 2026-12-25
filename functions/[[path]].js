// Cloudflare Pages: the words of a page in its HTML, and the same as /<page>.json, .md and .csv.
import { answer } from '../src/lib/words-page.js';

export const onRequestGet = answer;
export const onRequestHead = answer;   // checkers of links ask this first
