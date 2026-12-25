// Cloudflare Pages: SONDA for AI assistants, a server of the Model Context Protocol.
import { mcp } from '../src/lib/mcp.js';

export const onRequest = mcp;
