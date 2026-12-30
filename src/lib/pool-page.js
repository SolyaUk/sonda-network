/**
 * The page of one stake pool (components/PoolPage.astro): who has a place, whether yours has one and
 * what would change it, where a place can be had at all, and how spread out the pool is. What differs
 * from pool to pool stands in KIND; the figures come from pool-pages.js, the words from words/pools.js.
 */
import { bootstrapCluster, fetchSummary, fetchValidators } from './data.js';
import { countryName, townName } from './countries.js';
import { fmt, fmtCompact, nameOf, plural } from './formatters.js';
import { esc } from './ui.js';
import { startAutoRefresh } from './refresh.js';
import { loadIfAny } from './load.js';
import { followedIn, initFollow } from './follow.js';
import { circleFlagSvg, logoHtml } from './validator-table.js';
import { setTipCard } from './tooltip.js';
import { openShare, SHARE_ICON } from './share.js';
import { suggest } from './suggest.js';
import { slotsOf } from './words-html.js';
import { PAGES, wordsOf } from './words/pools.js';
import { median, placesOf, POOL_PAGES, poolFromFile, poolFromRecords } from './pool-pages.js';
import { citiesOf, mapPicture, mapPictureNames, worldMap } from './world-map.js';

const $ = (id) => document.getElementById(id);
const s = { key: '', d: null, summary: null, id: new URLSearchParams(location.search).get('id'), tab: 'line', all: false, main: '', mainAll: false, map: null }, STEP = 10, NEXT = 10;
const rec = (x) => ({ vote_account: x.vote, identity_pubkey: x.identity, name: x.name, logo: x.logo_v ? `assets/validators/${x.vote}.png?v=${x.logo_v}` : x.logo || null });
const who = (x) => nameOf(rec(x)), face = (x, size) => logoHtml(rec(x), size), up = (t) => t.replace(/^./, c => c.toUpperCase());
const score = (v) => (v == null ? '\u2013' : v.toFixed(1)), sol = (v) => `${fmt(Math.round(v / 50) * 50)} SOL`, pct = (v) => (v == null ? '\u2013' : `${+v.toFixed(2)}%`);
const flag = (cc) => (cc ? circleFlagSvg(cc.toLowerCase(), { tip: '' }) : ''), inCity = (x) => s.d.rows.filter(r => r.city === x.city && r.country_code === x.country_code && r.score > 0);
/** "Oslo, Norway"; a city that is a country has one name. */
const where = (x) => (townName(x.city) === countryName(x.country_code) ? townName(x.city) : `${townName(x.city)}, ${countryName(x.country_code)}`);
const PARTS = [['network', 'network'], ['city', 'city'], ['both', 'network and city together']];
/** Why a score that is high enough brings no place: the pool takes nobody at TeraSwitch and no more than six of one provider. */
const fullOf = (x) => (/^teraswitch$/i.test(x.provider || '') ? 'none' : s.d.rows.filter(r => r.place && r.provider === x.provider).length >= 6 ? 'provider' : '');
const costText = (c) => PARTS.filter(([k]) => c[k] >= 0.05).map(([k, t]) => `${score(c[k])} for the ${t}`).join(', ');

const KIND = {
  xshin: {
    rules: (p) => [[fmt(p.places), 'places'], ['7%', 'commission at most'], ['6', 'at one provider at most']],
    has: 'Has a place', none: (x) => (x.status === 'not_eligible' ? 'The pool does not take it' : 'Has no place'), how: 'From the highest score to the last one with a place, then the next in line. Choose a validator to see what its place is worth.',
    line: (d) => d.rows.filter(r => r.status !== 'not_eligible'),
    facts: (p) => [['The last place has', `${score(p.cut)} of 100`, `the lowest Frontier Score among the ${fmt(p.places)}`], p.share_sol && ['A place brings', sol(p.share_sol), 'of stake'], p.eligible && ['Meet the conditions', plural(p.eligible, 'validator'), `for ${fmt(p.places)} places`]],
    say(x, p) {
      const own = `Its Frontier Score is <b>${score(x.score)}</b>, the last place has <b>${score(p.cut)}</b>.`, n = inCity(x).length;
      if (x.status === 'joining') return `${own} The pool has chosen it, and its stake is on the way.`;
      if (x.place) return `${own}${x.score - p.cut < 3 ? ' That is close: a neighbour who comes can be enough to lose it.' : ''}`;
      if (x.status === 'not_eligible') return `The reason that the pool gives: ${esc(x.why.join(', ') || 'none')}.${x.score > 0 ? ` ${own}` : ''}`;
      if (x.score >= p.cut) { const f = fullOf(x); return `${own} The score would be enough, but ${f === 'none' ? 'the pool takes nobody at TeraSwitch' : f === 'provider' ? `six validators at ${esc(x.provider)} have a place already, and the pool takes no more of one provider` : 'the pool has conditions besides the score, and takes no more than six of one provider and six of one place'}.`; }
      const same = inCity(x).filter(r => Math.abs(r.score - x.score) < 3).length;
      return `${own} The score belongs to the place${n > 1 && same > 0.8 * n ? `: ${same === n ? 'the' : `${fmt(same)} of the`} ${fmt(n)} validators in ${esc(townName(x.city))} have about the same` : ''}, so only another place changes it, or neighbours who leave.`;
    },
    head: ['Frontier Score'], cells: (x) => [['Frontier Score', score(x.score)]], note: (x) => (x.status === 'joining' ? 'stake on the way' : x.place ? 'has a place' : x.status === 'not_eligible' ? x.why.join(', ') || 'not taken' : x.score >= s.d.pool.cut ? { none: 'not at TeraSwitch', provider: 'its provider has six already', '': 'enough, but no place' }[fullOf(x)] : 'too close to others'),
  },
  'sol-strategies': {
    rules: () => [['30 days', 'of the Wiz Score'], ['40 to 80', 'validators'], ['equal', 'shares']],
    has: 'Has a share', none: () => 'Has no share', how: 'From the best rank to the last one with a share, then the next in line. Choose a validator to see what its place costs.',
    line: (d) => d.rows.filter(r => r.rank != null),
    facts: (p) => [p.month && p.cut != null ? ['The last share goes at', `${score(p.cut)} of 100`, `the average Wiz Score of ${p.month} days`] : ['The lowest score with a share', `${score(p.lowest)} of 100`, 'the Wiz Score of stakewiz.com'], p.share_sol && ['A share is', sol(p.share_sol), 'of stake, the same for everybody'], ['The place costs', `${score(median(s.d.rows.map(r => r.cost?.all)))} points`, 'the validator in the middle']],
    say(x, p) {
      const cost = x.cost && x.cost.all >= 0.05 ? ` Its place costs it <b>${score(x.cost.all)}</b> ${x.cost.all.toFixed(1) === '1.0' ? 'point' : 'points'}: ${costText(x.cost)}.` : x.cost ? ' Its place costs it nothing.' : '';
      if (p.month) {
        if (x.rank == null) return `Its average of ${p.month} days is not known yet; its Wiz Score now is <b>${score(x.score_now)}</b>.${cost}`;
        const now = x.score_now == null || Math.abs(x.score_now - x.score) < 0.05 ? '' : `, today it has <b>${score(x.score_now)}</b>`, short = !x.place && p.cut != null && x.score < p.cut;
        return `Rank <b>${fmt(x.rank)}</b> by the average of ${p.month} days, a Wiz Score of <b>${score(x.score)}</b>${now}.${x.place || p.cut == null ? '' : short ? ` The last share goes at <b>${score(p.cut)}</b>.` : ' That is high enough, and the pool has not given it a share so far.'}${short && x.score_now >= p.cut ? ' With the score of today it would have one: the average gets there if the score stays.' : ''}${cost}${short && x.cost && !(x.score_now >= p.cut) && x.score + x.cost.all >= p.cut ? ` In a quiet place it would have about <b>${score(x.score + x.cost.all)}</b>, and that would be enough.` : ''}`;
      }
      return `Rank <b>${fmt(x.rank)}</b> with a Wiz Score of <b>${score(x.score)}</b>${x.place ? '.' : x.score >= p.lowest ? ', high enough for a share. The pool takes the average of 30 days, so a score has to stay there for a while.' : `; the lowest with a share is <b>${score(p.lowest)}</b>.`}${cost}${!x.place && x.score > 0 && x.score < p.lowest && x.cost && x.score + x.cost.all >= p.lowest ? ` In a quiet place it would have <b>${score(x.score + x.cost.all)}</b>, and that would be enough.` : ''}`;
    },
    head: (p) => [...(p.month ? [`${p.month}-day average`, 'Now'] : ['Wiz Score']), 'Lost for the place'], cells: (x) => [...(s.d.pool.month ? [[`${s.d.pool.month}-day average`, score(x.score)], ['Now', score(x.score_now)]] : [['Wiz Score', score(x.score)]]), ['Lost for the place', x.cost ? score(x.cost.all) : '\u2013']], note: (x) => (x.place ? 'has a share' : 'no share'),
  },
  jpool: {
    rules: () => [['40%', 'for those who build'], ['40%', 'for those with stakers'], ['20%', 'or more for the yield']],
    has: 'Has a place for performance', none: () => 'Has no place for performance', how: 'From the best rank to the last, then the next in line. Choose a validator to see how far it is.',
    line: (d) => d.rows.filter(r => r.rank != null),
    facts: (p) => { const first = s.d.rows.filter(r => r.rank && r.rank <= p.last); return [['Places for performance', fmt(p.places), `the last one at rank ${fmt(p.last)} of ${fmt(p.ranked)}`], p.share_sol && ['A place brings', sol(p.share_sol), 'of stake, in the middle'], ['Reached the stakers of the first ranks', `${median(first.map(r => r.kept_pct))?.toFixed(1) ?? '\u2013'} of 100 SOL`, 'that their stake could earn in 30 epochs']]; },
    say(x, p) {
      const kept = x.kept_pct == null ? '' : ` Of every 100 SOL that its stake could earn in 30 epochs, <b>${x.kept_pct.toFixed(2)}</b> reached the stakers.`, first = median(s.d.rows.filter(r => r.rank && r.rank <= p.last).map(r => r.kept_pct)), fee = (x.commission_pct || 0) > 0 || (x.mev_commission_pct || 0) > 0;
      if (x.rank == null) return `The pool does not rank it for performance now.${kept}`;
      if (x.place) return `Rank <b>${fmt(x.rank)}</b> of <b>${fmt(p.ranked)}</b>.${x.waits ? ' Only 1 SOL of stake has come for it so far.' : ''}${kept}`;
      return `Rank <b>${fmt(x.rank)}</b> of <b>${fmt(p.ranked)}</b>${x.rank > p.last ? `, and the last place is at rank <b>${fmt(p.last)}</b>` : `, high enough. ${x.member ? 'The pool stakes with it already, but not for performance' : 'But the pool has other conditions too, a bond for example'}`}.${kept}${x.rank > p.last && first != null && x.kept_pct != null ? ` For the first ${fmt(p.last)} it was <b>${first.toFixed(2)}</b> in the middle${first - x.kept_pct < 0.05 ? ': here hundredths decide.' : fee ? '. What keeps it back is the commission.' : '. The difference is votes that were lost.'}` : ''}`;
    },
    head: ['Commission', 'Reached the stakers'], cells: (x) => [['Commission', `${pct(x.commission_pct)}${x.mev_commission_pct ? `, MEV ${pct(x.mev_commission_pct)}` : ''}`], ['Reached the stakers', x.kept_pct == null ? '\u2013' : `${x.kept_pct.toFixed(2)} of 100`]], note: (x) => (x.place ? 'has a place' : 'no place'),
  },
};
const kind = () => KIND[s.key];

function words() {
  const slots = slotsOf(wordsOf(POOL_PAGES[s.key].path, { pool: s.d, summary: s.summary }));
  document.querySelectorAll('[data-words]').forEach(e => { const html = slots[e.dataset.words]; if (html && !e.contains(document.activeElement) && !e.querySelector('details[open]')) { e.innerHTML = html; e.hidden = false; } });
}

// ---------- your validator ----------
function answer() {
  const x = s.id && s.d.rows.find(r => r.vote === s.id), el = $('sp-answer');
  document.querySelectorAll('.jp-seat.is-found').forEach(e => e.classList.remove('is-found'));
  if (!x) {
    el.innerHTML = `<p class="jp-hint">${s.id ? 'The pool has no figures about this vote account. ' : ''}Type a name or paste a vote account: the answer says whether it has a place, and why.</p><dl class="jp-facts">${kind().facts(s.d.pool).filter(Boolean).map(([name, main, note]) => `<div><dt>${name}</dt><dd><b>${main}</b><small>${note}</small></dd></div>`).join('')}</dl>`;
    return;
  }
  document.querySelector(`.jp-seat[data-vote="${CSS.escape(x.vote)}"]`)?.classList.add('is-found');
  el.innerHTML = `<div class="jp-who">${face(x, 44)}<div><a href="/validator/?id=${encodeURIComponent(x.vote)}&cluster=mainnet-beta#v-pools">${esc(who(x))}</a><small>${[x.city && esc(where(x)), esc(x.provider || '')].filter(Boolean).join(', ')}</small></div></div>
    <div class="jp-verdict is-${x.place ? 'keeps' : 'none'}">${x.place ? kind().has : kind().none(x)}</div><p>${kind().say(x, s.d.pool)}</p>`;
}
function choose(vote, { quiet = false } = {}) {
  s.id = vote;
  const u = new URL(location.href);
  u.searchParams.set('id', vote);
  history.replaceState(history.state, '', u);
  answer();
  if (!quiet) $('sp-answer').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function find(q) {
  const t = q.toLowerCase();
  if (!t) return [];
  const hit = s.d.rows.map(x => { const n = who(x).toLowerCase(); return [n === t ? 0 : n.startsWith(t) ? 1 : n.includes(t) ? 2 : x.vote.toLowerCase().startsWith(t) && t.length > 2 ? 3 : 9, x]; }).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0] || b[1].stake_sol - a[1].stake_sol);
  return hit.slice(0, 7).map(([, x]) => ({ item: x.vote, html: `${face(x, 24)}<span>${esc(who(x))}</span><small class="is-${x.place ? 'keeps' : 'out'}">${esc(kind().note(x))}</small>` }));
}
function picks() {
  const mine = followedIn('mainnet-beta').map(([vote]) => s.d.rows.find(x => x.vote === vote)).filter(Boolean).slice(0, 8), el = $('sp-picks');
  el.hidden = !mine.length;
  el.innerHTML = mine.length ? `<span>You follow</span>${mine.map(x => `<button type="button" data-vote="${esc(x.vote)}">${face(x, 18)}${esc(who(x))}</button>`).join('')}` : '';
}

// ---------- those with a place, and the next in line ----------
function seats() {
  const line = kind().line(s.d), own = s.d.rows.filter(r => r.place), next = line.filter(r => !r.place).slice(0, NEXT);
  const seat = (x) => `<i class="jp-seat is-${x.place ? 'keeps' : 'out'}" data-vote="${esc(x.vote)}" data-tip="${esc(who(x))}">${face(x, 26)}</i>`;
  $('sp-seats-title').textContent = s.key === 'sol-strategies' ? `${fmt(own.length)} validators with a share` : `${fmt(own.length)} places${s.key === 'jpool' ? ' for performance' : ''}`;
  $('sp-how').textContent = kind().how;
  $('sp-seats').style.setProperty('--in-a-row', own.length <= 45 ? 10 : own.length <= 100 ? 15 : 25);
  $('sp-seats').innerHTML = `<div class="jp-rows" role="img" aria-label="${own.length} validators with a place">${own.map(seat).join('')}</div>${next.length ? `<div class="jp-end"><span>the next in line</span></div><div class="jp-rows is-next" role="img" aria-label="${next.length} validators that are next in line">${next.map(seat).join('')}</div>` : ''}`;
  $('sp-key').innerHTML = [['keeps', kind().has.toLowerCase(), own.length], ['out', 'next in line', next.length]].map(([k, t, n]) => `<span><i class="jp-seat is-${k}"></i>${t} <b>${fmt(n)}</b></span>`).join('');
  const by = new Map(s.d.rows.map(x => [x.vote, x]));
  $('sp-seats').querySelectorAll('.jp-seat').forEach(e => { const x = by.get(e.dataset.vote); setTipCard(e, () => `<span class="tc"><span class="tc-line">${face(x, 22)}<span>${esc(who(x))}</span></span><span class="tc-foot">${x.rank != null ? `rank ${fmt(x.rank)}, ` : ''}${x.score != null ? `score ${score(x.score)}, ` : ''}<b>${esc(kind().note(x))}</b></span></span>`); });
}

// ---------- the places: a score or a cost for each, or the race by ranks ----------
const names = (p) => p.rows.slice(0, 6).map(who).join(', ') + (p.n > 6 ? ` and ${fmt(p.n - 6)} more` : '');
const rowHtml = (p, bar, value, tip) => `<div class="sp-row" data-tip="${esc(tip)}"><span class="gp-name">${flag(p.country_code)}<span class="sp-two"><b>${esc(townName(p.city))}</b>${p.provider ? `<small>${esc(p.provider)}</small>` : ''}</span></span>${bar}<b class="sp-val">${value}</b><span class="sp-n"><b>${fmt(p.places)}</b> of ${fmt(p.n)} ${s.key === 'sol-strategies' ? 'have a share' : 'have a place'}</span></div>`;
const MAIN = {
  xshin() {
    const cut = s.d.pool.cut, all = placesOf(s.d.rows).filter(p => p.score != null).sort((a, b) => b.score - a.score || b.n - a.n), high = all.filter(p => p.score >= cut && p.n > 1).slice(0, 6), under = all.filter(p => p.score < cut), low = [under[0], ...under.slice(1).sort((a, b) => b.n - a.n).slice(0, 3)], few = all.filter(p => high.includes(p) || low.includes(p)), list = s.mainAll ? all : few;
    more(all.length > few.length, `Show all ${fmt(all.length)} cities`);
    $('sp-main').innerHTML = list.map(p => rowHtml(p, `<span class="sp-bar"><i class="${p.score >= cut ? 'is-good' : ''}" style="width:${Math.max(1, p.score).toFixed(1)}%"></i><u style="left:${cut}%"></u></span>`, score(p.score), `${where(p)}: a Frontier Score of ${score(p.score)}\n${names(p)}`)).join('');
    map(all, (p) => (p.score >= cut ? 'is-good' : 'is-low'), (p) => score(p.score));
  },
  'sol-strategies'() {
    const all = placesOf(s.d.rows, { provider: true, least: 3 }).filter(p => p.cost).sort((a, b) => b.cost.all - a.cost.all), top = Math.max(...all.map(p => p.cost.all), 1), on = s.main || 'dear', list = on === 'dear' ? all : [...all].reverse(), FEW = 7;
    tabs([['dear', 'The dearest'], ['cheap', 'The cheapest']], on);
    more(all.length > FEW, `Show all ${fmt(all.length)} places`);
    $('sp-main').innerHTML = `<div class="sp-legend">${PARTS.map(([k, t], i) => `<span><i class="sp-c${i}"></i>${t}</span>`).join('')}</div>${(s.mainAll ? list : list.slice(0, FEW)).map(p => rowHtml(p, `<span class="sp-bar is-cost">${PARTS.map(([k], i) => `<i class="sp-c${i}" style="width:${((100 * p.cost[k]) / top).toFixed(2)}%"></i>`).join('')}</span>`, p.cost.all < 0.05 ? '0' : `-${score(p.cost.all)}`, `${p.provider} in ${p.city}: ${score(p.cost.all)} points off${costText(p.cost) ? `\n${up(costText(p.cost))}` : ''}`)).join('')}`;
    map(placesOf(s.d.rows).filter(p => p.cost), (p) => (p.cost.all < 1 ? 'is-good' : p.cost.all >= 10 ? 'is-bad' : 'is-low'), (p) => (p.cost.all < 0.05 ? '0' : `-${score(p.cost.all)}`));
  },
  jpool() {
    const rows = s.d.rows.filter(r => r.rank != null && r.kept_pct != null), el = $('sp-main'), w = Math.max(280, el.clientWidth || 560), h = 250, low = Math.floor(Math.min(...rows.map(r => r.kept_pct), 95)), last = Math.max(...rows.map(r => r.rank)), L = 34, B = 24;
    const X = (k) => L + ((k - 0.5) * (w - L - 6)) / last, Y = (v) => 8 + ((100 - v) * (h - B - 8)) / (100 - low), cut = s.d.pool.last, step = 100 - low > 8 ? 5 : 2, ticks = []; for (let v = 100; v >= low; v -= step) ticks.push(v);
    el.innerHTML = `<p class="jp-cap">SOL that reached the stakers, of every 100 that their stake could earn</p><svg class="sp-race" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${rows.length} validators by rank and by what reached their stakers">${ticks.map(v => `<line x1="${L}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<line class="sp-cut" x1="${X(cut + 0.5)}" x2="${X(cut + 0.5)}" y1="4" y2="${h - B}"/><text class="sp-cut-t" x="${X(cut + 0.5) + 6}" y="${h - B - 8}">the last place</text>${rows.map(r => `<circle cx="${X(r.rank).toFixed(1)}" cy="${Y(r.kept_pct).toFixed(1)}" r="${r.place ? 4.5 : 3.5}" class="${r.place ? 'is-good' : ''}" data-vote="${esc(r.vote)}"/>`).join('')}<text x="${L}" y="${h - 6}">rank 1</text><text x="${w - 4}" y="${h - 6}" text-anchor="end">rank ${fmt(last)}</text></svg>`;
    const by = new Map(rows.map(x => [x.vote, x]));
    el.querySelectorAll('circle').forEach(e => { const x = by.get(e.dataset.vote); setTipCard(e, () => `<span class="tc"><span class="tc-line">${face(x, 22)}<span>${esc(who(x))}</span></span><span class="tc-foot">rank ${fmt(x.rank)}, <b>${x.kept_pct.toFixed(2)}</b> of 100, ${esc(kind().note(x))}</span></span>`); });
    more(false);
    map(placesOf(s.d.rows.filter(r => r.place)), () => 'is-good', (p) => fmt(p.n));
  },
};
function more(on, text) { const b = $('sp-main-more'); b.hidden = !on; b.textContent = s.mainAll ? 'Show fewer' : text; }
function tabs(list, on) { const el = $('sp-main-tabs'); el.hidden = false; el.innerHTML = list.map(([k, t]) => `<button type="button" data-main="${k}" aria-pressed="${k === on}">${t}</button>`).join(''); }
const onMap = (places) => places.filter(p => p.lat != null).flatMap(p => p.rows.map(() => ({ activated_stake_lamports: 1, geolocation: { city: p.city, country_code: p.country_code, provider: p.provider, latitude: p.lat, longitude: p.lon } })));
function map(places, tone, say) {
  const el = $('sp-map'), by = new Map(places.map(p => [`${p.city}|${p.country_code}`, p])), of = (c) => by.get(`${c.city}|${c.cc ?? c.country_code}`), cities = citiesOf(onMap(places));
  el.hidden = !cities.length;
  if (!cities.length) return;
  const o = { cities, view: 'fit', names: 12, attrs: (c) => `class="${of(c) ? tone(of(c)) : ''}"`, say: (c) => (of(c) ? say(of(c)) : ''), tip: (c) => { const p = of(c); return p ? `${where(p)}: ${say(p)}\n${p.places} of ${plural(p.n, 'validator')} ${s.key === 'sol-strategies' ? 'with a share' : 'with a place'}` : c.city; } };
  if (s.map) s.map.update(o); else s.map = worldMap(el, o);
}

// ---------- how spread out ----------
const SPREAD = [['country_code', 'country', 'countries'], ['city', 'city', 'cities'], ['provider', 'provider', 'providers']], spread = (key) => new Set(s.d.rows.filter(r => r.place).map(x => x[key]).filter(Boolean)).size;
function risk() {
  $('sp-rules').innerHTML = kind().rules(s.d.pool).map(([figure, text]) => `<div><b>${figure}</b><span>${text}</span></div>`).join('');
  const p = s.d.pool, own = p.own_risk_pct, net = p.network_risk_pct, top = Math.max(own || 0, net || 0) * 1.1;
  $('risk').hidden = own == null || net == null;
  if (own == null || net == null) return;
  $('sp-risk').innerHTML = `<ul class="jg-two">${[[POOL_PAGES[s.key].short, own, 'is-own'], ['All of Solana', net, '']].map(([t, v, c]) => `<li class="${c}"><span>${t}</span><div><i style="width:${((100 * v) / top).toFixed(1)}%"></i></div><b>${v.toFixed(1)}%</b></li>`).join('')}</ul><div class="jg-counts">${SPREAD.map(([k, one, many]) => { const n = spread(k); return `<div><b>${fmt(n)}</b><span>${n === 1 ? one : many}</span></div>`; }).join('')}</div>`;
}

// ---------- the list ----------
function listOf(tab) {
  const line = kind().line(s.d), places = s.d.rows.filter(r => r.place);
  if (tab === 'place') return places;
  if (tab === 'all') return s.d.rows.filter(r => r.rank != null);
  const last = s.key === 'sol-strategies' ? s.d.pool.places : line.reduce((a, r, i) => (r.place ? i : a), 0) + 1;
  const near = s.all ? 12 : STEP / 2;   // five above the line and five below it, twelve of each when the list is opened
  return line.slice(Math.max(0, last - near), last + near);
}
function table() {
  const list = listOf(s.tab), shown = s.all ? list : list.slice(0, STEP), share = s.key === 'sol-strategies' ? 'share' : 'place';
  $('sp-tabs').innerHTML = [['line', 'Near the line'], ['place', `With a ${share}`], ['all', 'All']].map(([k, t]) => `<button type="button" data-tab="${k}" aria-pressed="${s.tab === k}">${t}${k === 'line' ? '' : ` ${fmt(listOf(k).length)}`}</button>`).join('');
  $('sp-list-title').textContent = { line: `Around the last ${share}`, place: `Validators with a ${share}`, all: 'All validators that the pool ranks' }[s.tab];
  $('sp-head').innerHTML = `<tr><th>#</th><th>Validator</th><th>Where</th>${(typeof kind().head === 'function' ? kind().head(s.d.pool) : kind().head).map(t => `<th>${t}</th>`).join('')}<th>${up(share)}</th></tr>`;
  $('sp-rows').innerHTML = shown.map(x => `<tr data-vote="${esc(x.vote)}"><td>${x.rank == null ? '\u2013' : fmt(x.rank)}</td><td><a class="jp-name" href="/validator/?id=${encodeURIComponent(x.vote)}&cluster=mainnet-beta#v-pools">${face(x, 26)}<span>${esc(who(x))}</span></a></td>
    <td class="sp-where" data-label="Where"><span class="jg-city">${flag(x.country_code)}<b>${esc(x.city || 'Not known')}</b> <span>${esc(x.provider || '')}</span></span></td>${kind().cells(x).map(([label, v]) => `<td data-label="${label}">${v}</td>`).join('')}<td class="jp-way"><b class="is-${x.place ? 'keeps' : 'out'}">${esc(up(kind().note(x)))}</b></td></tr>`).join('');
  const b = $('sp-more');
  b.hidden = s.tab !== 'line' && list.length <= STEP;
  b.textContent = s.all ? 'Show fewer' : s.tab === 'line' ? 'Show more' : `Show all ${fmt(list.length)}`;
}

// ---------- the picture for a post ----------
function picture() {
  const p = s.d.pool, own = s.d.rows.filter(r => r.place), P = POOL_PAGES[s.key], cities = citiesOf(own.filter(x => x.lat != null).map(x => ({ activated_stake_lamports: 1, geolocation: { city: x.city, country_code: x.country_code, provider: x.provider, latitude: x.lat, longitude: x.lon } })));
  const sub = { xshin: `${plural(own.length, 'validator')}, the last place has a Frontier Score of ${score(p.cut)}`, 'sol-strategies': `${plural(own.length, 'validator')}, ${p.month && p.cut != null ? `the last share goes at an average Wiz Score of ${score(p.cut)}` : `the lowest Wiz Score is ${score(p.lowest)}`}`, jpool: `${plural(own.length, 'place')} for performance, the last at rank ${fmt(p.last)} of ${fmt(p.ranked)}` }[s.key];
  return {
    title: { xshin: 'Who gets a place in the Shinobi pool', 'sol-strategies': 'Who gets stake from SOL Strategies', jpool: 'Who gets a place in JPool' }[s.key], face: P.logo, subtitle: sub, file: `sonda-${s.key}`, footer: 'The larger the circle, the more validators with a place',
    text: { xshin: 'Who holds a place in the Shinobi stake pool, and where one can still be had:', 'sol-strategies': 'Who gets stake from SOL Strategies, and what a crowded place costs:', jpool: 'Who holds a place for performance in JPool, and how close the race is:' }[s.key], url: `https://sonda.network${P.path}`,
    async draw(q, pic) {
      const { w, pad } = pic, side = 214, m = await mapPicture(q, { cities, view: 'fit' }, { x: pad - 6, y: 164, w: w - 2 * pad - side, h: 400 }, pic);
      mapPictureNames(q, { ...m, names: m.names.map(n => ({ ...n, share: fmt(n.c.count) })) });
      SPREAD.forEach(([key, one, many], i) => { const n = spread(key), x = w - pad - side + 58, y = 262 + i * 106; q.text(fmt(n), x, y, { size: 46, weight: 700, face: 'display' }); q.text(n === 1 ? one : many, x, y + 30, { size: 20, fill: 'text-secondary' }); });
    },
  };
}

async function load() {
  window.sondaSetClusterBanner?.('mainnet-beta');
  // all the records (3 MB) are read only while the small file of the pool is not there
  const [sum, file] = await Promise.all([fetchSummary('mainnet-beta').catch(() => null), loadIfAny(`/current/mainnet-beta/pools/${s.key}.json`).catch(() => null)]);
  if (sum) { window.sondaUpdateStrip?.(sum); s.summary = sum; }
  const d = poolFromFile(file, s.key) || poolFromRecords((await fetchValidators('mainnet-beta').catch(() => null))?.records, sum, s.key);
  if (!d) { if (!s.d) { $('sp-lead').textContent = 'The figures of the pool are not available at the moment. Please come later.'; delete $('sp-lead').dataset.words; } return; }
  s.d = d;
  $('sp-body').hidden = false;
  words(); seats(); picks(); answer(); MAIN[s.key](); risk(); table();
}

export function startPoolPage(key) {
  s.key = key;
  if (!PAGES[POOL_PAGES[key].path]) return;
  $('sp-share').innerHTML = `${SHARE_ICON}<span>Share</span>`;
  $('sp-share').addEventListener('click', () => { if (s.d) openShare(picture()); });
  for (const id of ['sp-seats', 'sp-picks', 'sp-main']) $(id).addEventListener('click', (e) => { const x = e.target.closest('[data-vote]'); if (x) choose(x.dataset.vote); });
  $('sp-main-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-main]'); if (!b) return; s.main = b.dataset.main; s.mainAll = false; MAIN[key](); $('sp-main-tabs').querySelector('[aria-pressed="true"]')?.focus(); });
  $('sp-main-more').addEventListener('click', () => { s.mainAll = !s.mainAll; MAIN[key](); });
  $('sp-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; s.tab = b.dataset.tab; s.all = false; table(); $('sp-tabs').querySelector('[aria-pressed="true"]')?.focus(); });
  $('sp-more').addEventListener('click', () => { s.all = !s.all; table(); });
  $('sp-rows').addEventListener('click', (e) => { if (e.target.closest('a')) return; const tr = e.target.closest('tr[data-vote]'); if (tr) choose(tr.dataset.vote); });
  suggest($('sp-q'), { label: 'Validators', find: (q) => (s.d ? find(q) : []), take: (vote) => { $('sp-q').value = ''; choose(vote, { quiet: true }); } });
  document.addEventListener('sonda-follow', () => { if (s.d) picks(); });
  if (key === 'jpool') { let w = 0; new ResizeObserver(() => { const now = $('sp-main').clientWidth; if (s.d && now && Math.abs(now - w) > 4) { w = now; MAIN.jpool(); } }).observe($('sp-main')); }
  bootstrapCluster();
  initFollow(() => null);
  load();
  startAutoRefresh(load, { intervalMs: 300000 });
}
