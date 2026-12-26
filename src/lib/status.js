/**
 * What the status label says about the cluster and about our own data: LIVE, DELAYED,
 * DEGRADED or HALTED, with the reason for the tooltip.
 */
import { grouped } from './plain.js';

// Mainnet and the community cluster get a snapshot every minute, testnet and devnet every
// five, so the limit differs: a cycle or two that failed is no reason to call the data late.
const LATE_AFTER_MIN = { 'mainnet-beta': 10, 'alpenglow-community': 10, testnet: 20, devnet: 20 };

/** "42s ago", "7m ago", "3h ago", "2d ago". */
export function agoText(timestampMs, now = Date.now()) {
  const sec = Math.max(0, Math.floor((now - timestampMs) / 1000));
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 172800) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

function lastedText(ms) {
  const min = Math.floor(ms / 60000);
  if (min < 120) return `${min} minutes`;
  return min < 2880 ? `${Math.floor(min / 60)} hours` : `${Math.floor(min / 1440)} days`;
}

/** "43 min", "5 h 4 min", "2 d 3 h". */
export function spanText(minutes) {
  const min = Math.floor(minutes), days = Math.floor(min / 1440), hours = Math.floor((min % 1440) / 60), mins = min % 60;
  const [a, b] = days ? [`${days} d`, hours && `${hours} h`] : hours ? [`${hours} h`, mins && `${mins} min`] : [`${mins} min`, ''];
  return b ? `${a} ${b}` : a;
}
/** How long a cluster has stood still, from metrics.chain.halted_since; '' when that is not known or less than a minute. */
export function haltedFor(since) {
  const min = since ? (Date.now() - Date.parse(since)) / 60000 : NaN;
  return min >= 1 ? spanText(min) : '';
}
/** Restarted validators wait until so much stake is back in gossip (agave --wait-for-supermajority). */
export const RESTART_STAKE_PCT = 80;

/** Why metrics.chain.status is "degraded" (analyzer 3.14.0: stake that does not vote, or finality far behind). */
export function degradedReason(summary) {
  const chain = summary?.metrics?.chain || {};
  const off = chain.delinquent_stake_pct, lag = chain.finality_lag_slots;
  if (lag > 1000) return `finality is ${grouped(lag)} slots behind the newest block.`;
  const share = off != null ? `${off.toFixed(1)}% of stake does not vote.` : 'a large part of stake does not vote.';
  return summary?.consensus?.mode === 'alpenglow'
    ? `${share} From 20% on, blocks need a second round of votes to become final; at 40% finality stops.`
    : share;
}

/** {state, tip} of the label. A late snapshot comes first: what the cluster does now is not known then. */
export function liveState(summary, now = Date.now()) {
  const age = now - Date.parse(summary?.timestamp);
  if (age > (LATE_AFTER_MIN[summary?.cluster] ?? 20) * 60000) {
    const at = new Date(summary.timestamp).toISOString();
    return { state: 'delayed', tip: `No new snapshot for ${lastedText(age)}. The figures on this page are from ${at.slice(0, 10)}, ${at.slice(11, 16)} UTC. The cluster itself may be fine: it is our data that is late.` };
  }
  const status = summary?.metrics?.chain?.status;
  if (status === 'halted') return { state: 'halted', tip: 'Cluster halted: slots are not advancing as seen from our RPC' };
  if (status === 'degraded') return { state: 'degraded', tip: `Cluster degraded: ${degradedReason(summary)}` };
  return { state: 'live', tip: '' };
}
