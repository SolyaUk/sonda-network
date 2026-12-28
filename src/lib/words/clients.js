/** Words of /clients. */
import { order } from '../plain.js';
import { codeOf, CODES, codeShare, stacked } from '../clients.js';
import { failureOf, STOPS } from '../decentralization.js';
import { clientLines, joinClients } from '../past-lines.js';
import { C, day, known, list, monthYear, one, PAST, speaker, two } from './base.js';

const YEAR = 365 * 86400000;

function clientsPage({ trends: t, past }) {
  if (!t?.epochs?.length || !t.by?.client) return null;
  const old = past && past.epochs[past.epochs.length - 1] === t.epochs[0] - 1 ? past : null, a = old?.epochs.length || 0, m = t.epochs.length, dates = [...(old?.dates || []), ...t.dates], end = dates.length - 1;
  const all = joinClients(old?.clients || {}, clientLines(t), a, m), now = Object.entries(all).map(([name, x]) => [name, x[end] || 0]).filter(([name, v]) => v > 0 && known(name)).sort((p, q) => q[1] - p[1]), names = now.map(([name]) => name);
  if (now.length < 2) return null;
  const lead = [`On ${day(dates[end])} ${now[0][0]} runs [[${one(now[0][1])}]] of Solana's stake, ${list(now.slice(1, 5).map(([name, v]) => `${name} [[${one(v)}]]`))}.`];
  let most = { v: 0 };
  for (const [name, x] of Object.entries(all)) x.forEach((v, i) => { if (v > most.v) most = { v, i, name }; });
  if (most.v - now[0][1] >= 10) lead.push(`In ${monthYear(dates[most.i])} ${most.name} alone had [[${one(most.v)}]].`);
  const line = `No client has more than ${Math.ceil(now[0][1])}% of the stake.${most.v - now[0][1] >= 10 ? ` In ${monthYear(dates[most.i])} one of them had ${Math.round(most.v)}%.` : ''}`;
  // a year ago, or the first epoch we know
  const ago = Math.max(0, dates.findIndex(d => Date.parse(d) >= Date.parse(dates[end]) - YEAR)), fire = codeShare(all, 'firedancer', end), fire0 = codeShare(all, 'firedancer', ago), half = codeShare(all, 'both', end), half0 = codeShare(all, 'both', ago), agave = codeShare(all, 'agave', end);
  const own = names.filter(name => codeOf(name) === 'firedancer'), built = own.filter(name => name !== 'Firedancer'), of = (name) => `${name} ([[${one(all[name][end])}]])`, firedancer = [];
  if (fire > 0) firedancer.push(`[[${one(fire)}]] of the stake${built.length ? `, counting ${own.includes('Firedancer') ? of('Firedancer') : 'the clients'} ${own.includes('Firedancer') ? `and the client${built.length === 1 ? '' : 's'} built on it, ` : 'built on it, '}${list(built.map(of))}` : ''}.`, `In ${monthYear(dates[ago])} it was [[${one(fire0)}]].`);
  if (half0 >= 1) firedancer.push(`Frankendancer, the version half way there, had [[${one(half0)}]] in ${monthYear(dates[ago])} and ${half < 0.05 ? 'is gone now' : `has [[${one(half)}]] now`}.`);
  const why = ['A bug in one client stops only the validators that run it, and a bug in code that many clients share stops them all.', `[[${one(agave)}]] of the stake runs code that goes back to Agave, so a bug there could ${agave >= STOPS ? 'stop finality' : 'slow finality down'}.`];
  if (fire > 0) why.push(`If the validators on Firedancer code went silent, ${failureOf(fire) === 'ok' ? 'blocks would still become final in one round of votes' : failureOf(fire) === 'slow' ? 'blocks would still become final, in two rounds of votes instead of one' : 'finality would stop too'}.`);
  const back = Math.max(0, dates.findIndex(d => Date.parse(d) >= Date.parse(dates[end]) - 30 * 86400000)), order = stacked(Object.keys(all));
  const unsure = (i) => old?.unsure && old.epochs[i] >= old.unsure.from_epoch && old.epochs[i] <= old.unsure.to_epoch;
  return {
    title: 'Which software runs Solana', about: line, at: t.meta?.updated || dates[end], epoch: t.epochs[m - 1], lead,
    asks: [['How much of Solana runs Firedancer?', firedancer, 'firedancer'], ['Why does it matter?', why, 'why']].filter(([, x]) => x.length),
    table: {
      name: 'Clients of Solana validators by stake', columns: [['client', 'Client'], ['code', 'Code'], C.share, C.validators, C.change, ['year_ago_pct', `In ${monthYear(dates[ago])}`, one]],
      rows: now.map(([client, v]) => ({ client, code: CODES[codeOf(client)], stake_pct: two(v), validators: t.by.client[client]?.validators[m - 1] ?? null, change_30d_points: two(v - (all[client][back] || 0)), year_ago_pct: two(all[client][ago] || 0), href: `/validators/?client=${encodeURIComponent(client)}` })),
      // every epoch, a column for each client; for some epochs of 2026 only the sum of Jito and JitoBAM is known
      since: monthYear(dates[0]), history: () => dates.map((date, i) => ({ date, epoch: i < a ? old.epochs[i] : t.epochs[i - a], ...Object.fromEntries(order.map(name => [name, all[name][i] ?? null])), jito_and_jitobam: unsure(i) ? old.unsure.together_pct[old.epochs[i] - old.unsure.from_epoch] : two((all.Jito?.[i] || 0) + (all.JitoBAM?.[i] || 0)) })),
    },
  };
}

export const PAGES = {
  '/clients/': { file: 'clients', read: { trends: `${PAST}trends` }, say: clientsPage },
};
export const wordsOf = speaker(PAGES);
