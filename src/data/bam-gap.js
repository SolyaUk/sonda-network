/**
 * From 9 January to 9 March 2026 the client of Jito said that it ran BAM even where it did not, so the chain
 * tells only how much stake the two had together (meta.unsure of past.json). Who was connected to a BAM node
 * in each of those epochs was written down by Trillium (CC BY 4.0, trillium.so): with its list the two are
 * apart again. Where Trillium only guessed a connection, a validator counts when it was connected in the epoch
 * before or after. The ends fit what the chain says of the epochs on both sides: 12.4% before, 28.5% after.
 */
export const BAM_GAP = {
  from_epoch: 908,
  stake_pct: [13.45, 13.36, 13.62, 13.88, 15.18, 15.57, 17.95, 17.97, 18.07, 18.6, 18.31, 17.09, 21.28, 21.4, 21.59, 21.8, 25.74, 26.96, 27.14, 27.26, 27.61, 25.75, 25.78, 25.79, 26.43, 27.21, 27.87, 28.02, 28.01, 28.12, 28.66],
  validators: [226, 227, 236, 244, 257, 264, 274, 276, 275, 279, 274, 270, 278, 285, 287, 286, 307, 312, 323, 339, 341, 344, 344, 349, 348, 352, 351, 354, 357, 360, 367],
};
