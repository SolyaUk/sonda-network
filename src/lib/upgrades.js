/**
 * What comes next on Solana: the queue of features, how much of the stake is ready for each and
 * who has to update. From metrics.upgrades of network_summary.json, `upgrades` on the record of
 * a validator and epochs/mainnet-beta/releases.json. Only strings and numbers here, so that the
 * function of Cloudflare Pages can use it too.
 *
 * A validator is ready when its software knows the feature and is not older than the version
 * that the queue of the Agave team asks for. The official titles are written for developers;
 * PLAIN says the same in other words, checked against the text of every proposal.
 */
import { order } from './plain.js';

/** So much of the stake was ready for nearly every feature on the day that it went live on mainnet. */
export const USUAL = 95;
const BYTES = 293;   // of a token account: 165 of its own and 128 that are counted for any account
const tokenAccount = (perByte) => `${((BYTES * perByte) / 1e9).toFixed(5)} SOL`;
const perByte = (f) => +(f?.title?.match(/lamports per byte to (\d+)$/)?.[1] || 0);

const PLAIN = {
  '0123': ['Validators can share block rewards with stakers', 'The network itself will pay out the part that a validator gives, after every epoch.'],
  '0268': ['Programs can call one another deeper', 'Up to eight levels instead of four.'],
  '0290': ['A sender who cannot pay no longer spoils a whole block', 'Today it makes the block invalid. Later only that transaction is skipped.'],
  '0317': ['Blocks travel in sets of the same size', 'Always 32 pieces with data and 32 more to restore what gets lost.'],
  '0326': ['No pause between two leaders', 'The next leader can start its block before it is sure about the last one of the leader before it.'],
  '0433': ['An update of a program sets its size by itself', 'A program that gets smaller returns the SOL that it no longer has to lock.'],
  '0438': ['A way back to the old price of storage', 'To be used only if the data on Solana grow too fast.'],
  '0449': ['Programs read their input faster', 'They get the addresses of accounts ready and do not have to search for them.'],
  '0460': ['Cleaner rules for the memory of programs', 'Fewer traps for those who write programs.'],
  '0500': ['No new programs in the three oldest formats', 'Programs that already run in them go on working.'],
  '0504': ['Stricter checks of the pieces that blocks travel in', 'Agave and Firedancer will refuse the same malformed pieces of a block.'],
  '0512': ['Programs can compute SHA-512 hashes', 'The hash that ordinary Solana signatures are built on.'],
  '0529': ['Cheaper math with big numbers', 'For programs that check RSA signatures and some zero-knowledge proofs.'],
  '0550': ['Inflation falls twice as fast', 'By 30% a year instead of 15%, down to the same floor of 1.5%.'],
  '0565': ['Programs can check passkey signatures themselves', 'Math on the curve that passkeys, phones and security keys use.'],
  '0567': ['Opening a token account takes less computation', 'A faster program takes over. Nearly a third of transactions use it.'],
  '0582': ['Transactions with too many steps fail sooner', 'That leaves more room in blocks for the others.'],
  '0596': ['A transaction can use up to 96 accounts', 'Instead of 64, so one swap can go through more pools.'],
  '0599': ['Stakes that do not work are left out when rewards are paid', 'Less to count at the start of an epoch.'],
  '0607': ['Exact math for inflation', 'Whole numbers instead of fractions: every client gets the same result.'],
  '0648': ['Programs are deployed with fewer transactions', 'Each transaction can carry a larger part of the program.'],
  '0670': ['Programs call one another with less memory', 'A new and simpler function for such calls.'],
  '0674': ['Validators write their location on chain', 'Each one states where it stands. The network does not check that it is true.'],
  '0675': ['Leaders follow one another by distance', 'So that a block has a shorter way from one leader to the next.'],
  '0683': ['Programs find their input at once', 'They get its length and place ready.'],
  '0684': ['SOL sent ahead to the address of a program no longer blocks it', 'Now such a program cannot be deployed there.'],
  '0685': ['An old way to enlarge a program goes away', 'An update of a program sets its size by itself now.'],
  '0688': ['New programs are checked by the rules of today', 'And not of the next slot, which makes clients simpler.'],
  '0690': ['Safer updates of the programs built into Solana', 'The network checks that the new code is the one that was agreed on.'],
  '0698': ['Blocks can hold up to twice as much computation', 'From 50 to 100 million units, in five steps.'],
  '0706': ['Programs that call unknown functions cannot be deployed', 'A check that was lost with a new format comes back.'],
  '0743': ['A transaction can use up to 128 accounts', 'The step after 96.'],
};
const BY_ID = {
  CR3dVN2Yoo95Y96kLSTaziWDAQT2MNEpiWh5cqVq2pNE: ['Programs work with account data without copies', 'Large accounts cost less to use.'],
  '8whkDenELnfwYLirBc4Wb4H2Z1z5K7tiykpdxJS7cWg1': ['Every program counts for a minimum size when it is loaded', 'A rule for the limit on data that a transaction may load.'],
};

/** Lamports per byte that an account locks now: the last step of SIMD-0437 that is on, or what it was before them. */
export const storagePrice = (u) => perByte((u?.opened || []).find(f => perByte(f))) || 6960;

/** [name in plain words, what it means]; the official title for a feature that is not described above. */
export function plainOf(f, u) {
  const simd = f.simds?.[0], step = simd === '0437' ? perByte(f) : 0;
  if (step) {
    const was = storagePrice(u);
    return step < was ? ['Keeping data on Solana gets cheaper', `A token account will lock ${tokenAccount(step)} instead of ${tokenAccount(was)}.`] : ['Keeping data on Solana got cheaper', `A token account locks ${tokenAccount(step)}.`];
  }
  return PLAIN[simd] || BY_ID[f.id] || [f.title.replace(/^./, c => c.toUpperCase()), ''];
}
export const tokenAccountText = tokenAccount;
/** Every step of the price of storage, the oldest first: [{ sol, date, state: 'was' | 'now' | 'next' | 'later' }]; date is when it began. */
export function priceSteps(u, releases) {
  const on = (releases?.opened || []).filter(perByte).map(f => ({ n: perByte(f), date: f.date })).sort((a, b) => order(a.date, b.date)), now = storagePrice(u);
  if (on[on.length - 1]?.n !== now) return [];
  const ahead = (list, state) => (list || []).filter(f => perByte(f) && f.simds?.[0] === '0437').map(f => ({ n: perByte(f), date: null, state }));
  return [{ n: 6960, date: null, state: 'was' }, ...on.map(x => ({ ...x, state: x.n === now ? 'now' : 'was' })), ...ahead(u.queue, 'next'), ...ahead(u.later, 'later')].map(({ n, date, state }) => ({ sol: (BYTES * n) / 1e9, text: tokenAccount(n), date, state }));
}
/** "SIMD-0550", '' for a feature without a proposal. */
/** What is in the software already and not in the queue yet: one row for each proposal, the most ready first. */
export function aheadOf(u) {
  const by = new Map();
  for (const f of u?.later || []) { const k = f.simds?.[0] || f.id, had = by.get(k); if (!had) by.set(k, { ...f, n: 1 }); else { had.n++; had.ready_stake_pct = Math.max(had.ready_stake_pct, f.ready_stake_pct); } }
  return [...by.values()].sort((a, b) => b.ready_stake_pct - a.ready_stake_pct);
}
export const simdText = (f) => (f.simds?.length ? f.simds.map(n => `SIMD-${n}`).join(', ') : '');
// names of the files in the repository of proposals; for one that is not here the search of that repository opens
const FILES = {
  '0123': 'block-revenue-distribution', '0268': 'raise-cpi-nesting-limit', '0290': 'relax-fee-payer-constraint', '0317': 'enforce-32-data-shreds', '0326': 'alpenglow',
  '0433': 'loader-v3-set-program-data-to-elf-length', '0438': 'rent-increase-safeguard', '0449': 'direct-account-pointers-in-program-input', '0460': 'virtual-address-space-adjustments',
  '0500': 'disable-deployment-of-sbpf-v0-v1-v2', '0504': 'stricter-shred-validation', '0512': 'sha512-syscall', '0529': 'big-integer-modexp-syscall', '0550': 'double-disinflation',
  '0565': 'secp256r1-syscalls', '0567': 'cu-optimized-ata-program', '0582': 'instruction-cpi-limit', '0596': 'increase-txv1-account-lock-limit-to-96', '0599': 'rm-inactive-stakes-from-per',
  '0607': 'remove-runtime-float-ops', '0648': 'loaderv3-unbounded-instruction-data', '0670': 'abiv1-invoke-signed-v2', '0674': 'validator-location-registration',
  '0683': 'input-metadata-vm-registers-r3-r5', '0684': 'loader-v3-allow-prefunded-programdata', '0685': 'loader-v3-remove-extend-program', '0688': 'single-program-runtime-environment',
  '0690': 'hash-validation-in-program-upgrades', '0698': 'raise-block-limits-to-100M', '0706': 'reject-invalid-syscalls', '0743': 'increase-txv1-account-lock-limit-to-128',
  '0742': 'increase-txv1-size-limit', '0759': 'typed-transaction-signers', '0772': 'post-quantum-consensus-safety',
};
const REPO = 'https://github.com/solana-foundation/solana-improvement-documents';
/** Where a proposal can be read: "0550" or "SIMD-0550". */
export const proposalLink = (simd) => { const n = simd.replace('SIMD-', ''); return FILES[n] ? `${REPO}/blob/main/proposals/${n}-${FILES[n]}.md` : `${REPO}/issues?q=SIMD-${n}`; };
export const simdLink = (f) => (f.simds?.length ? proposalLink(f.simds[0]) : '');

/** The feature of a proposal in the queue or among those that are on; {feature, state: 'queue' | 'later' | 'on'}. */
export function findFeature(u, simd) {
  for (const [state, list] of [['queue', u?.queue], ['on', u?.opened], ['later', u?.later]]) { const f = (list || []).find(x => x.simds?.[0] === simd); if (f) return { feature: f, state }; }
  return null;
}
/** Where a feature of the queue is on: they go to testnet first, then to devnet, then to mainnet. */
export const STEPS = ['testnet', 'devnet', 'mainnet'];
export function stepsOf(f, on = false) {
  const at = on ? 3 : Math.max(0, STEPS.indexOf(String(f.next || 'testnet').replace('mainnet-beta', 'mainnet')));
  return STEPS.map((name, i) => ({ name, state: i < at ? 'on' : i === at ? (f.waits ? 'waits' : 'next') : 'later' }));
}

// ---------- versions ----------
/** "26.11.5" and "4.5.0-rc.1" as numbers; null for what is not a version of either line. Firedancer counts by year and month. */
export function versionOf(text) {
  const m = String(text || '').match(/^(\d+)\.(\d+)\.(\d+)(-.+)?$/);
  return m && +m[1] ? { family: +m[1] >= 20 ? 'firedancer' : 'agave', line: `${m[1]}.${m[2]}`, n: +m[1] * 1e6 + +m[2] * 1e3 + +m[3] - (m[4] ? 0.5 : 0) } : null;
}
export const FAMILY = { agave: 'Agave', firedancer: 'Firedancer' };
/** Versions older than the feature asks for: [{family, line, needs, stake_pct, validators}], the most stake first. byVersion: cluster_health.stake_by_version. */
export function behind(byVersion, f) {
  const lines = new Map();
  let all = 0;
  for (const x of Object.values(byVersion || {})) all += (x.currentActiveStake || 0) + (x.delinquentActiveStake || 0);
  for (const [text, x] of Object.entries(byVersion || {})) {
    const v = versionOf(text), needs = v && f.min?.[v.family], least = versionOf(needs);
    if (!least || v.n >= least.n) continue;
    const key = `${v.family} ${v.line}`, had = lines.get(key) || { family: v.family, line: v.line, needs, stake_pct: 0, validators: 0 };
    had.stake_pct += all ? (100 * ((x.currentActiveStake || 0) + (x.delinquentActiveStake || 0))) / all : 0;
    had.validators += (x.currentValidators || 0) + (x.delinquentValidators || 0);
    lines.set(key, had);
  }
  return [...lines.values()].sort((a, b) => b.stake_pct - a.stake_pct);
}

// ---------- one validator ----------
/** What a validator has to do for the features of the queue: { ready, of, misses: [feature], needs: '26.12.1', family } or null when its software is not known. */
export function readinessOf(r, u) {
  const own = r?.upgrades;
  if (!own || !u?.queue?.length) return null;
  const misses = u.queue.filter(f => own.misses?.includes(f.id)), v = versionOf(r.version), needs = v ? misses.map(f => f.min?.[v.family]).filter(Boolean).sort((a, b) => (versionOf(b)?.n || 0) - (versionOf(a)?.n || 0))[0] || null : null;
  return { ready: own.ready, of: own.of, misses, needs, family: v?.family || null, below: !!own.below_floor };
}

// ---------- inflation ----------
/** Figures of the Solana Foundation (solana.com/upgrades/faster-sol-disinflation): the rate at epoch 1109, the yearly cut before and after SIMD-0550, the floor. */
export const INFLATION = { rate: 3.52, at: '2026-12-08', was: 15, next: 30, floor: 1.5, simd: '0550', math: '0607', source: 'https://solana.com/upgrades/faster-sol-disinflation' };
const YEAR = 365.25 * 86400000;
/** Inflation, % a year, at the time t; from: when the faster cut begins, null for the old schedule. */
export function inflationAt(t, from = null) {
  const start = Date.parse(INFLATION.at), k = (cut, years) => (1 - cut / 100) ** Math.max(0, years), old = from == null ? t : Math.min(t, from);
  const rate = INFLATION.rate * k(INFLATION.was, (old - start) / YEAR) * (from != null && t > from ? k(INFLATION.next, (t - from) / YEAR) : 1);
  return Math.max(INFLATION.floor, rate);
}
/** Years from t until inflation is at its floor, with the cut of so many percent a year. */
export const yearsToFloor = (rate, cut) => (rate <= INFLATION.floor ? 0 : Math.log(INFLATION.floor / rate) / Math.log(1 - cut / 100));
