/** Words of /validator-location, SIMD-0674. */
import { COMPARED, comparedText, foundationText } from '../../data/compared.js';
import { cardName, readCards } from '../cards.js';
import { ecef, LEADERS, proofRows, PROOFS, PROPOSAL } from '../ecef.js';
import { paceOf } from '../pace.js';
import { C, code, day, inPlaceOf, link, NOW, num, one, PAST, speaker } from './base.js';
import { goes } from './features.js';

const SOLYA = 'HwcVgFSgmfeeF7zGFUBLoVA8Hpx8rtwyfCrJ1npBaSVC';   // the example on the page: Solya

/** The two gates of the proposal: { may, must }, each { feature, state: queue, later, on or null }. */
export function locationGates(u) {
  const all = [['queue', u?.queue], ['later', u?.later], ['on', u?.opened]].flatMap(([state, xs]) => (xs || []).filter(f => f.simds?.includes('0674')).map(feature => ({ feature, state })));
  return { may: all.find(x => !/enforce/i.test(x.feature.title)) || null, must: all.find(x => /enforce/i.test(x.feature.title)) || null };
}

function validatorLocation({ summary: s, cards, pace }) {
  const c = s?.metrics?.validators?.location_check;
  if (!c?.online || !c.proven) return null;
  const { may, must } = locationGates(s.metrics.upgrades), opened = may?.state === 'on', forced = must?.state === 'on', ready = may?.feature.ready_stake_pct, only = c.basis?.databases?.validators, simd = link('SIMD-0674', PROPOSAL);
  const lead = [forced ? `Since epoch [[${must.feature.epoch}]] every Solana validator has to have its location in its vote account (${simd}), and the network cannot check it.` : opened ? `Since epoch [[${may.feature.epoch}]] every Solana validator can write its location into its vote account (${simd}), and the network cannot check it.` : `${simd}, merged on 23 December 2026, wants every Solana validator to write its location into its vote account, and the network cannot check it.`,
    `SONDA can: on ${day(s.timestamp)} it has proven [[${num(c.proven)}]] of [[${num(c.online)}]] by ping${only ? `, and only [[${num(only)}]] rest on IP databases alone` : ''}.`];
  const rows = readCards(cards).filter(r => r.stake_sol > 0 && ecef(r.lat, r.lon)).sort((a, b) => b.stake_sol - a.stake_sol), example = rows.find(r => r.vote === SOLYA), at = example && ecef(example.lat, example.lon);
  const row = (r) => { const [x, y, z] = ecef(r.lat, r.lon); return { name: cardName(r), vote_account: r.vote, city: r.city, country_code: r.country_code, provider: r.provider, known_by: PROOFS[r.basis]?.[0] ?? null, x, y, z, href: `/validator/?id=${r.vote}` }; };
  return {
    title: 'Registering the location of a Solana validator', lead,
    asks: [
      ['What would my validator register?', ['Three whole numbers, x, y and z: metres from the centre of the Earth, at height zero (ECEF, WGS84). The proposal allows the precision of a city, so the numbers on this page mean the city. If you know the coordinates of your datacenter, use those.', at ? `Solya, for example, runs in ${inPlaceOf(example.city, example.country_code)} and would register x = ${at[0]}, y = ${at[1]}, z = ${at[2]}.` : ''].filter(Boolean), 'what'],
      ['Can a validator register a false place?', ['Yes. The network only checks that the point lies on the surface of the Earth, not that a server stands there.', 'The proposal expects that a lie mostly hurts the one who tells it: its turn would come after leaders that are really far away.', 'From outside it can be seen, though. A ping needs about 1 ms for every 100 km there and back, so a node that answers in under 2 ms to probes in Hong Kong does not stand in Amsterdam.'], 'lie'],
      ['When does it start?', [forced ? `It has. Since epoch [[${must.feature.epoch}]] a validator without a location neither votes nor makes blocks.` : opened ? `The first step is done: since epoch [[${may.feature.epoch}]] validators may register.` : may?.state === 'queue' ? `It is in the queue for mainnet, without a date yet. ${goes(may.feature)}` : 'There is no date yet.', ...(forced ? [] : [opened ? 'After the second step they must.' : 'It comes in two steps: first validators may register, later they must.', 'After the second step a validator without a location neither votes nor makes blocks.'])], 'when'],
      ['What do I need for it?', ['The authorized withdrawer of the vote account has to sign, so find out where that key is.', ready == null ? 'And your software has to know the instruction.' : ready < 50 ? `And your software has to know the instruction: so far Firedancer and the clients built on it do, [[${one(ready)}]] of the stake. Agave does not yet, but Anza's library for vote accounts has had it since 21 December 2026 (${code('solana-vote-interface')} 11.0.0, ${code('UpdateLocation')}), and every place on SONDA passes its check.` : `And your software has to know the instruction: [[${one(ready)}]] of the stake runs such software.`], 'need'],
      ['How wrong are IP databases?', ['Mostly right, sometimes by half a continent.', 'In December 2026 one of them put a validator from Chicago in Alaska, 4,600 km away, and one from Newark in the Cayman Islands.', c.corrected ? `In [[${num(c.corrected)}]] cases the ping corrected the database.` : ''].filter(Boolean), 'bases'],
      ['Has anybody else checked these places?', [`Yes. ${link(COMPARED.name, COMPARED.url)} measures the round trip to validators on its own.`, comparedText(COMPARED, day(Date.parse(COMPARED.day))), foundationText()]],
      ['What is it for?', ['So that leaders who are close to each other make blocks one after another.', `In the simulation of the authors the average handover between two leaders takes 17 ms instead of 36. That is a separate proposal, ${link('SIMD-0675', LEADERS)}, still under discussion.`, ...(paceOf(pace) ? [`What distance costs today, timed on the chain: ${link(`[[${paceOf(pace).cost.value.toFixed(1)}%]] of Solana's time`, '/decentralization/#distance')}.`] : [])], 'why'],
    ],
    table: rows.length ? { name: 'What the 100 validators with the most stake would register', columns: [C.name, C.city, C.provider, ['known_by', 'Place known by'], ['x', 'x', String], ['y', 'y', String], ['z', 'z', String]], rows: rows.slice(0, 100).map(row), all: rows.map(row) }
      : { name: 'How SONDA knows where validators run', columns: [['known', 'Known'], C.validators, C.share], rows: proofRows(c).map(x => ({ known: x.long, validators: x.n, stake_pct: x.stake })) },
  };
}

export const PAGES = {
  '/validator-location/': { file: 'validator-location', read: { summary: `${NOW}network_summary`, cards: `${NOW}cards`, pace: `?${PAST}pace` }, say: validatorLocation },
};
export const wordsOf = speaker(PAGES);
