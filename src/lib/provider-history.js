/**
 * Provider page, card "How it has changed": its share of stake and its validators, who came and
 * who left month by month, how long its nodes were offline next to the whole network, and the
 * latest moves. The whole story is on /history with this provider picked.
 *   epochs/<cluster>/providers/<slug>.json   rows of one provider, a value per epoch; on mainnet
 *                                            from May 2024, the part before our own snapshots
 *                                            comes from the chain (see lib/history.js)
 *   epochs/<cluster>/providers/axis.json     dates of the epochs and the same for the network
 */
import { fmt, plural } from './formatters.js';
import { esc } from './ui.js';
import { cameAndLeft, dayText, fetchMoves, fetchTrends, monthText, movesSince, points, startsOf, timesOf } from './history.js';
import { lineChart } from './line-chart.js';
import { loadIfAny } from './load.js';
import { movesHtml } from './moves-list.js';
import { slugOf } from './validator-table.js';

const DAYS = 90;
const LATEST = 5;
let chart = null;

const share = (v) => (!v ? '0%' : v < 0.05 ? '<0.1%' : `${v.toFixed(1)}%`);
const monthYear = (t) => `${monthText(t)} ${new Date(t).getUTCFullYear()}`;

/**
 * Rows of one provider: { times, epochs, own, stake, validators, rank, of, came, left, offline,
 * network }, one place per epoch, null where a value is not known. own = when our own snapshots
 * begin, if there is something before them. null when there is nothing to draw.
 */
async function rowsOf(provider, cluster) {
  const base = `/epochs/${cluster}/providers`, [axis, file] = await Promise.all([loadIfAny(`${base}/axis.json`), loadIfAny(`${base}/${slugOf(provider)}.json`)]);
  if (axis?.starts?.length && file?.provider === provider && file.stake_pct?.length > 2 && file.to_epoch === axis.to_epoch) {
    const from = file.from_epoch - axis.from_epoch, all = (xs) => (xs || []).slice(from);
    return {
      times: startsOf(axis.starts).slice(from), epochs: file.stake_pct.map((_, i) => file.from_epoch + i), own: axis.own_from_epoch > file.from_epoch ? axis.starts[axis.own_from_epoch - axis.from_epoch] * 1000 : null,
      stake: file.stake_pct, validators: file.validators, rank: file.rank?.[file.rank.length - 1], of: axis.providers?.[axis.providers.length - 1], came: file.came, left: file.left, offline: file.offline_pct, network: all(axis.offline_pct),
    };
  }
  // before these files there were only the shares of the largest ones
  const trends = await fetchTrends(cluster), line = trends && trends.epochs.length >= 3 ? trends.by.provider?.[provider] : null;
  return line ? { times: timesOf(trends.dates), epochs: trends.epochs, own: null, stake: line.stake_pct, validators: line.validators } : null;
}

/** Validators that came and left, by month: [{ t, came, left }]; an epoch belongs to the month in which it began. */
function byMonth(d) {
  const out = [];
  d.times.forEach((t, i) => {
    if (t == null) return;
    const at = new Date(t), key = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1);
    let m = out[out.length - 1];
    if (!m || m.t !== key) { m = { t: key, came: 0, left: 0 }; out.push(m); }
    m.came += d.came[i] || 0; m.left += d.left[i] || 0;
  });
  return out;
}
/** Bars up for those that came and down for those that left. */
function flowHtml(months, provider) {
  const max = Math.max(1, ...months.map(m => Math.max(m.came, m.left))), h = (v) => (v ? Math.max(3, (100 * v) / max).toFixed(1) : 0), many = months.length > 14;
  const year = (m, i) => { const d = new Date(m.t); return d.getUTCMonth() === 0 || (i === 0 && d.getUTCMonth() < 9) ? d.getUTCFullYear() : many ? '' : monthText(m.t); };
  const came = months.reduce((a, m) => a + m.came, 0), left = months.reduce((a, m) => a + m.left, 0);
  return `<div class="ph-flow" role="img" aria-label="${esc(`Validators that came to ${provider} and left it since ${monthYear(months[0].t)}: ${came} came, ${left} left`)}">${months.map((m, i) => `<span data-tip="${esc(`${monthYear(m.t)}\n${m.came ? `${plural(m.came, 'validator')} came` : 'Nobody came'}\n${m.left ? `${plural(m.left, 'validator')} left` : 'Nobody left'}`)}"><i class="is-in"><b style="height:${h(m.came)}%"></b></i><i class="is-out"><b style="height:${h(m.left)}%"></b></i><small>${year(m, i)}</small></span>`).join('')}</div>
    <div class="ph-key"><span><i class="is-in"></i>came</span><span><i class="is-out"></i>left</span></div>`;
}

const VIEWS = {
  stake: { name: 'Stake', has: () => true, line: (d) => d.stake, fmt: (x) => `${Number(x.toFixed(1))}%`, title: 'Share of stake' },
  validators: { name: 'Validators', has: () => true, line: (d) => d.validators, fmt: (x) => fmt(Math.round(x)), title: 'Validators' },
  flow: { name: 'Came and left', has: (d) => d.came?.some(v => v) || d.left?.some(v => v) },
  offline: { name: 'Time offline', has: (d) => d.offline?.filter(v => v != null).length > 2, line: (d) => d.offline, fmt: (x) => `${Number(x.toFixed(3))}%`, title: 'Share of the time in which its validators were offline' },
};

/** What the numbers of a view say in one line. */
function nowText(d, what) {
  const last = d.stake.length - 1, since = dayText(d.times[0]);
  if (what === 'flow') { const sum = (xs) => xs.reduce((a, v) => a + (v || 0), 0); return `<b>${fmt(sum(d.came))}</b> came and <b>${fmt(sum(d.left))}</b> left since ${since}`; }
  if (what === 'offline') {
    const at = d.offline.map((v, i) => (v == null ? -1 : i)).filter(i => i >= 0), mean = (xs) => at.reduce((a, i) => a + (xs[i] || 0), 0) / at.length, own = mean(d.offline), all = mean(d.network);
    const text = (v) => (v < 0.001 ? 'less than 0.001%' : `${Number(v.toFixed(3))}%`);
    return `<b>${text(own)}</b> of the time since ${dayText(d.times[at[0]])}, all validators ${text(all)}`;
  }
  const stake = what === 'stake', v = stake ? d.stake : d.validators, first = v.find(x => x != null), diff = v[last] - first, same = stake ? Math.abs(diff) < 0.05 : diff === 0;
  return `<b>${stake ? share(v[last]) : fmt(v[last])}</b> now, ${same ? `the same as on ${since}` : `${stake ? `${points(diff)} points` : `${diff > 0 ? '+' : '-'}${fmt(Math.abs(diff))}`} since ${since}`}${stake && d.rank && d.of ? `, number ${fmt(d.rank)} of ${fmt(d.of)}` : ''}`;
}

/** Fills the card; false when nothing is known about this provider. */
export async function renderProviderHistory(el, { provider, cluster, summary, people }) {
  const [d, moves] = await Promise.all([rowsOf(provider, cluster), fetchMoves(cluster)]);
  const all = moves ? movesSince(moves, 0).filter(m => m.a.provider === provider || m.b.provider === provider) : [];
  if (!d && !all.length) return false;

  const change = moves ? cameAndLeft(movesSince(moves, DAYS), 'provider', provider) : null;
  const lead = change == null ? '' : change ? `In ${DAYS} days ${change}` : `Nobody came or left in the last ${DAYS} days`;
  const latest = all.filter(m => !m.back).slice(0, LATEST), views = d ? Object.entries(VIEWS).filter(([, v]) => v.has(d)) : [];
  const href = `/history/?cluster=${encodeURIComponent(cluster)}&of=${encodeURIComponent(provider)}`;
  el.innerHTML = `
    ${d ? `<div class="ph-chart"><div class="ph-head"><div class="seg" role="group" aria-label="What the chart shows">${views.map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${k === 'stake'}">${v.name}</button>`).join('')}</div><span class="ph-now"></span></div><div class="ph-line"></div><p class="h-note ph-note" hidden></p></div>` : ''}
    <div class="ph-moves">
      ${lead ? `<p class="h-lead">${lead}</p>` : ''}
      ${latest.length ? `<div class="mv-list is-narrow">${movesHtml(latest, { summary, cluster, people })}</div>` : ''}
      <a class="h-more" href="${esc(href)}">${d ? 'All moves, and where they went' : 'The history of the whole cluster'} &rarr;</a>
    </div>`;
  el.classList.toggle('is-single', !d);

  const draw = (what) => {
    const view = VIEWS[what], box = el.querySelector('.ph-line'), note = el.querySelector('.ph-note');
    el.querySelector('.ph-now').innerHTML = nowText(d, what);
    el.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === what)));
    note.hidden = !d.own || what === 'offline';
    note.textContent = d.own ? `Before ${dayText(d.own, d.times[0])} from the addresses that the chain keeps, since then from our own snapshots.` : '';
    chart?.destroy(); chart = null;
    if (what === 'flow') { box.innerHTML = flowHtml(byMonth(d), provider); return; }
    // the time offline is known from the day when we began to count it
    const from = what === 'offline' ? d.offline.findIndex(v => v != null) : 0, cut = (xs) => xs.slice(from), times = cut(d.times), epochs = cut(d.epochs);
    chart = lineChart(box, {
      times, height: 290, title: `${view.title} at ${provider} since ${dayText(times[0])}`, fmt: view.fmt, when: (i) => `${dayText(times[i])}, epoch ${epochs[i]}`,
      series: [{ key: what, name: what === 'offline' ? provider : view.name, color: 'var(--cluster-accent)', values: cut(view.line(d)), strong: true }, ...(what === 'offline' ? [{ key: 'all', name: 'All validators', color: 'var(--text-muted)', values: cut(d.network), dashed: true }] : [])],
      marks: d.own && what !== 'offline' ? [{ t: d.own, text: 'our own snapshots' }] : [],
    });
  };
  if (d) {
    el.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) draw(b.dataset.v); });
    // the card must be on screen before the chart can measure its width
    requestAnimationFrame(() => draw('stake'));
  }
  return true;
}
