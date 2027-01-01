/** Words of /alerts: what SONDA tells by itself, and where. */
import { comingUp } from '../calendar.js';
import { day, link, NOW, speaker } from './base.js';

export const CHANNEL = 'https://t.me/sonda_network_events';
/** The first question of the page, in the word that operators use. */
export const DELINQUENT = 'Can I get an alert when my validator goes delinquent?';
/** [what happens, telegram, the feed of one validator, a calendar] */
export const MESSAGES = [
  ['A cluster stops making blocks, or starts again', 1, 0, 0],
  ['Mainnet is alive, but every tenth block is missing', 1, 0, 0],
  ['5%, 10%, 20% or 40% of all stake is silent at once', 1, 0, 0],
  ['Several validators of one host go dark together', 1, 1, 0],
  ['Validators leave a host all at once', 1, 0, 0],
  ['An endpoint that validators depend on goes silent', 1, 0, 0],
  ['A new rule of the network goes live', 1, 0, 1],
  ['A new epoch of mainnet begins', 1, 0, 1],
  ["The Foundation's program will soon ask for a newer version", 1, 1, 1],
  ["The Foundation changes a limit of its program, or its new rules begin in two days", 1, 0, 1],
  ['A validator raises its commission by a lot, and you can still leave in time', 1, 1, 0],
  ['A validator moves, stops voting, changes its commission or software', 0, 1, 0],
  ['The Solana Foundation starts or ends its delegation to it', 0, 1, 0],
  ["It misses a rule of the Foundation's program, now or soon", 0, 1, 0],
  ['A leader does not hear its votes', 0, 1, 0],
  ['Its SOL for the epoch ticket runs out', 0, 1, 0],
  ['It makes blocks without an account for tips, so nobody gets any', 0, 1, 0],
  ['It would lose its place in the Jito stake pool', 0, 1, 0],
  ['BAM changes its addresses, and its software would not find the new ones', 0, 1, 1],
  ['Its host announces work in its city', 0, 1, 1],
  ['A release of Agave is due, the Jito stake pool scores validators', 0, 0, 1],
];
const yes = (v) => (v ? 'yes' : '');

function alerts({ summary: s, events, calendar }) {
  const now = Date.parse(s.timestamp), last = events?.items?.[0], next = calendar && comingUp(calendar, now)[0];
  return {
    title: 'Solana validator alerts',
    lead: ['SONDA watches the four clusters of Solana all day and writes by itself when something happens. It is free and needs no account.'],
    asks: [
      [DELINQUENT, [`Yes: let a watchdog of your own wake you. ${link('agave-watchtower', 'https://docs.anza.xyz/operations/best-practices/monitoring')} comes with Agave, writes to Telegram, Discord or Slack, and has to run on another machine than the validator.`, 'SONDA sees a validator from outside, as the network does: its page says within a few minutes that it is offline, but its feed is written once a day, and a disk that fills up SONDA cannot see at all.'], 'enough'],
      ['What has just happened?', [last?.date_published ? `The last message, on [[${day(Date.parse(last.date_published))}]]: ${last.title}.` : '', next ? `The next planned day is [[${day(next.t)}]]: ${next.title}.` : ''].filter(Boolean), 'now'],
      ['How soon will I know?', [`The ${link('Telegram channel', CHANNEL)} writes within a few minutes. It does not write about every blink: an outage at a host has to last three minutes, a halt of a cluster ten. And there are never more than 12 messages a day.`, 'The feed of a validator is written once an epoch, about once a day: read it as its diary, not as an alarm. What its operator should do today stands on the page of the validator and is renewed every five minutes.', 'A calendar knows a date days or weeks ahead, and moves it when it is moved; Google looks for changes about once a day.'], 'soon'],
      ['Does anybody see what I follow?', ['No. A feed or a calendar is a public file, the same for everybody who takes it. The validators that you mark with a star stay in your browser.'], 'private'],
    ].filter(([, a]) => a.length),
    table: { name: 'What SONDA tells you about, and where', columns: [['what', 'What happens'], ['telegram', 'Telegram channel', yes], ['feed', 'Feed of a validator', yes], ['calendar', 'Calendar', yes]], rows: MESSAGES.map(([what, telegram, feed, cal]) => ({ what, telegram: !!telegram, feed: !!feed, calendar: !!cal })) },
  };
}

export const PAGES = {
  '/alerts/': { file: 'alerts', read: { summary: `${NOW}network_summary`, events: '?events', calendar: '?calendar' }, say: alerts },
};
export const wordsOf = speaker(PAGES);
