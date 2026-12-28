/** Words of /spare-server: what a second server is for. */
import { failures, often, ofYear, restarts, spell } from '../updates.js';
import { code, link, MONTHS, NOW, num, PAST, speaker, up, word } from './base.js';

/** How to move the key of a validator to another server, by the makers of Agave. */
export const FAILOVER = 'https://docs.anza.xyz/operations/guides/validator-failover';
/** Counted by hand on 26 December 2026 among validators with more than 400,000 SOL: outages of more than an hour a year, always over a spare and never. */
const LARGE = { from_sol: 400000, always: 0.27, never: 0.34 };

function spareServer({ summary: s, updates: file }) {
  const all = file?.all, o = file?.over_a_spare;
  if (!s || !all?.over_a_spare || all.in_place?.minutes == null || !o?.of) return null;
  const days = file.updates_of_a_validator ? (Date.parse(file.meta.updated) - Date.parse(file.meta.since)) / 864e5 / file.updates_of_a_validator : null, lost = days ? (100 * all.in_place.minutes) / (days * 1440) : null;
  const m = restarts(file), a = m[0], b = m.at(-1), f = failures(file), tenth = Math.round(all.spare_pct / 10), name = (x) => MONTHS[+x.month.slice(5) - 1], [yes, , no] = f || [];
  return {
    title: 'What a spare server is for', at: file.meta.updated,
    about: `Not for updates: a restart takes ${all.in_place.minutes.toFixed(1)} minutes. For the day the first one fails, yes.`,
    lead: [`SONDA has watched [[${num(all.updates)}]] updates since 25 May 2026: a restart takes a validator offline for [[${all.in_place.minutes.toFixed(1)}]] minutes in the middle${lost ? `, and at one update in ${days > 12 && days < 16 ? 'two weeks' : `${Math.round(days)} days`} that is ${lost < 0.095 ? lost.toFixed(2) : lost.toFixed(1)}% of its votes` : ''}.`],
    asks: [
      ['How many validators have one?', [`${up(word(tenth))} of ten updates go over a second server, and [[${Math.round(all.over_a_spare.unseen_pct)}]] in 100 of those are not seen offline at all.`, `[[${num(o.always)}]] of ${num(o.of)} validators always do it that way, [[${num(o.never)}]] never do.`], 'have'],
      ...(f ? [['What happens when the server fails?', [`Those that always update over a spare were offline for more than an hour ${often(yes.a_year)}, those that never do ${often(no.a_year)}.`, `In a usual year it makes little difference: [[${spell(yes.hours_a_year)}]] offline in the middle and [[${spell(no.hours_a_year)}]], which is ${ofYear(no.hours_a_year - yes.hours_a_year).toFixed(2)}% of a year.`, `In a bad year it does. One in ten of those without a spare was offline for more than [[${spell(no.tenth_most_hours_a_year)}]], of those with one for more than [[${spell(yes.tenth_most_hours_a_year)}]].`], 'fails'],
        ['Is it the server or the operator?', ['Partly the operator. Who keeps a second server usually looks after the first one too.', `Among validators with more than ${num(LARGE.from_sol)} SOL there is hardly a difference: ${LARGE.always} such outages a year with a spare and ${LARGE.never} without one, counted in December 2026.`]]] : []),
      ...(a && b && a !== b ? [[`Is a restart getting ${b.minutes <= a.minutes ? 'faster' : 'slower'}?`, [`${Math.abs(b.minutes - a.minutes) < 0.3 ? 'Hardly.' : 'Yes.'} In ${name(a)} it took [[${a.minutes.toFixed(1)}]] minutes in the middle, in ${name(b)} [[${b.minutes.toFixed(1)}]].`, `One in ten takes more than ${Math.round(all.in_place.tenth_longest_min)}.`], 'faster']] : []),
      ['How do I switch without voting twice?', [`Only one server may hold the voting key at a time. Let the active one go over to a key without stake first, then give the voting key to the other, and take the record of its votes along: since Alpenglow that is the file ${code('vote_history')} and no longer the tower.`, `${link('The steps are in the docs of Anza', FAILOVER)}. Try them on testnet before you need them.`], 'switch'],
      ['How does SONDA see it?', ['Every minute it records the release, the address and whether a validator votes.', 'A new release at the same address is a restart. When the address changes within half an hour of it, the update went over a second server.', 'A break shorter than a minute is not seen, so here it says "not seen offline" and not "no downtime".']],
    ],
    table: {
      name: 'Offline when no update was near, by how validators take their updates', columns: [['updates_over_a_spare', 'Updates over a spare'], ['validators', 'Validators', num], ...(f ? [['long_outages_a_year', 'Longer than an hour, times a year', (v) => v.toFixed(1)], ['offline_in_a_year', 'Offline in a year, in the middle'], ['one_in_ten_more_than', 'One in ten more than']] : [])],
      rows: f ? f.map(x => ({ updates_over_a_spare: x.key, validators: x.validators, long_outages_a_year: x.a_year, offline_in_a_year: spell(x.hours_a_year), one_in_ten_more_than: spell(x.tenth_most_hours_a_year), hours_offline_in_a_year: x.hours_a_year, one_in_ten_more_than_hours: x.tenth_most_hours_a_year })) : ['always', 'sometimes', 'never'].map(k => ({ updates_over_a_spare: k, validators: o[k] })),
    },
  };
}

export const PAGES = {
  '/spare-server/': { file: 'spare-server', read: { summary: `${NOW}network_summary`, updates: `${PAST}updates` }, say: spareServer },
};
export const wordsOf = speaker(PAGES);
