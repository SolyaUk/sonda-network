/**
 * Places for a node, a provider in a city, with what is known about each: used by the page
 * that compares them (/where) and by the picture of a provider. The history of a place comes
 * from outages.json, made once an epoch; who stands there now comes from the records.
 */
import { providerLogoUrl } from './data.js';
import { fmt, plural } from './formatters.js';
import { countryName } from './places.js';
import { riskText } from './network-value.js';
import { missedTogether } from './votes.js';
import { placeInPools } from './provider-pools.js';
import { inPool, POOLS } from './pools.js';
import { duration, eventsOf, share } from './outages.js';
import { flagImage, loadImage } from './share.js';
import { ENOUGH, STEADY, togetherIn } from './place-limits.js';

export { ENOUGH, STEADY, togetherIn };

const keyOf = (p, c, cc) => `${p}|${c}|${cc}`;
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

/**
 * Places where validators run today. The file is made from the state at the start of an epoch:
 * a place that everybody has left since then, or that turned out to be another city, is not
 * listed; one that is new has no past yet.
 */
export function joinPlaces(data, records, summary) {
  const here = new Map(), continent = {}, known = new Map(), risk = new Map();
  const total = records.reduce((x, r) => x + (r.activated_stake_lamports || 0), 0) || 1;
  for (const p of data.places) {
    known.set(keyOf(p.provider, p.city, p.country_code), p);
    risk.set(`${p.provider}|${p.country_code}`, p.shared_fate_pct);   // the same for all cities of a country
  }
  for (const r of records) {
    const g = r.geolocation;
    if (!g?.country_code) continue;
    if (g.continent_code) continent[g.country_code] = g.continent_code;
    const provider = g.provider || g.asn_name, k = keyOf(provider, g.city, g.country_code);
    if (!here.has(k)) here.set(k, { provider, city: g.city, country_code: g.country_code, records: [] });
    here.get(k).records.push(r);
  }
  return [...here].map(([k, { records: rs, ...place }]) => ({
    watched: 0, offline_90d_min: null, never_offline_90d: 0, events: null, events_90d: 0,
    ...known.get(k), ...place,
    shared_fate_pct: risk.get(`${place.provider}|${place.country_code}`) ?? null,
    continent: continent[place.country_code] || '', validators: rs.length, stake_pct: (100 * rs.reduce((x, r) => x + (r.activated_stake_lamports || 0), 0)) / total,
    pools: placeInPools(rs, summary),
    lat: mean(rs.map(r => r.geolocation.latitude).filter(v => v != null)), lon: mean(rs.map(r => r.geolocation.longitude).filter(v => v != null)),
    missed: mean(rs.map(missedTogether).filter(v => v != null)), ibrl: mean(rs.map(r => r.ibrl?.ibrl_score).filter(v => v != null)),
  }));
}

/**
 * The table on the canvas of a picture to share: p is the painter of share.js, y0 the top of
 * the first row. own = the places are of one provider: its name makes room for the validators.
 */
export async function drawPlaces(p, { w, h, pad }, { rows, summary, average, own = false, y0 = 216, foot = 74 }) {
  const images = await Promise.all(rows.map(r => Promise.all([flagImage(r.country_code), own ? null : loadImage(providerLogoUrl(summary, r.provider, ''))])));
  const step = Math.min(58, (h - foot - y0) / Math.max(1, rows.length)), right = w - 2 * pad, at = own ? { validators: 466, risk: 640, offline: 806, never: 950, xshin: right } : { risk: 690, offline: 836, never: 964, xshin: right };
  const head = (t, x, align = 'right') => p.text(t, pad + x, y0 - 22, { size: 15, weight: 500, face: 'mono', fill: 'text-muted', align });
  head('PLACE', 0, 'left');
  if (own) head('VALIDATORS', at.validators); else head('PROVIDER', 330, 'left');
  head('SHARED RISK', at.risk); head('OFFLINE, 90 D', at.offline); head('NEVER DOWN', at.never); head('XSHIN SCORE', at.xshin);
  rows.forEach((r, i) => {
    const mid = y0 + step * (i + 0.5), base = mid + 8, [flag, logo] = images[i], new_ = r.watched ? 0 : 1;
    const num = (t, x, fill = 'text-primary') => p.text(t, pad + x, base, { size: 21, weight: 600, face: 'mono', align: 'right', fill });
    p.line([[pad, mid - step / 2], [w - pad, mid - step / 2]], 1, 'border');
    p.round(flag, pad, mid - 15, 30, r.country_code[0]);
    p.text(r.city || countryName(r.country_code), pad + 42, base, { size: 23, weight: 500, max: own ? 300 : 270 });
    if (own) num(fmt(r.validators), at.validators);
    else { p.round(logo, pad + 330, mid - 15, 30, r.provider[0]); p.text(r.provider, pad + 372, base, { size: 21, fill: 'text-secondary', max: 200 }); }
    num(r.shared_fate_pct == null ? 'new' : riskText(r.shared_fate_pct), at.risk, r.shared_fate_pct == null ? 'text-muted' : average != null && r.shared_fate_pct < average ? 'status-good' : 'status-warning');
    num(r.offline_90d_min == null ? 'new' : duration(r.offline_90d_min), at.offline, r.offline_90d_min == null ? 'text-muted' : r.offline_90d_min <= STEADY ? 'status-good' : 'text-primary');
    num(new_ ? 'new' : `${r.never_offline_90d} of ${r.watched}`, at.never, new_ ? 'text-muted' : 'text-primary');
    num(r.pools.xshin == null ? '-' : `${(100 * r.pools.xshin).toFixed(1)}%`, at.xshin, r.pools.xshin == null ? 'text-muted' : r.pools.cutoff != null && r.pools.xshin >= r.pools.cutoff ? 'status-good' : 'text-primary');
  });
}

/**
 * A provider as a picture for openShare(): its largest places and how many of its validators
 * have a place in every performance pool. entry comes from providers.js, records are all
 * validators of the cluster.
 */
export function providerPicture({ entry, records, data, summary, cluster }) {
  const mine = joinPlaces(data, records, summary).filter(r => r.provider === entry.provider).sort((a, b) => b.validators - a.validators || b.stake_pct - a.stake_pct), rows = mine.slice(0, 5), own = mine.length ? records.filter(r => (r.geolocation?.provider || r.geolocation?.asn_name) === entry.provider) : [];
  const average = summary?.metrics?.validators?.decentralization?.shared_fate?.pct ?? null, events = eventsOf(data, entry.provider).length, one = mine.length === 1 ? mine[0] : null;
  const where = one ? `in ${one.city}${countryName(one.country_code) === one.city ? '' : `, ${countryName(one.country_code)}`}` : `in ${plural(entry.cities.length, 'city', 'cities')} of ${plural(entry.countries.length, 'country', 'countries')}`, n = plural(entry.count, 'validator');
  const pools = POOLS.map(p => [p, own.filter(r => inPool(r, p.key)).length]);
  return {
    name: entry.provider, face: entry.logo, subtitle: `${n} ${where}, ${share(entry.stake_pct)} of all stake`, file: `sonda-${entry.provider.normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'provider'}`,
    footer: `${mine.length > rows.length ? `The first ${rows.length} of ${mine.length} places. ` : ''}Never down: in 90 days, of validators watched for a month or longer`,
    text: `${entry.provider} hosts ${n} of Solana ${where}, ${share(entry.stake_pct)} of all stake`,
    url: `https://sonda.network/datacenter/?provider=${encodeURIComponent(entry.slug || '')}&cluster=${cluster}`,
    async draw(p, pic) {
      const { w, h, pad } = pic, y = h - 100, label = (t, x) => p.text(t, x, y - 42, { size: 15, weight: 500, face: 'mono', fill: 'text-muted' });
      await drawPlaces(p, pic, { rows, summary, average, own: true, y0: 220, foot: 176 });
      label('PLACES IN PERFORMANCE POOLS', pad);
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', logos = await Promise.all(pools.map(([q]) => loadImage(`/pools/${q.wide ? `jito-${theme}.png` : q.logo}`)));
      let x = pad;
      pools.forEach(([q, count], i) => {
        const logo = logos[i], fill = count ? 'text-primary' : 'text-muted', number = (at, up) => p.text(fmt(count), at, y - up, { size: 26, weight: 700, face: 'display', fill });
        if (logo && q.wide) { const wide = (26 * logo.width) / logo.height; p.ctx.drawImage(logo, x, y - 19, wide, 26); x += wide + 13; x += number(x, -4) + 34; return; }
        if (q.bare && logo) p.ctx.drawImage(logo, x + 1, y - 22, 36, 36); else p.round(logo, x, y - 23, 38, q.name[0]);
        x += 48 + Math.max(number(x + 48, 3), p.text(q.name, x + 48, y + 16, { size: 15, fill: 'text-secondary' })) + 28;
      });
      label('WENT DARK TOGETHER', w - pad - 250);
      const used = p.text(events ? fmt(events) : 'Never', w - pad - 250, y, { size: 27, weight: 700, face: 'display', fill: events ? 'status-warning' : 'status-good' });
      p.text(`${events ? `time${events === 1 ? '' : 's'} ` : ''}since May 2026`, w - pad - 250 + used + 11, y - 1, { size: 20, fill: 'text-secondary' });
    },
  };
}
