/**
 * Homepage card of the community cluster: transactions with post-quantum signatures, their
 * share by hour, who sends them and what they cost in size (summary.metrics.post_quantum,
 * analyzer 3.14.0). The backend reads three final blocks a minute, so these are figures of
 * a sample.
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';

const pct1 = (v) => (!v ? '0%' : v >= 99.95 ? '100%' : v < 0.05 ? '<0.1%' : `${Number(v).toFixed(1)}%`);

// Who makes the traffic. On a test cluster a few scripts can send all of it, and then the
// share says what the scripts send, not how many people use the new signatures.
function sendersHtml(q) {
  if (!q.senders) return '';
  const few = q.top10_senders_pct >= 90;
  const all = q.senders <= 10;
  const text = `<b>${plural(q.senders, 'wallet')}</b> sent ${all ? 'all of them' : 'them'}, ${fmt(q.pq_senders)} with post-quantum signatures.${all || q.top10_senders_pct == null ? '' : ` The ten busiest sent ${pct1(q.top10_senders_pct)}.`}`;
  return `<div class="pq-who">${text}${few ? ' So this is test traffic: the share shows what the test sends, not how many people use the new signatures.' : ''}</div>`;
}

/** The three parts of the card: the share, the hours, the size of a transaction; '' when the snapshot has no such data. The page /post-quantum shows them too. */
export function postQuantumParts(summary) {
  const q = summary?.metrics?.post_quantum;
  if (!q || !q.txs) return '';
  // one column per hour of the last day; hours before the watch began stay empty
  const seen = new Map((q.by_hour || []).map(([h, txs, pq]) => [Math.floor(Date.parse(h) / 3.6e6), { txs, pq }]));
  const lastHour = seen.size ? Math.max(...seen.keys()) : Math.floor(Date.parse(q.updated) / 3.6e6);
  const hours = Array.from({ length: 24 }, (_, i) => lastHour - 23 + i);
  const hh = (h) => `${String(((h % 24) + 24) % 24).padStart(2, '0')}:00`;
  const cols = hours.map(h => {
    const x = seen.get(h);
    const share = x && x.txs ? 100 * x.pq / x.txs : null;
    const tip = share == null ? `${hh(h)} UTC: no blocks read` : `${hh(h)} UTC: ${pct1(share)}\n${fmt(x.pq)} of ${fmt(x.txs)} transactions`;
    return `<span class="pq-col" data-tip="${esc(tip)}"><i style="height:${share == null ? 0 : Math.max(2, share).toFixed(1)}%"></i></span>`;
  }).join('');
  const ratio = q.avg_bytes_classic ? q.avg_bytes_pq / q.avg_bytes_classic : null;
  const from = Date.parse(q.since), whole = !(Date.parse(q.updated) - from < 23 * 3.6e6);
  const period = whole ? 'over the last 24 hours' : `since ${new Date(from).toISOString().slice(11, 16)} UTC`;
  const maxB = Math.max(q.avg_bytes_pq || 0, q.avg_bytes_classic || 0, 1);
  const size = (label, bytes, tone) => `<div class="bar-row pq-size"><span class="bar-row-label">${label}</span><div class="bar-row-track"><div class="bar-row-fill ${tone}" style="width:${(100 * (bytes || 0) / maxB).toFixed(1)}%"></div></div><span class="bar-row-num">${bytes != null ? `${fmt(bytes)} B` : '\u2014'}</span></div>`;
  const gate = (f, simd, what) => f ? `<li><span class="pq-dot${f.active ? ' is-on' : ''}"></span><b>${simd}</b> ${what} <i>${f.active ? (f.since_slot ? `active since slot ${fmt(f.since_slot)}` : 'active since genesis') : 'not active yet'}</i></li>` : '';
  const f = q.features || {};
  return `<div class="pq-grid">
        <div class="pq-part">
          <div class="story-title">Transactions with post-quantum signatures</div>
          <div class="story-big mono pq-big">${pct1(q.pq_share_pct)}</div>
          <div class="story-sub">${fmt(q.pq_txs)} of ${fmt(q.txs)} transactions in ${plural(q.blocks, 'sampled block')} ${period}</div>
          ${sendersHtml(q)}
        </div>
        <div class="pq-part">
          <div class="pq-label">Share by hour, UTC</div>
          <div class="pq-chart"><span class="pq-top">100%</span>${cols}</div>
          <div class="pq-axis"><span>${hh(hours[0])}</span><span>${hh(hours[12])}</span><span>${hh(hours[23])}</span></div>
        </div>
        <div class="pq-part">
          <div class="pq-label">Average transaction size</div>
          ${size('ML-DSA-44', q.avg_bytes_pq, 'cluster')}
          ${size('Ed25519', q.avg_bytes_classic, 'neutral')}
          ${ratio ? `<div class="story-sub pq-ratio">A post-quantum transaction takes <b>${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}</b> times the space: an ML-DSA-44 signature with its public key is 3,732 bytes, an Ed25519 signature 64</div>` : ''}
          <ul class="pq-gates">${gate(f.tx_v2, 'SIMD-0759', 'ML-DSA-44 signatures')}${gate(f.tx_8192_bytes, 'SIMD-0742', 'transactions up to 8,192 bytes')}</ul>
        </div>
      </div>`;
}

/** The card, or '' when the snapshot has no such data. infoIcon: SVG of the (i) mark. */
export function postQuantumHtml(summary, infoIcon) {
  const parts = postQuantumParts(summary);
  if (!parts) return '';
  return `
    <!-- Post-quantum transactions (span-4) -->
    <div class="story span-4 tint-cluster pq-card">
      <div class="story-header">
        <span class="story-tag cluster-tag">Post-quantum</span>
        <span class="tooltip-wrap">
          <span class="tooltip-icon" role="img" aria-label="More about this">${infoIcon}</span>
          <span class="tooltip-box">ML-DSA-44 (FIPS 204) is a signature scheme made to hold against quantum computers, which could forge the Ed25519 signatures Solana uses today. This cluster tests it in real transactions. SONDA reads three final blocks a minute, so these are figures of a sample, not of every block.</span>
        </span>
      </div>
      ${parts}
    </div>`;
}
