/**
 * Places of validators that somebody else has measured by ping too, compared with ours by hand.
 * "The same place" = the same country and no more than 60 km apart. In the words of
 * /validator-location/ and in the methodology; the date says when it was counted.
 */
export const COMPARED = { day: '2026-12-26', name: 'vx.tools', url: 'https://vx.tools', both: 581, same: 553 };
/** What it says, in plain words. */
export const comparedText = (c = COMPARED, date = '26 December 2026') => `On ${date} we compared the ${c.both} validators that both had measured: ${c.same} are in the same place, and for the other ${c.both - c.same} the probe of SONDA was closer.`;

/** The same with the places that the Solana Foundation counts by, from validators.app: its members of one epoch, compared by hand. */
export const FOUNDATION_LIST = { epoch: 1123, both: 335, network: 334, city: 328 };
export const foundationText = (f = FOUNDATION_LIST) => `The Solana Foundation has a list of its own for its program, with places from validators.app. In epoch ${f.epoch} it named the same network for ${f.network} of ${f.both} validators, and for ${f.city} of these the same city. For five of the other six SONDA has proven the city by ping.`;
