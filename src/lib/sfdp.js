/**
 * The Solana Foundation Delegation Program: its rules and which of its validators meet them.
 * The rules are those of https://solana.org/delegation-criteria and https://solana.org/faq, read
 * on 26 December 2026. What the Foundation asks of the software changes from epoch to epoch: the
 * collector reads it every hour (metrics.sfdp.versions). Only numbers and strings here, no page.
 */
import { codeOf } from './clients.js';
import { LISTED, ON_MAINNET } from '../data/metrics-listed.js';

export const CRITERIA = 'https://solana.org/delegation-criteria', ANSWER = 'https://solana.org/validators-search', JUDGED = 'https://solana.org/sfdp-validators/', METRICS_DOCS = 'https://docs.anza.xyz/clusters/available';
export const LIMIT = { commission_pct: 5, mev_commission_pct: 10, votes_pct: 95, votes_from: '2027-01-04', votes_from_sol: 25000, metrics_hours: 5, provider_pct: 25, site_pct: 15, others_sol: 1000000, others_new_sol: 300000, rules_of: '2026-11-06', testnet_passes: 5, testnet_of: 10, votes_in_force: null, metrics_in_force: null, months: 12, places: 100 };
/** The last time the Foundation took its stake back from those with an old release, from its transactions on the chain and the records of SONDA; hours since that epoch began. */
export const LATE = { epoch: 1124, needed: 'Agave 4.5.1 or Firedancer 26.11.5', day: '2026-12-26', at: '15:17', gone: 1126, proof: 'https://explorer.solana.com/address/mpa4abUkjQoAvPzREkh5Mo75hZhPFQ2FSH6w7dWKuQ5', sol: 1170000, validators: 19, seen_h: 13, kept_h: 9, lost_h: 18 };
/**
 * others_sol is the limit of stake from others that the Foundation has counted with, others_new_sol the one that it announced on
 * 6 November 2026 together with twelve months and a hundred places: who has more retires. It counted epoch 1123 with the old one.
 */
export const oldLimit = (LIMIT, program) => (LIMIT.others_sol > LIMIT.others_new_sol ? { sol: LIMIT.others_sol, epoch: program?.official?.epoch || 1123 } : null);
/** The stake of a member that does not come from the Foundation, in SOL, or null. */
export const fromOthers = (r) => r.sfdp?.others_sol ?? (r.stake_sources?.foundation_pct == null ? null : sol(r) * (1 - r.stake_sources.foundation_pct / 100));
/** The limits of now: those that the collector knows (metrics.sfdp.rules) come first, the Foundation changes them. */
export const limitsOf = (program) => ({ ...LIMIT, ...Object.fromEntries(Object.entries(program?.rules || {}).map(([k, v]) => [k === 'metrics_missed' ? 'metrics_hours' : k, v]).filter(([k, v]) => k in LIMIT && v != null)) });
/** Is a rule that was announced not in force yet: as the Foundation has applied it, once the collector has read that, else by the day. */
export const notYet = (L, rule = 'votes', now = Date.now()) => (L[`${rule}_in_force`] != null ? !L[`${rule}_in_force`] : now < Date.parse(L.votes_from));
/** [epoch, Agave, Firedancer, when it begins]: for the days before the collector knows them. */
const BY_HAND = [[1124, '4.5.1', '26.11.5'], [1129, '4.5.2', '26.11.5', '2026-12-30T08:30+00:00']];

/** What the software has to be: [{ epoch, agave, firedancer, begins }], the rule of now first, then every change that is known. */
export function versionsOf(epoch, given = null) {
  const all = (given?.length ? given.map(x => [x.epoch, x.agave, x.firedancer, x.begins]) : BY_HAND).filter(([e, a]) => e != null && a).sort((a, b) => a[0] - b[0]), now = all.filter(([e]) => e <= epoch).at(-1) || all[0];
  return [now, ...all.filter(([e]) => e > epoch)].filter((x, i, xs) => x && (!i || x[1] !== xs[i - 1][1] || x[2] !== xs[i - 1][2])).map(([e, agave, firedancer, begins]) => ({ epoch: e, agave, firedancer, begins: begins ? Date.parse(begins) : null }));
}
const parts = (v) => (/^\d+\.\d+/.test(v || '') ? v.split(/[^\d]+/).slice(0, 3).map(Number) : null);
/** Below 0 when version a is older than b, 0 when they are the same, null when one of them is not known. */
export function compare(a, b) {
  const x = parts(a), y = parts(b);
  if (!x || !y) return null;
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
/** Which of the two lines of versions a validator follows: "agave" or "firedancer"; "both" is Frankendancer, which the program does not take. */
export const lineOf = (r) => { const code = codeOf(r.client_type || 'Unknown'); return code === 'own' || !['agave', 'firedancer', 'both'].includes(code) ? (parts(r.version)?.[0] >= 20 ? 'firedancer' : 'agave') : code; };
/** Does the software of a validator meet a rule: true, false, null when its version cannot be seen. */
export function softwareOk(r, need) {
  if (lineOf(r) === 'both') return false;
  const c = compare(r.version, need[lineOf(r)]);
  return c == null ? null : c >= 0;
}

export const isMember = (r) => r.sfdp_state === 'Approved';
const sol = (r) => (r.activated_stake_lamports || 0) / 1e9;
/** Shares of all stake by hosting provider and by provider in one city: { provider: Map, site: Map }. The collector gives them for the members (sfdp.place). */
export function sharesOf(records) {
  const all = records.reduce((a, r) => a + sol(r), 0) || 1, provider = new Map(), site = new Map(), add = (map, key, v) => { if (key) map.set(key, (map.get(key) || 0) + (100 * v) / all); };
  for (const r of records) { add(provider, r.geolocation?.provider, sol(r)); add(site, siteOf(r), sol(r)); }
  return { provider, site };
}
export const siteOf = (r) => { const g = r.geolocation || {}, city = g.metro || g.city; return g.provider && city ? `${g.provider}, ${city}` : null; };
/** Share of the votes of the last finished epoch that landed, counted one by one. */
export const landedOf = (r) => { const v = r.votes?.previous; return !v?.possible ? null : v.admitted === false ? 0 : 100 * (1 - (v.missed || 0) / v.possible); };
/** The validator in the middle of the network by the same count. */
export const middleOf = (records) => { const v = records.map(landedOf).filter(x => x > 0).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; };
/** Votes against the validator in the middle, 100 = as many, by our own count of every vote. */
export function votesOf(r, middle) {
  const v = landedOf(r);
  return v == null || !middle ? null : (100 * v) / middle;
}
/** That share in words, with one digit; a share below the limit is never written as the limit. */
export const votesShare = (v, limit = LIMIT.votes_pct) => (v >= 99.95 ? '100%' : `${v < limit && +v.toFixed(1) >= limit ? (limit - 0.1).toFixed(1) : v.toFixed(1)}%`);
/** Does the collector already make votes_pct from the votes themselves (3.29.0): a record, or the list of fields of sfdp.json. */
export const countedByVotes = (x) => (Array.isArray(x) ? x.includes('votes_now_pct') : !!x && 'votes_now_pct' in x);

/** An epoch has as many slots, and a validator votes once for each; so close to the limit is worth a word. */
const SLOTS = 432000, NEAR = 2;
/**
 * How a validator of the program stands with its votes, the most urgent first: { state, epoch, pct, lost, minutes }, null when
 * they are not measured (little stake) or not known yet.
 *   "lost"     this epoch cannot reach the limit any more: lost = the part of all its votes that is gone, pct = what is left at most
 *   "running"  it does not vote now, and in so many minutes it comes to that
 *   "low"      the last epoch that is over had less than the limit
 *   "losing"   it votes, and this epoch has almost lost what it may
 *   "near"     the last epoch had hardly more than the limit
 *   "fine"
 * The last epoch is what the collector makes of it as the Foundation does (votes_pct), else our own count of every vote. Before version
 * 3.29.0, which also brought votes_now_pct, votes_pct came from rewards and showed only half of what was lost: it is not used.
 */
export function standingOf(r, summary) {
  const p = summary?.metrics?.sfdp, L = limitsOf(p), may = 100 - L.votes_pct, now = r.votes, prev = now?.previous, chain = summary?.metrics?.chain || {}, ms = chain.slot_time_ms || chain.slot_time_ms_typical;
  if (!isMember(r) || !(r.sfdp?.votes_count ?? sol(r) >= L.votes_from_sol)) return null;
  const theirs = countedByVotes(r.sfdp) && r.sfdp.votes_pct != null, seen = prev && (prev.admitted === false || prev.possible) && (summary.metrics.votes?.previous?.watched_pct ?? 0) >= 95;
  const pct = theirs ? r.sfdp.votes_pct : !seen ? null : prev.admitted === false ? 0 : 100 * (1 - (prev.missed_own || 0) / prev.possible), over = { epoch: theirs ? p?.votes_epoch ?? null : prev?.epoch ?? null, pct, lost: null, minutes: null };
  const runs = now?.epoch === summary?.epoch && (now.admitted === false || now.possible) ? { epoch: now.epoch, lost: now.admitted === false ? 100 : (100 * (now.missed_own || 0)) / SLOTS, minutes: null } : null;
  if (runs) runs.pct = 100 - runs.lost;
  if (runs && runs.lost >= may) return { state: 'lost', ...runs };
  if (runs && r.delinquent && ms) { const left = (((may - runs.lost) / 100) * SLOTS * ms) / 60000; return { state: 'running', ...runs, minutes: left > 20 ? Math.round(left / 5) * 5 : Math.max(1, Math.round(left)) }; }
  if (pct != null && pct < L.votes_pct) return { state: 'low', ...over };
  if (runs && runs.lost >= may - NEAR) return { state: 'losing', ...runs };
  return pct == null ? null : { state: pct < L.votes_pct + NEAR ? 'near' : 'fine', ...over };
}
/** Below the limit, in this epoch or in the last one. */
export const isBelow = (x) => x?.state === 'lost' || x?.state === 'low';

/**
 * The metrics of a validator of the program. As the Foundation has judged them (sfdp.official, since 3.29.0): { missed, hours, epoch,
 * epochs }, epochs = how many in a row had too few. Before that only whether it was on the list of December: { listed, as_of }.
 */
export function metricsOf(r, summary) {
  const o = r.sfdp?.official, all = summary?.metrics?.sfdp?.official;
  return o?.metrics_missed != null ? { missed: o.metrics_missed, hours: all?.metrics?.hours ?? null, epoch: all?.epoch ?? null, epochs: o.metrics_epochs || 0 } : { listed: ON_MAINNET.has(r.identity_pubkey), as_of: LISTED.as_of };
}
/** What the Foundation gave a member in the last epoch that it has judged: { epoch, state: "all", "part", "none", why: [text], without: epochs in a row }, null while it is not known. */
export function judgedOf(r, summary) {
  const o = r.sfdp?.official, all = summary?.metrics?.sfdp?.official;
  if (!o?.state || !all?.epoch) return null;
  const say = new Map((all.issues || []).map(x => [x.code, x.text]));
  return { epoch: all.epoch, state: { Bonus: 'all', Baseline: 'part', None: 'none' }[o.state] || 'part', why: (o.issues || []).map(k => say.get(k)).filter(Boolean), without: o.without || 0 };
}

/**
 * The testnet node of a member, as it is now: { ok, why }, null when it is not known. why: "gone" no such node, "silent" does not vote,
 * "old" too old already or from a later epoch. The program counts ten epochs of it: passed, once the collector has read them, and
 * missed = hours without metrics in the last one.
 */
export function testnetOf(r) {
  const x = r.sfdp?.testnet, past = r.sfdp?.official?.testnet;
  if (!x && !past) return null;
  const why = !x ? null : !x.seen ? 'gone' : x.delinquent ? 'silent' : x.version_from_epoch == null ? null : 'old';
  const ten = past?.of_ten;   // our count: a day ahead of the list of the Foundation (analyzer 3.32.0)
  return { ok: !why, why, version: x?.version, client: x?.client, needed: x?.version_needed, from: x?.version_from_epoch, passed: ten?.passed ?? past?.passed ?? null, tooFewAfter: ten?.too_few_after ?? null, enoughAfter: ten?.enough_after ?? null, missed: past?.metrics_missed ?? null };
}

/**
 * One validator against every rule, at a time: [{ key, state, value, soon, need }].
 * state: true, false, "over" = above a limit, but not a fault that costs the stake at once: a place that
 * the Foundation counts with a list of its own, more stake from others than the program is for, or a
 * testnet node that is in trouble now;
 * null = cannot be seen from outside. soon = not in force yet.
 */
export function checksOf(r, { shares, needs, limits: LIMIT, middle = null, summary = null, now = Date.now() }) {
  const [need, ...later] = needs, g = r.geolocation || {}, place = r.sfdp?.place, host = place?.provider_pct ?? shares.provider.get(g.provider), site = place?.site_pct ?? shares.site.get(siteOf(r)), test = testnetOf(r), stands = summary && standingOf(r, summary), votes = stands ? stands.pct : votesOf(r, middle), others = fromOthers(r), sent = isMember(r) ? metricsOf(r, summary) : null;
  const next = later.find(n => softwareOk(r, n) === false) || later[0], counted = r.sfdp?.votes_count ?? sol(r) >= LIMIT.votes_from_sol, under = (v, limit, else_ = false) => (v == null ? null : v <= limit || else_);
  return [
    { key: 'software', state: softwareOk(r, need), value: r.version, need },
    ...(next ? [{ key: 'next', state: softwareOk(r, next), value: r.version, need: next, soon: true }] : []),
    { key: 'votes', state: !counted ? true : votes == null ? null : votes >= LIMIT.votes_pct, value: counted ? votes : null, stands: counted ? stands : null, small: !counted, soon: notYet(LIMIT, 'votes', now) },
    { key: 'metrics', state: sent?.missed == null ? null : sent.missed <= LIMIT.metrics_hours, value: sent, soon: notYet(LIMIT, 'metrics', now) },
    { key: 'commission', state: under(r.commission, LIMIT.commission_pct), value: r.commission },
    { key: 'mev', state: under(r.mev_commission == null ? null : r.mev_commission / 100, LIMIT.mev_commission_pct), value: r.mev_commission == null ? null : r.mev_commission / 100 },
    { key: 'provider', state: host == null ? null : host < LIMIT.provider_pct || 'over', value: host },
    { key: 'site', state: under(site, LIMIT.site_pct, 'over'), value: site },
    { key: 'others', state: under(others, Math.min(LIMIT.others_sol, LIMIT.others_new_sol), 'over'), value: others },
    { key: 'testnet', state: !test ? null : test.passed != null && test.passed < LIMIT.testnet_passes ? false : (test.ok && !(test.passed < LIMIT.testnet_passes + 2 && test.passed != null) && !(test.missed > LIMIT.metrics_hours)) || 'over', value: test },
    { key: 'answers', state: null },
  ];
}
/** What the checks come to: "fails" a rule that is in force, "now" = only that of the software, "update" = the software of a later epoch, "votes" and "metrics" = the rules of January, "place" and "grown" = above a limit, "testnet" = only its testnet node, "ok". */
export function verdictOf(checks) {
  const missed = checks.filter(c => c.state === false), hard = missed.filter(c => !c.soon).map(c => c.key), soon = missed.map(c => c.key);
  const over = checks.filter(c => c.state === 'over').map(c => c.key);
  return hard.some(k => k !== 'software') ? 'fails' : hard.length ? 'now' : soon.includes('next') ? 'update' : soon.includes('votes') ? 'votes' : soon.includes('metrics') ? 'metrics' : over.includes('others') ? 'grown' : over.some(k => k !== 'testnet') ? 'place' : over.length ? 'testnet' : 'ok';
}
const NAME = { agave: 'Agave', firedancer: 'Firedancer' };
/** What the software of a member has to become for the program, as the collector says it: { from, begins, needed: "Agave 4.5.2" or null, now } or null. */
export function updateOf(r, summary) {
  const x = r.sfdp, from = x?.version_from_epoch, p = summary?.metrics?.sfdp;
  if (!isMember(r) || from == null || !p) return null;
  const begins = p.versions?.find(v => v.epoch === from)?.begins;
  return { from, begins: begins ? Date.parse(begins) : null, needed: x.version_needed ? `${NAME[lineOf(r)] || ''} ${x.version_needed}`.trim() : null, now: from <= summary.epoch };
}

/** The versions that a list of validators runs, against what is asked: [{ text, count, tone }], tone: ok, update, now, unseen. */
export function versionsRun(records, needs) {
  const now = needs[0], last = needs.at(-1), out = [];
  for (const [line, name] of [['agave', 'Agave'], ['firedancer', 'Firedancer']]) {
    const mine = records.filter(r => lineOf(r) === line && parts(r.version)), at = (test) => mine.filter(test), older = (r, v) => compare(r.version, v) < 0;
    const good = at(r => !older(r, last[line])), late = at(r => older(r, last[line]) && !older(r, now[line])), old = at(r => older(r, now[line])), kinds = [...new Set(late.map(r => r.version))];
    if (good.length) out.push({ text: `${name} ${last[line]} or newer`, count: good.length, tone: 'ok' });
    if (late.length) out.push({ text: kinds.length === 1 ? `${name} ${kinds[0]}` : `${name} from ${now[line]} to ${last[line]}`, count: late.length, tone: 'update' });
    if (old.length) out.push({ text: `${name} older than ${now[line]}`, count: old.length, tone: 'now' });
  }
  const both = records.filter(r => lineOf(r) === 'both').length, unseen = records.filter(r => lineOf(r) !== 'both' && !parts(r.version)).length;
  if (both) out.push({ text: 'Frankendancer', count: both, tone: 'now' });
  if (unseen) out.push({ text: 'not seen', count: unseen, tone: 'unseen' });
  return out;
}

/** Is a hosting provider above the limit of the program: { stake_pct, limit } or null. */
export function overLimit(summary, provider) {
  const p = summary?.metrics?.sfdp, x = provider && p?.places?.providers?.find(q => q.over && q.provider === provider);
  return x ? { stake_pct: x.stake_pct, limit: limitsOf(p).provider_pct } : null;
}
export const overText = (provider, x) => `${provider} holds ${x.stake_pct.toFixed(1)}% of all stake. The Solana Foundation Delegation Program asks for a provider with less than ${x.limit}%`;
/** How long a validator may be offline in an epoch and still have enough votes for the Foundation's program, in minutes. */
export const mayMiss = (s) => { const c = s?.metrics?.chain || {}, ms = c.slot_time_ms_typical || c.slot_time_ms; return ms ? Math.floor(((100 - limitsOf(s.metrics.sfdp).votes_pct) / 100) * 432000 * ms / 300000) * 5 : null; };
