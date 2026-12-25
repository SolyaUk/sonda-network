// Cloudflare Pages: the name and the figures of a provider in previews of links to its page.
import { linkPreview } from '../src/lib/link-preview.js';

export const onRequestGet = linkPreview('datacenter');
