// Cloudflare Pages: the answers of SONDA by a plain GET, /api/<question>?<arguments>. The page about them is /api/.
import { api } from '../../src/lib/api.js';

export const onRequest = api;
