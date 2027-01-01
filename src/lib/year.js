/**
 * A year of mainnet in words, figures and rows, from src/data/year-<year>.json (tools/year.mjs).
 * The page is written with these when the site is built, and so are its files. Only numbers and
 * strings here, no page.
 */
import { continentOf, countryName } from './countries.js';
import { notHalf } from './decentralization.js';
import { grouped } from './plain.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "24 December" */
export const dayOf = (d) => `${+d.slice(8, 10)} ${MONTHS[d.slice(5, 7) - 1]}`;
export const monthOf = (d) => MONTHS[d.slice(5, 7) - 1];
export const num = grouped;
export const one = (v) => `${v.toFixed(1)}%`;
const last = (xs) => xs[xs.length - 1], at0 = (xs) => xs.find(v => v != null), WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const word = (n) => WORDS[n] ?? num(n);
const up = (t) => t[0].toUpperCase() + t.slice(1), town = (key) => key.replace(/, [A-Z]{2}$/, '').replace('Frankfurt am Main', 'Frankfurt');

/** Where a day stands in the year, 0 to 1. */
export const inYear = (y, d) => (Date.parse(`${String(d).slice(0, 10)}T00:00:00Z`) - Date.UTC(y.year, 0, 1)) / (Date.UTC(y.year + 1, 0, 1) - Date.UTC(y.year, 0, 1));

const iso = (t) => new Date(t * 1000).toISOString();
/** Why so many left a provider at once, where the provider has said it itself. */
const LEFT_WHY = { 'Latitude.sh': 'most of it left after [the break-in there](/departures/)' };
/** [words](address), of this site or of another one */
const LINK = /\[([^\]]+)\]\((\/[^)]*|https:\/\/[^)\s]*)\)/g;
/** A sentence with [[figures]] and [links](/address/) for a page, for plain text and for Markdown. */
export const htmlOf = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[\[(.+?)\]\]/g, '<b>$1</b>').replace(LINK, (all, text, href) => `<a href="${href}"${href[0] === '/' ? '' : ' target="_blank" rel="noopener"'}>${text}</a>`);
export const plainOf = (t) => t.replace(/\[\[(.+?)\]\]/g, '$1').replace(LINK, '$1');
/** An answer without a link that stands alone at its end: for JSON, where nothing can be pressed. */
export const answerOf = (a) => plainOf(a.filter(t => !/^\[[^\]]+\]\(\/[^)]*\)$/.test(t)).join(' '));
export const mdOf = (t) => t.replace(/\[\[(.+?)\]\]/g, '$1').replace(/\[([^\]]+)\]\((\/[^)]*)\)/g, '[$1](https://sonda.network$2)');
/** What has become of those who ran on the first day, and who is new. */
export const groupsOf = (y) => {
  const v = y.validators, over = y.complete;
  return [
    ['same', v.still - v.elsewhere, over ? 'stayed where they were' : 'are where they were'], ['moved', v.elsewhere, `${over ? '' : 'have '}changed city or provider`],
    ['gone', v.start - v.still, `${over ? '' : 'have '}stopped`], ['new', v.came, over ? 'came during the year' : 'have come since'],
  ];
};

/** The page in sentences; [[...]] are the figures. Two tenses: while the year goes on, and when it is over. */
export function yearWords(y) {
  const v = y.validators, [same, moved, gone] = groupsOf(y).map(g => g[1]), city = town(y.top_city.name), fire = y.firedancer_code, alone = (k) => `${one(y.clients[k][0])} to ${one(last(y.clients[k]))}`, days = y.releases.filter(r => r.days != null), third = y.third;
  const over = y.complete, lost = v.by_month.filter(m => m.left > m.came).length, worst = y.outages.reduce((a, e) => (e.stake_pct > a.stake_pct ? e : a)), second = y.city.lost[0];
  return {
    title: `How Solana's validators changed in ${y.year}`,
    about: `Of the ${num(v.start)} that ran on 1 January ${y.year}, only ${num(same)} ${over ? 'ended the year where they had begun it' : 'are still where they were'}.`,
    lead: [`[[${num(moved)}]] ${over ? '' : 'have '}moved and [[${num(gone)}]] ${over ? '' : 'have '}stopped.`, `With [[${num(v.came)}]] new ones that ${over ? 'made' : 'makes'} [[${num(v.end)}]] ${over ? 'at the end of the year' : 'now'}.`],
    cards: [
      { id: 'validators', name: 'Validators', was: num(v.start), now: num(v.end), line: v.line, say: lost === v.by_month.length ? 'In every month of the year more of them left than came.' : `In ${word(lost)} of ${word(v.by_month.length)} months more of them left than came.` },
      { id: 'city', name: `Stake in ${city}`, was: one(y.top_city.line[0]), now: one(last(y.top_city.line)), line: y.top_city.line, say: third.city[0] > last(third.city) ? `${up(word(third.city[0]))} cities held a third of the stake in January, ${over ? `at the end ${city} alone did` : `now ${city} alone does`}.` : `${town(second[0])} lost the most, ${(second[1] - second[2]).toFixed(1)} points.` },
      { id: 'risk', name: 'Shared risk', was: one(y.shared_risk[0]), now: one(last(y.shared_risk)), line: y.shared_risk, say: 'How much stake goes silent together with an average SOL when its provider or its country fails.' },
      { id: 'jito', name: 'Stake on Jito and JitoBAM', was: one(y.jito_and_jitobam[0]), now: one(last(y.jito_and_jitobam)), line: y.jito_and_jitobam, say: `Jito went from ${alone('Jito')}, JitoBAM from ${alone('JitoBAM')}.` },
      { id: 'firedancer', name: 'Stake on Firedancer code', was: one(fire[0]), now: one(last(fire)), line: fire, say: `Frankendancer, half of it Agave, had ${one(y.code.both[0])} and is ${y.code.both[1] ? `down to ${one(y.code.both[1])}` : 'gone'}.` },
      { id: 'upgrade', name: 'Days to a new version', was: String(days[0].days), now: String(last(days).days), bars: days, say: `From the call to install a release to 95% of the stake: ${days[0].release} in ${monthOf(days[0].most)}, ${last(days).release} in ${monthOf(last(days).most)}.` },
    ],
    asks: [
      ['Is Solana more decentralized than a year ago?', [`By software a little more: the share of stake that depends on Agave code went from [[${one(y.on_agave_code[0])}]] to [[${one(y.on_agave_code[1])}]].`, `By place no: ${city} grew from [[${one(y.top_city.line[0])}]] to [[${one(last(y.top_city.line))}]] of the stake, and what a failure of one provider or one country takes with it on average went from ${one(y.shared_risk[0])} to [[${one(last(y.shared_risk))}]].`, `A third of the stake ${over ? 'was' : 'is'} held by [[${num(last(third.validator))}]] validators${over ? ' at the end' : ''}, ${third.validator[0] === last(third.validator) ? 'as many as in January' : `${num(third.validator[0])} in January`}.`]],
      ['Why are there fewer validators?', [`[[${num(gone)}]] of the ${num(v.start)} that ran on 1 January ${y.year} ${over ? '' : 'have '}stopped, and [[${num(v.came)}]] of ${over ? `the ${num(v.end)} that ran at its end were` : 'those who run now are'} new.`, `Mostly the small ones went: of the validators with less than ${num(y.lasted.line_sol)} SOL ${over ? 'in January' : 'a year ago'} [[${y.lasted.small_pct}]] in 100 ${over ? 'were left' : 'still vote'}, of the bigger ones [[${y.lasted.large_pct}]].`, `${y.lasted.year_before_pct < y.lasted.all_pct ? 'The year before was harder' : 'The year before was easier'}: [[${y.lasted.year_before_pct}]] in 100 were left after it, this time [[${y.lasted.all_pct}]].`, 'SONDA sees who stops and not why.', '[How much stake a validator needs](/validator-earnings/)']],
      ...(v.before ? [[`Did Solana lose half of its validators in ${y.year}?`, notHalf({ before: v.before, begun: v.start, end: v.end, over: y.complete }, (text, href) => `[${text}](${href})`)]] : []),
      [`Where did the stake go in ${y.year}?`, [`${last(y.top_city.line) > y.top_city.line[0] ? 'To' : 'Not to'} ${city}: it had [[${one(y.top_city.line[0])}]] of the stake in January and ${over ? '' : 'has '}[[${one(last(y.top_city.line))}]] ${over ? 'at the end of the year' : 'now'}.`, `${listOf(y.city.lost.slice(0, 4).map(([k]) => town(k)))} lost the most.`, `By number of validators ${y.more_validators.slice(0, 2).every(([cc]) => continentOf(cc) === 'AS') ? 'it was Asia that grew' : 'two countries grew the most'}: ${listOf(y.more_validators.slice(0, 2).map(([cc, a, b]) => `${countryName(cc)} from ${a} to [[${b}]]`))}.`, '[The map week by week](/history/)']],
      ['Which hosting providers grew?', [`${y.provider.gained.slice(0, 2).map(([k, a, b], i) => `${k}, from ${one(a)}${i ? '' : ' of the stake'} to [[${one(b)}]]`).join(', and ')}.`, `${y.top_provider.name} ${over ? 'stayed' : 'is still'} the largest with [[${one(y.top_provider.now)}]].`, ...y.left.filter(e => e.now_pct < e.before_pct * 0.6).map(e => `${e.provider} had ${one(e.before_pct)} on ${dayOf(iso(e.t))} and ${over ? '' : 'has '}[[${one(e.now_pct)}]] ${over ? 'at the end of the year' : 'now'}: ${LEFT_WHY[e.provider] || 'most of it left at once'}.`)]],
      [over ? `How did the software of validators change in ${y.year}?` : 'What do validators run now?', [`In January [[${one(y.jito_and_jitobam[0])}]] of the stake ran on the client of Jito, with BAM or without, ${over ? 'at the end of the year it was' : 'now it is'} [[${one(last(y.jito_and_jitobam))}]].`, `Harmonic ${y.harmonic[1] > y.harmonic[0] ? 'grew' : 'fell'} from ${one(y.harmonic[0])} to [[${one(y.harmonic[1])}]].`, `Frankendancer, half Firedancer and half Agave, had ${one(y.code.both[0])} and is ${y.code.both[1] ? `down to ${one(y.code.both[1])}` : 'gone'}.`, `Firedancer, with the clients built on it, went from ${one(fire[0])} to [[${one(last(fire))}]].`, '[Which software runs Solana](/clients/)']],
      ['What changed in the rules?', [`[[${num(y.features)}]] new rules went live.`, ...(y.slots.length > 1 ? [`A slot takes [[${last(y.slots)[0]} ms]] instead of 400, in ${word(y.slots.length)} steps between ${monthOf(y.slots[0][1])} and ${monthOf(last(y.slots)[1])}, so an epoch lasts about one day and not two.`] : []), ...(y.alpenglow.date ? [`On ${dayOf(y.alpenglow.date)} Alpenglow replaced the old consensus: votes are no longer transactions, and a validator pays 0.8 SOL for an epoch instead of a fee for every vote.`] : [])]],
      [`Did Solana stop in ${y.year}?`, ['No. Mainnet has run without a stop since 6 February 2024.', `It came closest on ${dayOf(iso(worst.t))}: ${num(worst.validators)} validators at ${worst.provider} with [[${one(worst.stake_pct)}]] of the stake were silent for ${worst.minutes} minutes, and by the rules of that time a third gone would have kept new blocks from becoming final.`, ...y.left.filter(e => LEFT_WHY[e.provider] && e.wave).map(e => `On ${dayOf(iso(e.t))}, after the break-in at ${e.provider}, [[${e.wave.stake_pct}%]] of all stake went to other providers within ${e.wave.minutes} minutes, and the network [did not feel it](/departures/).`), ...(y.thin ? [`On ${dayOf(iso(y.thin.t))} up to [[${one(y.thin.max_pct)}]] of the blocks were missing for ${y.thin.minutes} minutes: ${y.thin.why.replace(/^(A|An|The) /, m => m.toLowerCase()).replace(/\.$/, '')}.`] : []), '[Every outage of Solana](/outages/)']],
      ...(y.complete || !y.ahead ? [] : [[`What comes in ${y.year + 1}?`, [`Agave ${y.ahead.release} is due on mainnet from ${dayOf(y.ahead.day)}${y.ahead.rules ? `, and [its new rules](/upgrades/) can go live from ${dayOf(y.ahead.rules)}` : ''}.`, '[Post-quantum signatures](/post-quantum/) are planned for February.', '[A faster cut of inflation](/inflation-cut/) waits in the queue, and validators may have to [write their location on the chain](/validator-location/).']]]),
    ],
  };
}
export const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/** The first epoch of every month and the last one: a row of the table and of the files. */
export function monthRows(y) {
  const at = y.dates.map((d, i) => (i && y.dates[i - 1].slice(0, 7) === d.slice(0, 7) ? -1 : i)).filter(i => i >= 0), fire = y.firedancer_code;
  return [...at, y.dates.length - 1].filter((i, k, all) => all.indexOf(i) === k).map(i => ({
    date: y.dates[i], epoch: y.epochs[i], validators: y.validators.line[i], shared_risk_pct: y.shared_risk[i], [`${town(y.top_city.name).toLowerCase()}_pct`]: y.top_city.line[i], jito_and_jitobam_pct: y.jito_and_jitobam[i], firedancer_code_pct: fire[i],
    validators_with_a_third: y.third.validator[i],
  }));
}
/** Name of a place of one kind for a row, without a mark. */
export const labelOf = (dim, key) => (dim === 'country' ? countryName(key) : dim === 'city' ? town(key) : key);
