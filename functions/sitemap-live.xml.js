// Cloudflare Pages: a sitemap with the page of every validator and provider of mainnet.
import { liveSitemap } from '../src/lib/link-preview.js';

export const onRequestGet = liveSitemap;
export const onRequestHead = liveSitemap;
