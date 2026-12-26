/**
 * Places of validators that somebody else has measured by ping too, compared with ours by hand.
 * "The same place" = the same country and no more than 60 km apart. In the words of
 * /validator-location/ and in the methodology; the date says when it was counted.
 */
export const COMPARED = { day: '2026-12-26', name: 'vx.tools', url: 'https://vx.tools', both: 581, same: 553 };
/** What it says, in plain words. */
export const comparedText = (c = COMPARED, date = '26 December 2026') => `On ${date} we compared the ${c.both} validators that both had measured: ${c.same} are in the same place, and for the other ${c.both - c.same} the probe of SONDA was closer.`;
