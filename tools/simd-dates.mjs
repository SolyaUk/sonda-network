/**
 * The day of every numbered proposal of Solana, as its authors wrote it: src/data/simd-dates.js, { '0326': '2025-07-25', ... }.
 * node tools/simd-dates.mjs <a clone of github.com/solana-foundation/solana-improvement-documents>
 * A proposal that is still a pull request is not in the clone: its number stays when the file had it before.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const from = process.argv[2], to = new URL('../src/data/simd-dates.js', import.meta.url);
if (!from) { console.error('Which folder is the clone in?'); process.exit(1); }
let dates = {};
try { dates = Object.fromEntries([...readFileSync(to, 'utf8').matchAll(/'(\d{4})': '(\d{4}-\d\d-\d\d)'/g)].map(m => [m[1], m[2]])); } catch { /* the first time */ }
for (const name of readdirSync(`${from}/proposals`)) {
  const n = /^(\d{4})-.+\.md$/.exec(name)?.[1], day = n && /^created:\s*['"]?(\d{4}-\d\d-\d\d)/m.exec(readFileSync(`${from}/proposals/${name}`, 'utf8').slice(0, 2000))?.[1];
  if (day) dates[n] = day;
}
const list = Object.entries(dates).sort(([a], [b]) => (a < b ? -1 : 1));
const rows = Array.from({ length: Math.ceil(list.length / 6) }, (_, i) => `  ${list.slice(6 * i, 6 * i + 6).map(([n, day]) => `'${n}': '${day}'`).join(', ')},`);
writeFileSync(to, `/** The day on which each proposal (SIMD) was written, in the words of its authors. Made by tools/simd-dates.mjs. */\nexport const DATES = {\n${rows.join('\n')}\n};\n`);
console.log(`${list.length} proposals, the last from ${list.map(x => x[1]).sort().at(-1)}`);
