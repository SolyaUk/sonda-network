/**
 * Cards that may stand on another site as they are: the address of the page and the id of the card ->
 * { name, height at a width of 760, head: the card does not say by itself what it shows, so its name
 * stands over it }. "Embed" in the Share dialog offers them (lib/frame.js), /embed/ shows them all with
 * the pictures that tools/previews/frames.py takes: public/og/frames/<picture>.webp.
 */
export const FRAMES = {
  '/map/#map': { name: 'Solana validators on a map, week by week', height: 660, head: true },
  '/history/#h-trend-card': { name: 'Who holds the stake of Solana, epoch by epoch', height: 910 },
  '/clients/#since': { name: 'Which software runs Solana', height: 615 },
  '/decentralization/#fewer': { name: 'Why most of the validators of Solana are gone', height: 545 },
  '/decentralization/#moved': { name: 'Where the stake of Solana has moved', height: 580 },
  '/decentralization/#middle': { name: 'Where the middle of Solana is', height: 730 },
  '/what-if/#try': { name: 'What if a hosting provider of Solana fails', height: 820, head: true },
  '/outages/#stops': { name: 'Every stop of Solana since the launch', height: 1205 },
  '/outages/#closest': { name: 'How close Solana has come to stopping', height: 575 },
  '/departures/#latitude-sh-2026-12-07': { name: 'When validators left Latitude.sh, minute by minute', height: 1120 },
  '/solana-validators-2026/#who': { name: 'How the validators of Solana changed in 2026', height: 740, head: true },
  '/history/#risk': { name: 'How much of the Solana stake shares one risk', height: 490 },
  '/sfdp/#ready': { name: 'Who of the Solana Foundation Delegation Program has to update', height: 805, head: true },
  '/who-hears-whom/#map': { name: 'Solana validators that do not hear each other', height: 480, head: true },
  '/post-quantum/#ready': { name: 'How ready Solana is for post-quantum signatures', height: 670, head: true },
  '/inflation-cut/#ready': { name: 'How ready Solana is for the inflation cut', height: 530, head: true },
};
/** Name of the picture of a card: map, history-risk, ... */
export const pictureOf = (at) => { const [page, card] = at.split('#'), name = page.replace(/\//g, '') || 'home'; return name === card ? name : `${name}-${card}`; };
