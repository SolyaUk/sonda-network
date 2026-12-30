/** Words of /upgrades: the queue of features. */
import { usualText } from './features.js';
import { CALENDARS, comingUp, linksOf } from '../calendar.js';
import { aheadOf, behind, FAMILY, findFeature, INFLATION, plainOf, simdText, stepsOf, storagePrice, tokenAccountText, USUAL } from '../upgrades.js';
import { about, day, epochEnd, link, list, nextRelease, NOW, num, one, PAST, speaker, two, up, word } from './base.js';

/** The rows of the queue, as the page and the files show them. */
export const queueRows = (u) => (u?.queue || []).map(f => { const [name, note] = plainOf(f, u); return { feature: f, name, note, simd: simdText(f), ready_stake_pct: f.ready_stake_pct, ready_validators: f.ready_validators, agave: f.min?.agave || null, firedancer: f.min?.firedancer || null, next: stepsOf(f).find(x => x.state !== 'on')?.name || null }; });

/** A date without its cluster in front: "Testnet: the new rules begin" is ["testnet", "the new rules begin"], "Devnet moves to Agave 5.0" stays whole. */
const parted = (title) => { const [, where, what] = /^(Testnet|Devnet|Mainnet): (.+)$/s.exec(title.replace(/\.$/, '')) || [null, '', title.replace(/\.$/, '')]; return [where.toLowerCase(), what]; };
/** The next step of a release, and the days of mainnet. What pools and programs plan is not an upgrade. */
export function releaseDates(calendar, u, now) {
  const soon = comingUp(calendar, now).filter(x => x.kind === 'release'), next = nextRelease(u), out = [];
  if (!soon.length) return out;
  // of what is planned for one day, the day when new rules begin to open says the most
  const e = soon.filter(x => x.day === soon[0].day).find(x => /begin to open/.test(x.title)) || soon[0], [where, what] = parted(e.title);
  out.push(`The next upgrade step is on [[${day(e.t)}]]${where ? `, on ${where}` : ''}: ${what}.`);
  if (next && e.day < next.recommended[0]) out.push(`On mainnet Agave ${next.release} is recommended to everybody on [[${day(next.recommended[0])}]]${next.activations?.[0] ? `, and its new rules can go live from [[${day(next.activations[0], next.activations[0].slice(0, 4) !== next.recommended[0].slice(0, 4))}]]` : ''}.`);
  return out;
}

/** Not a release but a date all the same: from 1 February 2027 only the registry of Jito knows the nodes of BAM (metrics.bam.registry, null afterwards). */
export function bamDateText(s) {
  const b = s.metrics?.bam?.registry;
  if (!b?.validators || !b.until || Date.parse(s.timestamp) >= Date.parse(b.until)) return [];
  const late = Object.entries(b.not_ready_by_software || {}).filter(([, n]) => n).map(([k, n]) => `${num(n)} with ${k}`);
  return [
    `On [[${day(b.until, true)}]] the old addresses of BAM stop working, on testnet too. From then on only the registry of Jito knows where its nodes are.`,
    `jito-solana ${b.needs['jito-solana']} and newer reads the registry by itself. FireBAM needs ${b.needs.FireBAM} or newer, which on 27 December 2026 was out for testnet only, and the address of the registry in its settings.`,
    `[[${num(b.ready)}]] of ${num(b.validators)} validators on BAM have such software${b.not_ready ? `, [[${num(b.not_ready)}]] do not yet: ${late.join(' and ')}, ${two(b.not_ready_stake_pct)}% of all stake` : ''}.`,
    'The subsidy for BAM and a place in the Jito pool are only for validators that are connected to it.',
  ];
}
function upgradesPage({ summary: s, releases, calendar }) {
  const u = s.metrics.upgrades, rows = queueRows(u), end = epochEnd(s);
  if (!u?.queue) return null;
  const lead = [], waits = rows.filter(r => r.feature.waits), ready = rows.filter(r => r.ready_stake_pct >= USUAL), late = rows.filter(r => r.ready_stake_pct < USUAL).sort((a, b) => a.ready_stake_pct - b.ready_stake_pct);
  if (waits.length) lead.push(`${up(list(waits.map(r => `[[${r.name}]]`)))}: ${waits.length === 1 ? 'this goes' : 'these go'} live on mainnet with the next epoch, ${s.epoch + 1}${end ? `, ${about(end)}` : ''}.`);
  if (!rows.length) lead.push(`On ${day(s.timestamp)} no feature is waiting in line for Solana mainnet.`);
  else {
    lead.push(`${up(word(rows.length))} feature${rows.length === 1 ? ' is' : 's are'} next in line for Solana mainnet.`);
    const low = Math.min(...ready.map(r => r.ready_stake_pct)), cut = late.some(r => r.simd === `SIMD-${INFLATION.simd}`), wants = late.map(r => behind(s.metrics.cluster_health?.stake_by_version, r.feature)[0]).filter(Boolean), needs = wants[0], same = wants.length === late.length && wants.every(x => x.family === needs.family);
    // the features may ask for different patches of one release: then only the release is named
    const from = !needs || !same ? null : wants.every(x => x.needs === needs.needs) ? needs.needs : wants.every(x => x.needs.split('.').slice(0, 2).join() === needs.needs.split('.').slice(0, 2).join()) ? needs.needs.split('.').slice(0, 2).join('.') : null, even = late.every(r => one(r.ready_stake_pct) === one(late[0].ready_stake_pct));
    if (ready.length) lead.push(`Validators with [[${one(low)}]] of the stake are ready for ${late.length ? `[[${word(ready.length)}]] of them` : 'all of them'}.`);
    if (late.length) lead.push(`${ready.length ? `${up(word(late.length))}${cut && late.length > 1 ? `, ${link('the faster inflation cut', '/inflation-cut/')} among them,` : ''}` : 'They'} ${from ? `need${late.length === 1 ? 's' : ''} ${FAMILY[needs.family]} ${from}` : `wait${late.length === 1 ? 's' : ''} for updates`}, and ${even ? '' : 'at least '}[[${one(late[0].ready_stake_pct)}]] is ready.`);
  }
  const next = (u.calendar || []).find(c => c.recommended && !c.recommended[1] && c.recommended[0]);
  if (next) lead.push(`Agave ${next.release} is due from [[${day(next.recommended[0])}]].`);
  const now = storagePrice(u), step = findFeature({ queue: (u.queue || []).filter(f => /lamports per byte/.test(f.title)) }, '0437')?.feature, price = +(step?.title.match(/(\d+)$/)?.[1] || 0), since = releases?.opened?.find(f => f.simds?.[0] === '0437' && f.title.endsWith(` ${now}`));
  const dates = releaseDates(calendar, u, Date.parse(s.timestamp)), soon = comingUp(calendar, Date.parse(s.timestamp)), days = new Map((releases?.opened || []).map(f => [f.id, f.date])), take = linksOf(CALENDARS[0][2]);
  const asks = [...(dates.length ? [['When is the next Solana upgrade?', dates, 'dates']] : []), ['How do new features go live?', ['A feature waits in the software of validators until it is switched on. That happens at the start of an epoch, on testnet first, then on devnet, then on mainnet. A node whose software does not know the feature stops following the network at that moment, so most of the stake has to update before it.', ...usualText(releases)], 'how']];
  if (now < 6960) asks.push(['How much does a token account cost now?', [`Opening a token account used to lock ${tokenAccountText(6960)}.`, `${since ? `Since ${day(since.date)} it takes` : 'Now it takes'} [[${tokenAccountText(now)}]]${price && price < now ? `, and the next step in the queue makes it [[${tokenAccountText(price)}]]` : ''}.`, 'The SOL comes back when the account is closed.'], 'token']);
  const bam = bamDateText(s);
  if (bam.length) asks.push(['What changes for validators on BAM on 1 February 2027?', [...bam, `${link('What to change', s.metrics.bam.registry.url)}, by Jito.`], 'bam']);
  if (soon.length) asks.push(['Can I have these dates in my calendar?', [`Yes: in ${link('Google Calendar', take.google)}, in ${link('Apple Calendar or Outlook', take.apps)}, or by this address in any other program: ${link(take.address, take.address)}.`, 'When Anza moves a date, it moves in your calendar too, within about a day.']]);
  return {
    title: 'What comes next on Solana', lead, asks,
    table: {
      name: 'The queue of features for mainnet', columns: [['change', 'What changes'], ['simd', 'Proposal'], ['ready_stake_pct', 'Stake that is ready', one], ['ready_validators', 'Validators', num], ['agave', 'Agave, from'], ['firedancer', 'Firedancer, from'], ['next', 'Goes live next on']],
      rows: rows.map(r => ({ change: r.name, meaning: r.note, simd: r.simd, title: r.feature.title, id: r.feature.id, ready_stake_pct: two(r.ready_stake_pct), ready_validators: r.ready_validators, agave: r.agave, firedancer: r.firedancer, next: r.next })),
    },
    // what the page draws in its other lists
    more: [
      { key: 'dates', name: 'Every date that is known', columns: [['date', 'Date', day, true], ['utc', 'UTC, about'], ['cluster', 'Cluster'], ['what', 'What happens']], rows: soon.map(e => { const [where, what] = parted(e.title); return { date: e.day, utc: e.hour, cluster: where || (e.cluster === 'mainnet-beta' ? 'mainnet' : e.cluster), what: up(what), source: e.url }; }) },
      { key: 'went_live', name: 'What went live on mainnet lately', columns: [['since', 'Since', (v) => (/-/.test(v) ? day(v) : v), true], ['change', 'What changed'], ['simd', 'Proposal']], rows: (u.opened || []).map(f => ({ since: days.get(f.id) || `epoch ${f.epoch}`, change: plainOf(f, u)[0], simd: simdText(f) || null, title: f.title, id: f.id })) },
      { key: 'further_ahead', name: 'What is further ahead', columns: [['change', 'What changes'], ['simd', 'Proposal'], ['ready_stake_pct', 'Stake that is ready', one]], rows: aheadOf(u).map(f => { const [name, note] = plainOf(f, u); return { change: name, meaning: note || undefined, simd: simdText(f) || null, ready_stake_pct: two(f.ready_stake_pct), title: f.title, id: f.id }; }) },
    ].filter(t => t.rows.length),
  };
}

export const PAGES = {
  '/upgrades/': { file: 'upgrades', read: { summary: `${NOW}network_summary`, releases: `${PAST}releases`, calendar: '?calendar' }, say: upgradesPage },
};
export const wordsOf = speaker(PAGES);
