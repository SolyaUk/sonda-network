/**
 * Is a high payout of a validator without fees a quality or luck? Everybody who took nothing, neither of the rewards nor of MEV, and voted in
 * every epoch of both halves (164 to 188 of them) was put in the order of what it paid, and then we looked what the same ones paid next.
 * [in these epochs, in as many after them], percent a year, the mean over all windows. Those that share the fees of their blocks with their
 * stakers are left out: they do pay more. Counted on 1 January 2027 from the open data of Trillium (delegator_total_apy), epochs 1084 to 1129.
 */
export const LUCK = {
  from: '12 November', to: '31 December 2026', group: 15, source: 'https://trillium.so',
  rounds: [
    { name: 'One epoch, then the next', now: 'in one epoch', next: 'in the next', windows: 45, most: [6.75, 5.17], all: [5.16, 5.17], least: [4.1, 5.21] },
    { name: 'Ten epochs, then ten more', now: 'in ten epochs', next: 'in the next ten', windows: 27, most: [5.68, 5.23], all: [5.16, 5.2], least: [4.8, 5.23] },
  ],
};
