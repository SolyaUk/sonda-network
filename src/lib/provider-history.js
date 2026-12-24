/**
 * Provider page, card "How it has changed": share of stake and number of validators since
 * April 2026, who came and who left in the last 90 days, the latest moves. The whole story
 * is on /history with this provider picked.
 */
import { fmt } from './formatters.js';
import { esc } from './ui.js';
import { cameAndLeft, dayText, fetchMoves, fetchTrends, movesSince, points, timesOf } from './history.js';
import { lineChart } from './line-chart.js';
import { movesHtml } from './moves-list.js';

const DAYS = 90;
const LATEST = 5;
let chart = null;

const share = (v) => (!v ? '0%' : v < 0.05 ? '<0.1%' : `${v.toFixed(1)}%`);

/** Fills the card; false when neither file knows this provider. */
export async function renderProviderHistory(el, { provider, cluster, summary, people }) {
  const [trends, moves] = await Promise.all([fetchTrends(cluster), fetchMoves(cluster)]);
  const line = trends && trends.epochs.length >= 3 ? trends.by.provider?.[provider] : null;
  const all = moves ? movesSince(moves, 0).filter(m => m.a.provider === provider || m.b.provider === provider) : [];
  if (!line && !all.length) return false;

  const change = moves ? cameAndLeft(movesSince(moves, DAYS), 'provider', provider) : null;
  const lead = change == null ? '' : change ? `In ${DAYS} days ${change}` : `Nobody came or left in the last ${DAYS} days`;
  const latest = all.filter(m => !m.back).slice(0, LATEST);
  const href = `/history?cluster=${encodeURIComponent(cluster)}&of=${encodeURIComponent(provider)}`;
  el.innerHTML = `
    ${line ? `<div class="ph-chart"><div class="ph-head"><div class="seg" role="group" aria-label="What the line shows"><button type="button" data-v="stake" aria-pressed="true">Stake</button><button type="button" data-v="validators" aria-pressed="false">Validators</button></div><span class="ph-now"></span></div><div class="ph-line"></div></div>` : ''}
    <div class="ph-moves">
      ${lead ? `<p class="h-lead">${lead}</p>` : ''}
      ${latest.length ? `<div class="mv-list is-narrow">${movesHtml(latest, { summary, cluster, people })}</div>` : ''}
      <a class="h-more" href="${esc(href)}">${line ? 'All moves, and where they went' : 'The history of the whole cluster'} &rarr;</a>
    </div>`;
  el.classList.toggle('is-single', !line);

  const draw = (what) => {
    const times = timesOf(trends.dates), v = what === 'stake' ? line.stake_pct : line.validators, last = v[v.length - 1], first = v[0], diff = last - first;
    const same = what === 'stake' ? Math.abs(diff) < 0.05 : diff === 0;
    el.querySelector('.ph-now').innerHTML = `<b>${what === 'stake' ? share(last) : fmt(last)}</b> now, ${same ? 'the same as' : `${what === 'stake' ? `${points(diff)} points` : `${diff > 0 ? '+' : '-'}${fmt(Math.abs(diff))}`}`} ${same ? 'on' : 'since'} ${dayText(times[0])}`;
    el.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === what)));
    chart?.destroy();
    chart = lineChart(el.querySelector('.ph-line'), {
      times, height: 290, title: `${what === 'stake' ? 'Share of stake' : 'Validators'} at ${provider} since ${dayText(times[0])}`,
      fmt: what === 'stake' ? (x) => `${Number(x.toFixed(1))}%` : (x) => fmt(Math.round(x)),
      when: (i) => `${dayText(times[i])}, epoch ${trends.epochs[i]}`,
      series: [{ key: what, name: what === 'stake' ? 'Stake' : 'Validators', color: 'var(--cluster-accent)', values: v, strong: true }],
    });
  };
  if (line) {
    el.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) draw(b.dataset.v); });
    // the card must be on screen before the chart can measure its width
    requestAnimationFrame(() => draw('stake'));
  }
  return true;
}
