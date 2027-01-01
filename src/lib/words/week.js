/** Words of /week. */
import { shortKey } from '../cards.js';
import { townName } from '../countries.js';
import { flowBetween, flowOf } from '../stake-flow.js';
import { steep, weekEvents, weekOf } from '../week.js';
import { C, day, hostName, link, list, num, one, PAST, sol, speaker, up, word } from './base.js';

/** "London, GB" as a link to the validators there, by its short name. */
const spot = (key) => { const [, city, cc] = key.match(/^(.*), ([A-Z]{2})$/) || [null, key, '']; return cc ? link(townName(city), `/validators/?cluster=mainnet-beta&city=${encodeURIComponent(city)}`) : key; };
const pts = (v) => `[[${Math.abs(v) < 0.095 ? Math.abs(v).toFixed(2) : Math.abs(v).toFixed(1)}]]`, who = (x) => link(x.name || shortKey(x.identity || x.vote), `/validator/?id=${x.vote}`);

/** The words of a week; id is that of a finished one, null for the last seven days. */
export function weekPage({ week: doc, flow }, id = null) {
  const w = weekOf(doc);
  if (!w || w.validators == null) return null;
  const moved = flowBetween(flowOf(flow), w.meta.from_epoch, w.meta.to_epoch), rest = moved ? moved.coming - moved.leaving : 0;
  const [upC, downC] = [w.shares.city?.up?.[0], w.shares.city?.down?.[0]], [upP, downP] = [w.shares.provider?.up?.[0], w.shares.provider?.down?.[0]], loud = steep(w), pct_ = (v) => `${Number(v.toFixed(2))}%`;
  const lead = [`In the week from ${w.range}, [[${num(w.came.length)}]] ${w.came.length === 1 ? 'validator' : 'validators'} came to Solana, [[${num(w.left.length)}]] left and [[${num(w.moved.length)}]] moved, and [[${num(w.validators)}]] ${id ? 'ran at its end' : 'run now'}.`];
  if (upC && downC && upC.change >= 0.2 && downC.change <= -0.2) lead.push(`${spot(upC.name)} gained ${pts(upC.change)} points of all stake, ${spot(downC.name)} lost ${pts(downC.change)}.`);
  if (loud.length) lead.push(`${`[[${up(word(loud.length))}]] validator${loud.length === 1 ? '' : 's'}`} raised the commission to ${loud.length > 1 && loud.at(-1).to !== loud[0].to ? `[[${pct_(loud.at(-1).to)}]] or more` : `[[${pct_(loud[0].to)}]]`}.`);
  const asks = [];
  if (w.raised.length) asks.push(['Who raised the commission?', [`${list([...w.raised].sort((a, b) => b.stake_sol - a.stake_sol).slice(0, 8).map(x => `${who(x)} from [[${pct_(x.from)}]] to [[${pct_(x.to)}]]`))}${w.raised.length > 8 ? `, and ${num(w.raised.length - 8)} more` : ''}.`, 'The rewards of an epoch are paid by the commission that stood when the epoch before it began, so stakers have at least one epoch to leave.']]);
  if (upP && downP) asks.push(['Which hosts gained and which lost?', [`${hostName(upP.name)} gained ${pts(upP.change)} points of the stake and has [[${one(upP.stake_pct[1])}]].`, `${hostName(downP.name)} lost ${pts(downP.change)} and has [[${one(downP.stake_pct[1])}]].`]]);
  if (moved) asks.push(['How much stake moved?', [`At the ends of ${moved.epochs === 1 ? 'one epoch' : `${word(moved.epochs)} epochs`} [[${sol(moved.coming)}]] moved in and [[${sol(moved.leaving)}]] moved out, [[${sol(Math.abs(rest))}]] more ${rest < 0 ? 'out than in' : 'in than out'}.`, 'Stake that changes its validator is in both: it moves out of one and, an epoch later, in to the next.']]);
  if (w.outages.length) asks.push(['Did validators fail together?', w.outages.slice(0, 4).map(e => `On ${day(e.start * 1000)}, [[${num(e.validators)}]] validators at ${hostName(e.provider)} went silent together for ${num(e.minutes)} ${e.minutes === 1 ? 'minute' : 'minutes'}, with [[${one(e.stake_pct)}]] of the stake.`)]);
  if (w.opened.length) asks.push(['What is new in the protocol?', [`${w.opened.length === 1 ? 'One new rule' : `${up(word(w.opened.length))} new rules`} went live on mainnet: ${list(w.opened.slice(0, 6).map(g => `${g.title}${g.simds?.length ? ` (SIMD-${g.simds.join(', SIMD-')})` : ''}`))}.`]]);
  const events = weekEvents(w);
  return {
    title: id ? `Solana validator news, ${w.range}` : 'Solana validator news this week', about: `Who came, who left, who moved and who raised the commission, ${w.range.replace(/ \d{4}$/, '')}.`, at: `${w.meta.to}T00:00:00Z`, epoch: w.meta.to_epoch, lead, asks,
    table: { name: 'Everything that happened', columns: [['date', 'Date'], ['what', 'What'], C.name, ['from', 'From'], ['to', 'To'], C.stake], rows: events.slice(0, 100).map(e => ({ ...e, name: e.name || shortKey(e.vote_account), href: `/validator/?id=${e.vote_account}` })), all: events.map(e => ({ ...e, name: e.name || shortKey(e.vote_account) })) },
  };
}

export const PAGES = {
  '/week/': { file: 'week', read: { week: `${PAST}week`, flow: `?${PAST}stake_flow` }, say: (data) => weekPage(data) },
};
export const wordsOf = speaker(PAGES);
