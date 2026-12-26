// Cloudflare Pages: /week/<year>-W<nn>/, the page of one finished week, made of the page /week/.
import { weekAnswer } from '../../src/lib/words-page.js';

export const onRequestGet = weekAnswer;
export const onRequestHead = weekAnswer;
