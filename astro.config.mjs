// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://sonda.network',
  vite: {
    plugins: [tailwindcss()]
  },
  // /validator and /datacenter show the one named in the address, without it there is nothing;
  // /jagpool is not linked anywhere yet: the pool looks at it first
  integrations: [sitemap({ filter: (page) => !/\/(validator|datacenter|jagpool)\/$/.test(page) })]
});