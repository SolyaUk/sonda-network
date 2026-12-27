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
  ['nothing about this leader', 'Your side reaches it, or gossip has no address of it. Ask its operator to look for "Admitted connection from" and your identity in the log there.'],
];
/** Which of these lines a quiet log leaves out. */
export const LEVEL = 'The lines with "closed by peer" are of the level "info": a node that is set to log only warnings does not write them.';
export const FIREDANCER = 'Firedancer writes "banning peer" and an identity when it refuses somebody. About a peer that it cannot reach it says nothing.';
/** What to do, in this order. */
export const CHECKS = [
  ['Is the other address blocked?', 'Look at both firewalls for the address, its provider and its country. A validator needs its ports open to everybody, in both directions.'],
  ['Do both stand in one datacenter?', 'Ask the provider if its servers may reach each other at their public addresses.'],
  ['Is one of them on DoubleZero?', 'Check that the routes are there.'],
  ['Nothing found?', 'Restart at the same address. In October 2026 operators saw a restart clear such pairs within 15 minutes.'],
];
export const BOTH = 'The chain does not say who of the two has to change something, so write to the other operator too.';
