/** The pools of a validator as a picture for openShare(): a row for every pool that ranks it. */
import { fmt } from './formatters.js';
import { loadImage, saidName } from './share.js';

const UNSTAKED = 1.5;   // SOL: a pool that has left still keeps one on the stake account
const solText = (v) => `${fmt(Math.round(v))} SOL`;

/** el.shared = the list of poolInfo() behind the tiles. */
export function poolsPicture(el, r) {
  const pools = el.shared, staked = pools.filter(i => i.stakeSol > UNSTAKED), sum = solText(staked.reduce((s, i) => s + Math.round(i.stakeSol), 0));
  const places = pools.filter(i => i.member && i.rank != null).map(i => `#${fmt(i.rank)} in ${i.pool.name}`);
  return {
    record: r, footer: '',
    subtitle: staked.length ? `${sum} from ${staked.length} of the ${pools.length} performance pools that rank it` : 'Its ranks in performance pools',
    text: `${saidName(r)}: ${places.length ? places.join(', ') : 'its ranks in performance pools'}${staked.length ? `. ${sum} of pool stake` : ''}`,
    async draw(p, { w, h, pad }) {
      const top = 176, row = Math.min(130, (h - top - 36) / pools.length), theme = document.documentElement.dataset.theme;
      const logos = await Promise.all(pools.map(({ pool }) => loadImage(`/pools/${pool.wide ? `jito-${theme}.png` : pool.logo}`)));
      pools.forEach((i, n) => {
        const y = top + n * row, mid = y + row / 2, logo = logos[n];
        p.line([[pad, y], [w - pad, y]], 1, 'border');
        if (i.pool.wide && logo) p.ctx.drawImage(logo, pad, mid - 27, (29 * logo.width) / logo.height, 29);
        else {
          if (i.pool.bare && logo) p.ctx.drawImage(logo, pad + 2, mid - 21, 42, 42); else p.round(logo, pad, mid - 23, 46, i.pool.name[0]);
          p.text(i.pool.name, pad + 62, mid, { size: 26, weight: 600, face: 'display', max: 210 });
        }
        p.text(i.pool.kind, i.pool.wide && logo ? pad : pad + 62, mid + 25, { size: 17, fill: 'text-muted', max: 210 });
        if (i.rank != null) {
          p.text(`#${fmt(i.rank)}`, 456, mid + 13, { size: 38, weight: 600, face: 'mono', align: 'right', fill: i.member ? 'text-primary' : 'text-secondary' });
          if (i.total != null) p.text(`of ${fmt(i.total)}${i.area}`, 470, mid + 13, { size: 19, face: 'mono', fill: 'text-muted' });
        }
        const words = i.leaving ? 'leaving' : i.status;
        p.text(words.charAt(0).toUpperCase() + words.slice(1), 648, mid + (i.stale ? -2 : 9), { size: 22, weight: 500, fill: i.member ? 'status-good' : i.leaving ? 'status-warning' : 'text-muted', max: 300 });
        if (i.stale) p.text(i.stale, 648, mid + 25, { size: 17, fill: 'text-muted', max: 300 });
        p.text(i.stakeSol > UNSTAKED ? solText(i.stakeSol) : 'no stake', w - pad, mid + 10, { size: i.stakeSol > UNSTAKED ? 26 : 20, weight: 500, face: 'mono', align: 'right', fill: i.stakeSol > UNSTAKED ? 'text-primary' : 'text-muted' });
      });
    },
  };
}
