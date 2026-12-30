/**
 * What moved in and out over some epochs, as two bars of one scale under what is left between them: a card of /week and of /unstake.
 * sum: { epochs, coming, leaving } of stake-flow.js; when: the words next to the difference.
 */
import { solShort } from './cards.js';
import { icon } from './icons.js';

export const signedSol = (v) => `${v < 0 ? '-' : '+'}${solShort(Math.abs(v))} SOL`;
export function movedHtml(sum, when) {
  const top = Math.max(sum.coming, sum.leaving, 1), row = (kind, text, v) => `<li class="is-${kind}">${icon(kind, 20)}<span>${text}</span><i aria-hidden="true"><b style="width:${((100 * v) / top).toFixed(1)}%"></b></i><strong>${solShort(v)} SOL</strong></li>`;
  return `<p class="mf-net"><b>${signedSol(sum.coming - sum.leaving)}</b><span>${when}</span></p><ul class="mf-rows">${row('in', 'moved in', sum.coming)}${row('out', 'moved out', sum.leaving)}</ul>`;
}
