/**
 * Validator page, card "Blocks and votes": how the validator makes its blocks (IBRL of Jito where
 * it is counted, skipped slots elsewhere), how many votes it has missed and when it was silent,
 * and how often its vote is in the certificates that make blocks final.
 *
 * The votes come from record.votes and summary.metrics.votes (src/lib/votes.js), the blocks from
 * record.ibrl (src/lib/ibrl.js) and record.skip_rate.
 */
import { continentMark } from './continent-mark.js';
import { esc } from './ui.js';
import { fmt, plural } from './formatters.js';
import { CLUSTER_SHORT } from './clusters.js';
import { computePerfBands, perfBandClass } from './validator-table.js';
import { breakSeconds, clock, fmtMissed, lasted, missedPct, NOT_ADMITTED_TIP, notMeasured } from './votes.js';
import { fmtIbrl, IBRL_POOR, ibrlAbout, LINE_MS, measuredBy, SCHEDULE_MS } from './ibrl.js';
import { checkLimits } from './network-value.js';
import { countryName, flagMark } from './places.js';
import { saidName } from './share.js';
import { ticketOf, ticketPrice, ticketSquares } from './ticket.js';
import { earningsOf, solText } from './earnings.js';
import { aboutSol, heardLine } from './unheard.js';

const isObj = (v) => !!v && typeof v === 'object';
const median = (values) => { const v = values.filter(x => x != null && !Number.isNaN(x)).sort((a, b) => a - b), m = v.length >> 1; return !v.length ? null : v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const CONTINENT = { EU: 'Europe', NA: 'North America', AS: 'Asia', SA: 'South America', OC: 'Oceania', AF: 'Africa' };
const SPAN_MS = 12;    // the scale of slot time: from the schedule to this much above it
const CELLS = 60;

/** What there is to say about the blocks; null without anything. */
function blocksOf(r, records, epoch) {
  const i = r.ibrl, bands = computePerfBands(records), pick = (get) => median(records.map(get));
  if (i) {
    const score = i.ibrl_score;
    return {
      label: `Blocks, epoch ${i.epoch}`, big: score == null ? '\u2014' : fmtIbrl(score), unit: score == null ? '' : 'IBRL score', tone: score == null ? '' : score >= checkLimits().ibrl_score ? 'is-good' : score < IBRL_POOR ? 'is-poor' : '', tip: ibrlAbout(i), by: measuredBy(i),
      say: `${plural(i.blocks, 'block')} made, ${i.skipped_slots ? `${plural(i.skipped_slots, 'slot')} skipped` : 'no slot skipped'}${score == null ? '. Too few leader windows for a score' : i.low_sample ? '. Few leader windows, so the score is rough' : ''}`,
      slot: i.avg_slot_time_ms ?? null, middle: pick(x => x.ibrl?.avg_slot_time_ms),
      rows: i.windows ? [['Slow leader windows', `${fmt(i.slow_windows)} of ${fmt(i.windows)}`, 'Leader windows of four slots that took more than 790 ms, 10 ms per slot above the schedule']] : [],
    };
  }
  const own = r.skip_rate, all = records.filter(x => x.skip_rate != null);
  if (!all.length) return null;
  return {
    label: `Blocks${epoch != null ? `, epoch ${epoch}` : ''}`, big: own == null ? '\u2014' : `${+own.toFixed(2)}%`, unit: own == null ? '' : 'skipped', tone: own === 0 ? 'is-good' : perfBandClass(bands, 'skip', own).trim(), tip: 'Leader slots in which the validator made no block',
    say: own == null ? 'It has had no leader slots in this epoch yet' : own === 0 ? 'It has made a block in every one of its leader slots' : 'of its leader slots have no block',
    slot: null, middle: null,
    rows: [['None skipped by', `${fmt(all.filter(x => x.skip_rate === 0).length)} of ${fmt(all.length)}`, 'Of all that have had leader slots in this epoch']],
  };
}

const countText = (e) => (e.admitted === false ? 'not admitted' : !e.possible ? 'not measured' : `${fmt(e.missed_own ?? 0)} of ${fmt(e.possible)}`);
/** What there is to say about the votes; null when the record carries none. */
function votesFacts(r, records, summary, cluster) {
  const v = r.votes;
  if (!isObj(v)) return null;
  const last = isObj(v.previous) ? v.previous : null, now = v.epoch != null ? v : null;   // absent for a validator known from the last epoch only
  const e = now || last;
  if (!e) return null;
  const out = { label: `Votes, epoch ${e.epoch}`, rows: [], breaks: null };
  if (e.admitted === false) Object.assign(out, { big: 'Not admitted', words: true, say: 'When the voting set of this epoch was formed, the vote account had no 0.8 SOL for the epoch ticket or no BLS key. Such a validator cannot vote, whatever its server does', tip: NOT_ADMITTED_TIP });
  else if (!e.possible) Object.assign(out, { big: 'Not measured', words: true, say: notMeasured(r), tip: '' });
  else {
    const n = e.missed_own ?? 0, pct = e.missed_own_pct;
    Object.assign(out, {
      big: pct != null ? fmtMissed(pct) : fmt(n), unit: 'missed', tone: pct == null ? '' : n === 0 ? 'is-good' : pct >= 1 ? 'is-poor' : '',
      say: n === 0 ? `Not one of ${fmt(e.possible)} votes was missed` : `${fmt(n)} of ${fmt(e.possible)} possible votes`,
      tip: 'Votes that earned no reward, exact, from the chain\nVotes that many validators lost together are left out: the cause of those is the leader',
    });
  }
  if (e.missed_sol >= 0.001 && cluster === 'mainnet-beta') out.rows.push(['Not paid for them', aboutSol(e.missed_sol), 'What the votes that it has missed in this epoch would have brought']);
  if (now && last) out.rows.push([`Epoch ${last.epoch}`, countText(last), 'Missed votes of the last full epoch']);
  const mid = median(records.map(missedPct));
  if (mid != null) out.rows.push(['Median validator', fmtMissed(mid), 'Missed votes of the validator in the middle, last full epoch']);
  out.breaks = breaksOf(r, summary);
  out.heard = heardLine(r);
  return out;
}

/** When it was silent in this epoch and the last one; null outside the voting set, where there is nothing to break. */
export function breaksOf(r, summary) {
  const v = isObj(r.votes) ? r.votes : null, last = isObj(v?.previous) ? v.previous : null, now = v?.epoch != null ? v : null, e = now || last;
  if (!e || e.admitted === false) return null;
  const m = summary?.metrics?.votes, upd = Date.parse(m?.updated ?? '') / 1000, since = Date.parse((last ? m?.previous?.since : null) ?? m?.now?.since ?? '') / 1000;
  // the backend keeps the last five breaks of an epoch
  const kept = [last?.outages, now?.outages].filter(Array.isArray);
  return { more: kept.some(x => x.length >= 5), since: Number.isFinite(since) ? since : null, until: Number.isFinite(upd) ? upd : null, list: kept.flat(), down: !!r.delinquent, slot: summary?.metrics?.chain?.slot_time_ms_typical || summary?.metrics?.chain?.slot_time_ms || null };
}

/** How often its vote is in the certificates, next to the continents; null before anything is known. */
function signsOf(r, summary) {
  const v = r.votes;
  if (!isObj(v) || (v.epoch != null && v.admitted === false && v.previous?.admitted !== true)) return null;
  const src = v.epoch != null && v.admitted !== false && v.finality_pct != null ? v : v.previous?.finality_pct != null ? v.previous : null;
  const m = summary?.metrics?.votes, place = src === v ? m?.now : m?.previous || m?.now, f = (place || m?.now)?.finality, g = r.geolocation || {};
  const rows = [], add = (name, x, own, cc) => { if (x?.finality_pct != null) rows.push({ name, pct: x.finality_pct, own, cc }); };
  if (f?.by_country?.[g.country_code]?.validators > 1) add(countryName(g.country_code), f.by_country[g.country_code], true, g.country_code);
  for (const [name, x] of Object.entries(f?.by_continent || {}).sort((a, b) => b[1].stake_pct - a[1].stake_pct)) { const own = name === CONTINENT[g.continent_code]; if (x.stake_pct >= 1 || (own && x.validators > 1)) add(name, x, own); }
  const silent = (src?.missed_own_pct ?? 0) >= 50;
  return {
    label: `Certificates of final blocks${src ? `, epoch ${src.epoch}` : ''}`, short: `Final blocks${src ? `, epoch ${src.epoch}` : ''}`, big: src ? `${src.finality_pct.toFixed(1)}%` : '\u2014', pct: src?.finality_pct ?? null,
    say: !src ? 'Too few samples in this epoch yet' : silent ? 'Its votes did not come, so there was nothing to put into the certificates' : 'of them carry its vote',
    note: silent || !src ? '' : 'A certificate closes as soon as enough stake has signed. Votes from far away come a moment later and are still paid for.',
    rows: silent ? [] : rows,
  };
}

const row = ([name, value, tip], cls = '') => `<li class="${cls}"><span${tip ? ` data-tip="${esc(tip)}"` : ''}>${name}</span><b>${value}</b></li>`;
const big = (x) => `<div class="${x.words ? 'nv-mid' : 'nv-big'} ${x.tone === 'is-poor' ? 'is-bad' : x.tone || ''}"${x.tip ? ` data-tip="${esc(x.tip)}"` : ''}>${x.big}${x.unit ? `<small>${x.unit}</small>` : ''}</div>`;

function slotHtml(b) {
  if (b.slot == null) return '';
  const at = (ms) => Math.min(100, Math.max(0, (100 * (ms - SCHEDULE_MS)) / SPAN_MS)), over = b.slot > SCHEDULE_MS + SPAN_MS, good = b.slot <= LINE_MS;
  return `<div class="wk-scale" role="img" aria-label="Average slot ${b.slot.toFixed(1)} ms, the median validator ${b.middle?.toFixed(1)} ms">
      <s style="width:${at(LINE_MS).toFixed(1)}%"></s>${b.middle != null ? `<u style="left:${at(b.middle).toFixed(1)}%"></u>` : ''}<i class="${good ? 'is-good' : 'is-warn'}${over ? ' is-over' : ''}" style="left:clamp(7px, ${at(b.slot).toFixed(1)}%, calc(100% - 7px))"></i></div>
    <div class="nv-ends"><span>${SCHEDULE_MS} ms</span><span>${SCHEDULE_MS + SPAN_MS} ms</span></div>
    <ul class="nv-rows">${row(['Average slot', `${b.slot.toFixed(1)} ms`, `How long the validator holds a leader slot on average, from the first shred of its window to the last block. Up to ${LINE_MS} ms the score is 100. ${b.by}`])}${b.middle != null ? row(['<u class="nv-tick"></u>Median validator', `${b.middle.toFixed(1)} ms`], 'is-dim') : ''}${b.rows.map(x => row(x)).join('')}</ul>`;
}
/** The time we watch, cut in equal pieces: red where the validator was silent. */
export function breakCells({ since, until, list }) {
  if (since == null || until == null || until - since < 600) return [];
  const step = (until - since) / CELLS;
  return Array.from({ length: CELLS }, (_, i) => { const a = since + i * step, b = a + step; return { a, b, votes: list.filter(([from, to]) => to > a && from < b) }; });
}
export function breaksHtml(x) {
  if (!x) return '';
  const cells = breakCells(x), last = x.list.slice(-3).reverse(), n = x.list.length;
  // a break that is not over is as long as it has been seen, one that is over as long as the votes that it has cost
  const open = (b) => x.until != null && x.until - b[1] < 90 && x.down, long = (b) => (open(b) ? lasted(Math.max(0, b[1] - b[0])) : `about ${lasted(breakSeconds(b, x.slot))}`);
  return `<div class="nv-label nv-second" data-tip="Seen with a step of 20 seconds, and as long as the votes that were lost">Breaks in voting</div>
    ${cells.length ? `<div class="nv-days" role="img" aria-label="${n ? plural(n, 'break') : 'No break'}">${cells.map(c => `<i class="${c.votes.length ? 'is-long' : ''}" data-tip="${esc(c.votes.length ? c.votes.map(([from, to, k]) => `${clock(from)}: silent for ${long([from, to, k])}, ${plural(k, 'vote')} lost`).join('\n') : `${clock(c.a)}: no break`)}"></i>`).join('')}</div>` : ''}
    ${n ? `<ul class="nv-rows wk-breaks">${last.map(b => row([clock(b[0]), `${open(b) ? 'not over, ' : b[2] > 0 ? `${plural(b[2], 'vote')}, ` : ''}${long(b)}`])).join('')}</ul>${n > last.length ? `<p class="wk-dim">${x.more ? 'At least ' : ''}${plural(n, 'break')} since ${clock(x.since)}</p>` : ''}`
    : `<p>None${x.since != null ? ` since ${clock(x.since)}` : ' in this epoch'}</p>`}`;
}
function signsHtml(s, name) {
  const bar = (label, pct, cls, mark = '') => `<li class="${cls}"><span>${mark}${label}</span><i><b style="width:${Math.max(0.6, pct).toFixed(1)}%"></b></i><em>${pct < 9.95 ? pct.toFixed(1) : Math.round(pct)}%</em></li>`;
  return `<div class="nv-block"><div class="nv-label">${s.label}</div>${big(s)}<p>${s.say}</p>
    ${s.pct != null && s.rows.length ? `<ul class="wk-bars">${bar(esc(name), s.pct, 'is-own')}${s.rows.map(x => bar(esc(x.name), x.pct, x.own ? 'is-near' : '', x.cc ? flagMark(x.cc) : continentMark(x.name))).join('')}</ul>` : ''}${s.note ? `<p class="wk-dim">${s.note}</p>` : ''}</div>`;
}

/** What an epoch brings next to what its ticket costs, for validators without the card about earnings: that one says it in full. */
function earnsHtml(r, summary) {
  const e = earningsOf(r, summary);
  if (!e) return '';
  const top = Math.max(e.income, e.ticket) || 1, tip = `An average epoch of the last ${e.epochs}, SOL\n${e.parts.map(([name, v]) => `${solText(v)} ${name}`).join('\n')}\nThe server is not in it. Blocks are counted by Trillium`;
  return `<div class="wk-brings"><div class="nv-label nv-second" data-tip="${esc(tip)}">What an epoch brings</div><div class="wk-earn" data-tip="${esc(tip)}"><i class="${e.net >= 0 ? 'is-more' : 'is-less'}" style="width:${((100 * e.income) / top).toFixed(1)}%"></i><u style="left:${((100 * e.ticket) / top).toFixed(1)}%"></u></div>
    <p><b>${solText(e.income)} SOL</b>, and its ticket costs ${solText(e.ticket).replace(/0$/, '')}. ${e.net >= 0 ? 'The rest is for the server and the operator' : 'The operator pays the difference'}</p></div>`;
}

/** How many epochs of voting are paid for. */
function ticketHtml(t, summary) {
  return t ? `<div class="nv-label nv-second" data-tip="A vote account pays ${ticketPrice(summary)} SOL for every epoch in which its validator votes">Paid epochs of voting</div>${ticketSquares(t)}<p>${t.text}${t.more ? `<br><span class="wk-dim">${t.more}</span>` : ''}</p>` : '';
}

/** Fills the card; false when there is nothing to show. */
export function renderWorks(el, r, records, summary, cluster = '') {
  const blocks = blocksOf(r, records, summary?.epoch), votes = votesFacts(r, records, summary, cluster), signs = signsOf(r, summary), ticket = ticketHtml(ticketOf(r, summary), summary) + earnsHtml(r, summary);
  el.innerHTML = !blocks && !votes ? '' : `<div class="nv is-works">
    ${blocks ? `<div class="nv-block"><div class="nv-label">${blocks.label}</div>${big(blocks)}<p>${blocks.say}</p>${slotHtml(blocks) || `<ul class="nv-rows">${blocks.rows.map(x => row(x)).join('')}</ul>`}${ticket}</div>` : ''}
    ${votes ? `<div class="nv-block"><div class="nv-label">${votes.label}</div>${big(votes)}<p>${votes.say}</p>${votes.rows.length ? `<ul class="nv-rows">${votes.rows.map(x => row(x)).join('')}</ul>` : ''}${votes.heard}${breaksHtml(votes.breaks)}</div>` : ''}
    ${signs ? signsHtml(signs, saidName(r)) : ''}</div>`;
  el.shared = { blocks, votes, signs };
  return !!(blocks || votes);
}

/** The same as a picture for openShare(). */
export function worksPicture(el, r, cluster) {
  const { blocks, votes, signs } = el.shared, name = saidName(r), says = [];
  if (blocks?.unit === 'IBRL score') says.push(`IBRL score ${blocks.big}`); else if (blocks?.unit) says.push(`${blocks.big} of leader slots skipped`);
  if (votes?.unit) says.push(`${votes.big} of votes missed`);
  if (signs?.pct != null) says.push(`its vote is in ${signs.big} of the certificates of final blocks`);
  const paint = (t) => (t === 'is-good' ? 'status-good' : t === 'is-poor' ? 'status-critical' : 'text-primary');
  return {
    record: r, subtitle: 'Blocks and votes', footer: '', text: `${name}${cluster === 'mainnet-beta' ? '' : ` on ${CLUSTER_SHORT[cluster] || cluster}`}: ${says.join(', ')}`,
    draw(p, { w, h, pad }) {
      const cols = [blocks, votes, signs].filter(Boolean), gap = 52, cw = (w - 2 * pad - 2 * gap) / 3, top = 200;
      const label = (t, x, y) => p.text(t.toUpperCase(), x, y, { size: 16, weight: 500, face: 'mono', fill: 'text-muted', max: cw });
      const line = ([t, v], x, y) => { const wide = p.text(v, x + cw, y, { size: 19, weight: 600, face: 'mono', align: 'right' }); p.text(String(t).replace(/<[^>]+>/g, ''), x, y, { size: 20, fill: 'text-secondary', max: cw - wide - 14 }); return y + 36; };
      cols.forEach((c, k) => {
        const x = pad + k * (cw + gap);
        label(c.short || c.label, x, top);
        const wide = p.text(c.big, x, top + 78, { size: c.words ? 44 : 76, weight: 700, face: 'display', fill: paint(c.tone), max: cw });
        if (c.unit) p.text(c.unit, x + wide + 14, top + 78, { size: 21, fill: 'text-muted' });
        let y = p.lines(c.say, x, top + 114, cw, 28, { size: 21, fill: 'text-secondary' }) + 8;
        if (c === blocks && c.slot != null) {
          const at = (ms) => (cw * Math.min(1, Math.max(0, (ms - SCHEDULE_MS) / SPAN_MS)));
          p.box(x, y + 6, cw, 12, 6, 'bg-card-hover'); p.box(x, y + 6, at(LINE_MS), 12, 6, 'status-good', 0.35);
          if (c.middle != null) p.box(x + at(c.middle) - 1.5, y - 1, 3, 26, 1.5, 'text-primary');
          p.ctx.beginPath(); p.ctx.arc(x + Math.min(cw - 10, Math.max(10, at(c.slot))), y + 12, 10, 0, 2 * Math.PI); p.ctx.fillStyle = p.color(c.slot <= LINE_MS ? 'status-good' : 'status-warning'); p.ctx.fill(); p.ctx.lineWidth = 3; p.ctx.strokeStyle = p.color('bg-primary'); p.ctx.stroke();
          y = line(['Average slot', `${c.slot.toFixed(1)} ms`], x, y + 58);
          if (c.middle != null) y = line(['Median validator', `${c.middle.toFixed(1)} ms`], x, y);
        } else if (c !== signs) y += 24;
        for (const q of c.rows) if (c !== signs) y = line(q, x, y);
        if (c === votes && c.breaks) {
          const cells = breakCells(c.breaks), s = cw / CELLS;
          if (cells.length) { label('Breaks in voting', x, y + 14); cells.forEach((q, i) => p.box(x + i * s, q.votes.length ? y + 30 : y + 43, s - 1.5, q.votes.length ? 30 : 17, 1, q.votes.length ? 'status-critical' : 'status-good', q.votes.length ? 1 : 0.65)); p.lines(c.breaks.list.length ? `${c.breaks.more ? 'At least ' : ''}${plural(c.breaks.list.length, 'break')} since ${clock(c.breaks.since)}` : `None since ${clock(c.breaks.since)}`, x, y + 88, cw, 25, { size: 18, fill: 'text-secondary' }); }
        }
        if (c === signs && c.rows.length) {
          for (const q of [{ name, pct: c.pct, own: 2 }, ...c.rows]) {
            y += 30; p.text(q.name, x, y, { size: 19, fill: q.own ? 'text-primary' : 'text-secondary', weight: q.own === 2 ? 600 : 400, max: 150 });
            p.box(x + 160, y - 13, cw - 226, 12, 6, 'bg-card-hover'); p.box(x + 160, y - 13, Math.max(5, ((cw - 226) * q.pct) / 100), 12, 6, q.own === 2 ? 'cluster-accent' : 'text-muted');
            p.text(`${q.pct < 9.95 ? q.pct.toFixed(1) : Math.round(q.pct)}%`, x + cw, y, { size: 18, weight: 600, face: 'mono', align: 'right' }); y += 5;
          }
          if (c.note && y < h - 150) p.lines(c.note, x, y + 34, cw, 25, { size: 18, fill: 'text-muted' });
        }
      });
    },
  };
}
