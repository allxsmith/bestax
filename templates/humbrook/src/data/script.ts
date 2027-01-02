// Marrowby Cycles as one visitor sees it: the block's script, with the week
// before the visit, a direct message with each teammate, and whoever signed
// in sitting where Casey does.
import {
  marrowby,
  push,
  putIn,
  speakingTime,
  type ScriptedKnock,
  type TeamChannel,
  type TeamScript,
} from '../blocks/scripted-team';
import { DIRECT, DIRECT_REPLIES, directId } from './direct';
import { EARLIER, corrow } from './earlier';
import { BOARD, BOARD_BEATS, BOARD_POSTS, BOARD_REPLIES } from './board';
import { ASKED, ASKED_TOPICS } from './needs';
import { PAST_CALLS } from './pastCalls';
import { rulesFor } from './rules';

/** The seat the visitor takes. */
export const ME = 'casey';
export const SEAT = 'Casey Miller';

/** When the visitor last looked at anything: 12:05 PM on the day. */
export const LAST_LOOK = corrow(12, 12, 5);

/** The channel the app opens on. */
export const FIRST = marrowby.call.channel;

/** Channels the visitor asked not to call for them. */
export const QUIET = ['dealers'];

/** The team, without the guest who's only in the call by invitation. */
export const TEAMMATES = marrowby.people.filter(
  ({ id, isGuest }) => id !== ME && !isGuest
);

const DIRECT_CHANNELS: TeamChannel[] = TEAMMATES.map(person => ({
  id: directId(person.id),
  name: person.name,
  icon: 'user',
  about: person.role,
  members: [ME, person.id],
}));

/** Whether someone you can write to goes by that id. */
export const isTeammate = (id?: string) =>
  TEAMMATES.some(person => person.id === id);

/** Mabry, on the visitor's door a little way into the visit. */
const KNOCKS: ScriptedKnock[] = [
  {
    id: 'teal',
    from: 'mabry',
    to: ME,
    at: 40,
    waits: 60,
    reason: 'Can you check the teal with me?',
    minutes: 3,
    channel: directId('mabry'),
    isPrivate: true,
    writeIn: directId('mabry'),
    says: {
      soon: 'Ten minutes, then. It’ll be drier, which helps.',
      writing:
        'In writing is fine. Under the lamp it’s greener than the chip. Do I go ahead, or wait for daylight?',
      missed:
        'I knocked, but you had your hands full. Under the lamp the teal’s greener than the chip. Do I go ahead, or wait for daylight?',
    },
    lines: [
      'Thanks for picking up. I’ve got the panel in front of me.',
      'Under the lamp it’s greener than the chip. By the window it’s spot on. Which one do I trust?',
    ],
  },
];

/** The replies, with what each person says once they have their answer. */
const withTopics = (replies: TeamScript['replies']) =>
  Object.fromEntries(
    Object.entries(replies).map(([channel, one]) => [
      channel,
      { ...one, topics: [...(ASKED_TOPICS[channel] ?? []), ...one.topics] },
    ])
  );

export function scriptFor(user: { id: string; name: string }): TeamScript {
  const name = user.name.trim() || SEAT;
  const [first] = name.split(/\s+/);
  const naming = <T extends { text: string }>(message: T): T => ({
    ...message,
    text: message.text.replace(/Casey Miller|Casey/g, found =>
      found === SEAT ? name : first
    ),
  });
  const channels = [...marrowby.channels, ...DIRECT_CHANNELS];
  const script: TeamScript = {
    ...marrowby,
    // Windows signed in to one account share a visit.
    id: `humbrook-${user.id}`,
    people: marrowby.people.map(person =>
      person.id === ME ? { ...person, name, first } : person
    ),
    channels,
    calls: [...(marrowby.calls ?? []), ...PAST_CALLS],
    earlier: [
      ...EARLIER,
      ...marrowby.earlier,
      ...DIRECT,
      ...ASKED,
      ...BOARD_POSTS,
    ].map(naming),
    beats: [...marrowby.beats, ...BOARD_BEATS],
    replies: {
      ...withTopics({ ...marrowby.replies, ...DIRECT_REPLIES }),
      [BOARD]: BOARD_REPLIES,
    },
    // In a channel you made, people answer as they do when you write to them.
    anywhere: Object.fromEntries(
      TEAMMATES.map(({ id }) => [id, DIRECT_REPLIES[directId(id)]])
    ),
    knocks: KNOCKS,
  };
  const rules = rulesFor(script, ME, { push, putIn, speakingTime });
  return { ...script, rules };
}
