/**
 * Two servers that do not hear each other: how an operator finds the reason and what to do about it.
 * For the page of a validator, the page of all pairs and the tools for assistants.
 *
 * The lines of the log are those of the code of Agave 4.5.2 (votor-transport/src/client.rs and
 * server.rs): a validator tries to reach every peer once a second. When nobody answers it writes a
 * warning, when the peer refuses it a line of the level info. The ports are those of its documentation.
 * Firedancer 26.12.1 (src/discof/votor/fd_votor_tile.c) writes only about peers that it has banned.
 */
export const DOCS = 'https://docs.anza.xyz/operations/requirements';
/** Every peer that the node cannot reach or that refuses it, the most frequent first. */
export const LOG_ALL = "tail -n 300000 agave-validator.log | grep -oE 'Connection attempt to \\([^)]+\\) (timed out|failed.*)|connection to \\w+ was closed: closed by peer.*' | sort | uniq -c | sort -rn | head -20";
/** What the log says about one peer, by its identity and not by its vote account. */
export const logOf = (identity) => `grep -F ${identity} agave-validator.log | grep -i connection | tail -5`;
export const LOG = [
  ['timed out after 2s', 'Nobody answers at that address: a firewall on one of the two sides, a broken route, or your packets leave from a private address. A validator takes votes only from public ones and drops the rest without a word.'],
  ['InvalidIdentity', 'Another key answers there. The leader has moved or switched to its spare server, and the old address is still in gossip.'],
  ['closed by peer: NOT_ADMITTED', 'The leader does not count your key among the voters of this epoch, for example after a change of identity.'],
  ['closed by peer: BANNED', 'Something from your node did not pass the checks of the leader, a wrong signature for example. Bring the software on your side up to date.'],
  ['nothing about this leader', 'Two cases. Your node may have no address of it: then it never tries and writes nothing. If the full RPC API of your node is on, "solana gossip -ul | grep <identity>" tells: no answer, although others see the leader, means exactly that. Or your side does reach it: then ask its operator to look for "Admitted connection from" and your identity in the log there.'],
];
/** Which of these lines a quiet log leaves out. */
export const LEVEL = 'The lines with "closed by peer" are of the level "info": a node that is set to log only warnings does not write them.';
export const FIREDANCER = 'Firedancer writes "banning peer" and an identity when it refuses somebody. About a peer that it cannot reach it says nothing.';
/**
 * What helps, and how such a trouble began and ended: the leaders that no vote of a validator reached, for the 62 epochs up
 * to 25 December 2026 in the open records of vx.tools, next to the moves, restarts and outages of both servers. One case =
 * a server with all of its pairs that came or went together. Counted by hand on 26 December 2026.
 *   restarts = a new release at the same address, moves = to another server: how many, after how many nothing had changed
 *   began, ended = cases by what could be seen on one of the two servers at that time
 */
export const ENDS = {
  from: '30 October', to: '25 December 2026', name: 'Vortex (vx.tools)', url: 'https://vx.tools',
  restarts: { all: 91, nothing: 68, some: 14, every: 9 }, moves: { all: 317, nothing: 241 },
  began: { all: 145, nothing_seen: 86, moved: 10, offline: 48, restarted: 1 },
  ended: { all: 118, nothing_seen: 57, moved: 43, offline: 12, restarted: 6 },
};
/** Whose side it is: the first thing to find out. Where SONDA has counted it for one validator, that comes instead. */
export const WHOSE = ['Whose side is it?', 'In 9 pairs of 10 one of the two has this trouble with more servers, and SONDA shows with how many. If that is yours, look at home. If it is the other one, write to its operator.'];
/** What to do then, in this order: [question, answer, [text of a link, where to]?]. */
export const CHECKS = [
  ['Is the other address blocked?', 'Look at both firewalls for the address, its provider and its country. A validator needs its ports open to everybody, in both directions.'],
  ['Do both stand in one datacenter?', 'Ask the provider if its servers may reach each other at their public addresses.'],
  ['Is one of them on DoubleZero?', 'Check that the routes are there.'],
  ['Is there no address of it in gossip?', 'Then your node never tries to reach it, and a restart may help. Anza tracks this as a bug.', ['The issue on GitHub', 'https://github.com/anza-xyz/agave/issues/16029']],
];
/** Otherwise a restart helps seldom, and so does another server. */
export const RESTART = ['Does a restart help?', `Seldom. Between ${ENDS.from} and ${ENDS.to}, servers with this trouble were started again with a new release ${ENDS.restarts.all} times: ${ENDS.restarts.nothing} times nothing changed, ${ENDS.restarts.some} times some of the pairs went away, ${ENDS.restarts.every} times all of them. Another server was no better: ${ENDS.moves.nothing} of ${ENDS.moves.all} moves changed nothing.`];
export const BOTH = 'The chain does not prove which of the two has to change something, so write to the other operator too.';
