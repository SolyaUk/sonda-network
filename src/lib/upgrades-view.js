/**
 * The parts that the pages about upgrades are made of (/upgrades, /inflation-cut): a bar of
 * the stake that is ready, the three steps of a feature, the search for one validator, the
 * curves of past releases and a bar for every feature that is on already.
 */
import { fetchValidators, isValidatorRecord } from './data.js';
import { nameOf, plural } from './formatters.js';
import { followedIn } from './follow.js';
import { dateText } from './history.js';
import { lineChart } from './line-chart.js';
import { suggest } from './suggest.js';
import { esc } from './ui.js';
import { behind, FAMILY, plainOf, priceSteps, readinessOf, simdText, stepsOf, USUAL } from './upgrades.js';
import { logoHtml } from './validator-table.js';

export const share = (v) => (v > 0 && v < 0.05 ? '<0.1%' : `${v.toFixed(1)}%`);

/** Stake that is ready, that has to update (by version) and that is not known, with a tick where the network usually is on the day of a change. */
export function readyBar(f, byVersion, { key = false } = {}) {
  const late = behind(byVersion, f).filter(b => b.stake_pct >= 0.05), sum = late.reduce((a, b) => a + b.stake_pct, 0), left = Math.max(0, 100 - f.ready_stake_pct - sum), good = f.ready_stake_pct >= USUAL;
  const parts = [['is-ready', f.ready_stake_pct, 'ready', ''], ...late.slice(0, 3).map((b, i) => [`is-late is-late-${i + 1}`, b.stake_pct, `${FAMILY[b.family]} ${b.line}`, `has to move to ${b.needs}`])];
  const rest = left + late.slice(3).reduce((a, b) => a + b.stake_pct, 0);
  if (rest >= 0.05) parts.push(['is-rest', rest, 'other or not known', '']);
  const words = parts.map(([, v, name, note]) => `${share(v)} ${name}${note ? `, ${note}` : ''}`);
  return `<div class="up-bar${good ? ' is-good' : ''}" role="img" aria-label="${esc(words.join('; '))}">${parts.map(([cls, v], i) => `<i class="${cls}" style="width:${v.toFixed(2)}%" data-tip="${esc(words[i])}"></i>`).join('')}<u style="left:${USUAL}%" data-tip="Nearly every feature went live with more than ${USUAL}% of the stake ready"></u></div>`
    + (key ? `<div class="up-scale" aria-hidden="true"><span style="left:${USUAL}%">${USUAL}%</span></div><ul class="up-key">${parts.map(([cls, v, name, note]) => `<li><i class="${cls}"></i><b>${share(v)}</b> ${esc(name)}${note ? `<small>${esc(note)}</small>` : ''}</li>`).join('')}</ul>` : '');
}

const CHECK = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const STATE = { on: 'on', waits: 'with the next epoch', next: 'next', later: 'not yet' };
/** testnet, devnet, mainnet: where the feature is on and where it goes next. */
export const stepsHtml = (f, { on = false, small = false } = {}) => `<ol class="up-steps${small ? ' is-small' : ''}">${stepsOf(f, on).map(x => `<li class="is-${x.state}"${small ? ` data-tip="${x.name}: ${STATE[x.state]}"` : ''}><span class="up-dot">${x.state === 'on' ? CHECK : ''}</span><b>${x.name}</b>${small ? '' : `<small>${STATE[x.state]}</small>`}</li>`).join('')}</ol>`;

// ---------- one validator ----------
let records = null;
const load = () => (records ??= fetchValidators('mainnet-beta').then(d => (d?.records || []).filter(isValidatorRecord)).catch(() => { records = null; return []; }));

/**
 * The search for a validator: the field, those that the visitor follows and the answer. The
 * records are 2.8 MB, so they are read when the field is touched or an address names somebody.
 * say(record) gives [tone, title, text] of the answer; word(record) a word for the list.
 */
export function validatorFinder({ input, picks, answer, hint, say, word }) {
  let list = null, id = new URLSearchParams(location.search).get('id');
  const find = (q) => {
    const t = q.toLowerCase();
    if (!t || !list) return [];
    const hit = list.map(r => { const n = nameOf(r).toLowerCase(), v = r.vote_account || '', i = r.identity_pubkey || ''; return [n === t ? 0 : n.startsWith(t) ? 1 : n.includes(t) ? 2 : t.length > 2 && (v.toLowerCase().startsWith(t) || i.toLowerCase().startsWith(t)) ? 3 : 9, r]; }).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0] || (b[1].activated_stake_lamports || 0) - (a[1].activated_stake_lamports || 0));
    return hit.slice(0, 7).map(([, r]) => { const [tone, text] = word(r); return { item: r.vote_account, html: `${logoHtml(r, 24)}<span>${esc(nameOf(r))}</span><small class="is-${tone}">${esc(text)}</small>` }; });
  };
  const draw = () => {
    const r = id && list?.find(x => x.vote_account === id || x.identity_pubkey === id);
    if (!r) { answer.innerHTML = `<p class="jp-hint">${id && list ? 'This account is not among the validators of mainnet. ' : ''}${hint}</p>`; return; }
    const [tone, title, text] = say(r);
    answer.innerHTML = `<div class="jp-who">${logoHtml(r, 44)}<div><a href="/validator/?id=${encodeURIComponent(r.vote_account)}&cluster=mainnet-beta">${esc(nameOf(r))}</a><small>${esc([r.client_type, r.version].filter(x => x && x !== 'unknown').join(' ') || 'software not known')}</small></div></div><div class="jp-verdict is-${tone}">${title}</div><p>${text}</p>`;
  };
  const choose = (vote) => {
    id = vote;
    const u = new URL(location.href);
    u.searchParams.set('id', vote); history.replaceState(history.state, '', u);
    draw();
  };
  const ready = async () => { if (!list) { list = await load(); draw(); mine(); if (document.activeElement === input) box.draw(true); } };
  const box = suggest(input, { label: 'Validators', find, take: (vote) => { input.value = ''; choose(vote); } });
  const mine = () => {
    const own = list ? followedIn('mainnet-beta').map(([v]) => list.find(r => r.vote_account === v)).filter(Boolean).slice(0, 8) : [];
    picks.hidden = !own.length;
    picks.innerHTML = own.length ? `<span>You follow</span>${own.map(r => `<button type="button" data-vote="${esc(r.vote_account)}">${logoHtml(r, 18)}${esc(nameOf(r))}</button>`).join('')}` : '';
  };
  input.addEventListener('focus', ready);
  picks.addEventListener('click', (e) => { const b = e.target.closest('[data-vote]'); if (b) choose(b.dataset.vote); });
  document.addEventListener('sonda-follow', mine);
  if (id || followedIn('mainnet-beta').length) ready();
  draw();
  return { draw, forget() { records = null; list = null; if (id) ready(); }, close: box.close };
}
/** What one validator has to do for the queue, as a list of what it misses. */
export function missesHtml(r, u) {
  const x = readinessOf(r, u);
  return x?.misses.length ? `<ul class="up-misses">${x.misses.map(f => `<li>${esc(plainOf(f, u)[0])} <small>${esc(simdText(f))}</small></li>`).join('')}</ul>` : '';
}

// ---------- the past ----------
const DAY = 86400000;
/** How fast mainnet took the releases that were recommended to everybody on a known day; the newest one is the strong line. */
export function releaseCurves(el, releases, { from = -21, to = 14, last = 6 } = {}) {
  const list = (releases?.releases || []).filter(r => r.recommended).slice(-last), days = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (!list.length) return null;
  const at = (r, d) => { const t = Date.parse(r.recommended) + d * DAY, n = r.dates.length; if (t < Date.parse(r.dates[0]) || t > Date.parse(r.dates[n - 1])) return null; let k = 0; while (k + 1 < n && Date.parse(r.dates[k + 1]) <= t) k++; return r.stake_pct[k]; };
  const newest = list[list.length - 1], word = (d) => (d === 0 ? 'the day of the call' : `${plural(Math.abs(d), 'day')} ${d < 0 ? 'before' : 'after'} the call`);
  return lineChart(el, {
    times: days, height: 270, max: 100, title: 'Share of stake on a new release, by days from the call to update', fmt: (v) => `${Math.round(v)}%`,
    xticks: days.filter(d => d % 7 === 0).map(d => [d, d === 0 ? 'call' : `${d > 0 ? '+' : '-'}${Math.abs(d)} d`]), marks: [{ t: 0, text: 'call to update', foot: true }], limit: { v: USUAL, text: `${USUAL}%` },
    series: list.map(r => ({ key: r.release, name: `Agave ${r.release}`, color: 'var(--line-1)', values: days.map(d => at(r, d)), strong: r === newest, muted: r !== newest })),
    when: (i) => word(days[i]),
  });
}
/** "1 to 11 days": how long the releases took from the call to 95% of the stake. */
export function daysText(releases, last = 6) {
  const d = (releases?.releases || []).slice(-last).map(r => r.days_to_95).filter(v => v != null), lo = Math.min(...d), hi = Math.max(...d);
  return d.length ? (lo === hi ? plural(lo, 'day') : `${lo} to ${plural(hi, 'day')}`) : '';
}

/** A bar for every feature that went live since 2024, the oldest first: how much of the stake was ready on the day. now: the feature in question at the end of the row. */
export function usualBars(el, releases, u, now = null) {
  const list = [...(releases?.opened || [])].filter(f => f.ready_pct != null).sort((a, b) => a.epoch - b.epoch);
  if (list.length < 5) { el.innerHTML = ''; return false; }
  const bar = (v, tip, cls = '') => `<i class="${v > USUAL ? '' : 'is-less'}${cls}" style="height:${Math.max(2, v).toFixed(1)}%" data-tip="${esc(tip)}"></i>`;
  el.innerHTML = `<div class="up-usual" role="img" aria-label="${esc(`${list.length} features, ${list.filter(f => f.ready_pct <= USUAL).length} of them with ${USUAL}% of the stake or less on the day`)}"><div class="up-usual-bars">${list.map(f => bar(f.ready_pct, `${plainOf(f, u)[0]}${f.simds?.length ? `, ${simdText(f)}` : ''}\n${dateText(Date.parse(f.date))}, ${share(f.ready_pct)} of the stake was ready`)).join('')}${now ? `<em></em>${bar(now.v, now.tip, ' is-now')}` : ''}<u style="bottom:${USUAL}%"><span>${USUAL}%</span></u></div><div class="up-usual-ends"><span>${dateText(Date.parse(list[0].date)).replace(/^\d+ /, '')}</span><span>${now ? 'now' : dateText(Date.parse(list[list.length - 1].date)).replace(/^\d+ /, '')}</span></div></div>`;
  return true;
}
/** What a token account locks, step by step: before, now and what is in the queue. */
export function priceBars(el, releases, u) {
  const list = priceSteps(u, releases), most = Math.max(...list.map(x => x.sol));
  el.innerHTML = list.length < 2 ? '' : `<ol class="up-price">${list.map((x, i) => `<li class="is-${x.state}"><span>${x.state === 'next' ? 'next in line' : x.state === 'later' ? 'later' : x.date ? `since ${dateText(Date.parse(x.date))}` : `until ${dateText(Date.parse(list[i + 1].date))}`}</span><div><i style="width:calc((100% - 6.2rem) * ${(x.sol / most).toFixed(3)})"></i><b>${x.text}</b></div></li>`).join('')}</ol>`;
  return list.length > 1;
}
