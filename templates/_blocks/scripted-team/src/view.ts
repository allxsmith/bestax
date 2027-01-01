/**
 * What a page shows at one moment of a visit, worked out from the script, what
 * visitors did and the time. Nothing here keeps state or reads a clock, so the
 * same visit always comes out the same.
 */
import { answersTo, type VisitorPost } from './answers';
import { callPeople } from './call';
import type {
  MadeChannel,
  PresenceState,
  TeamMessage,
  TeamPresence,
  TeamScript,
  TeamView,
} from './types';

/**
 * Something a visitor changes: a hand in the call or a reaction, on or off, or
 * the words of a message of theirs. Windows agree on the change with the
 * highest `rev`.
 */
export interface VisitorMark {
  key: string;
  who: string;
  isOn: boolean;
  /** Set for a reaction. A mark with neither this nor an edit is a raised hand. */
  reaction?: { message: string; emoji: string };
  /** Set for new words in a message. */
  edit?: { message: string; text: string };
  /** Milliseconds into the visit. */
  at: number;
  rev: number;
  /** The window that made it. */
  by: string;
}

/** Everything the script and the posts will do. Times are ms into the visit. */
export interface Timeline {
  messages: Omit<TeamMessage, 'reactions'>[];
  typing: { who: string; channel: string; from: number; to: number }[];
  reactions: { message: string; who: string; emoji: string; at: number }[];
  presence: { who: string; at: number; state: PresenceState; now: string }[];
  /** Each moment at which something above changes, in order. */
  changes: number[];
}

export function timelineOf(
  script: TeamScript,
  posts: readonly VisitorPost[],
  made: readonly MadeChannel[] = []
): Timeline {
  const { start, call } = script;
  const timeline: Timeline = {
    messages: [],
    typing: [],
    reactions: [],
    presence: [],
    changes: [],
  };
  const { messages, typing, reactions, presence } = timeline;
  for (const { reactions: given = [], ...message } of script.earlier) {
    messages.push(message);
    const at = message.at - start;
    for (const { emoji, who } of given)
      who.forEach(id =>
        reactions.push({ message: message.id, who: id, emoji, at })
      );
  }
  for (const beat of script.beats) {
    const at = beat.at * 1000;
    if (beat.kind === 'react') {
      const { message, who, emoji } = beat;
      reactions.push({ message, who, emoji, at });
    } else if (beat.kind === 'presence') {
      const { who, state, now } = beat;
      presence.push({ who, at, state, now });
    } else {
      const { id, channel, who, text, thread, quotes, typing: typed } = beat;
      messages.push({
        id,
        channel,
        who,
        at: start + at,
        text,
        thread,
        quotes,
      });
      if (typed && !thread)
        typing.push({ who, channel, from: at - typed * 1000, to: at });
    }
  }
  for (const { id, channel, who, at, text, thread } of posts)
    messages.push({ id, channel, who, at: start + at, text, thread });
  for (const answer of answersTo(script, posts, made)) {
    const { id, channel, who, at, text, thread, react, typingFrom } = answer;
    messages.push({ id, channel, who, at: start + at, text, thread });
    // The typing line is the channel's, and an answer in a thread isn't there.
    if (!thread) typing.push({ who, channel, from: typingFrom, to: at });
    if (react) reactions.push({ message: id, ...react });
  }
  const opened = call.openedAt - start;
  for (const message of messages) {
    const since = message.at - call.openedAt;
    if (
      message.channel === call.channel &&
      !message.thread &&
      since >= 0 &&
      since < call.ends * 1000
    )
      message.duringCall = true;
  }
  // A stable sort, so messages of one moment keep the order they came in.
  messages.sort((a, b) => a.at - b.at);
  reactions.sort((a, b) => a.at - b.at);
  presence.sort((a, b) => a.at - b.at);
  timeline.changes = [
    ...messages.map(({ at }) => at - start),
    ...typing.flatMap(({ from, to }) => [from, to]),
    ...reactions.map(({ at }) => at),
    ...presence.map(({ at }) => at),
    ...[0, ...call.moves.map(({ at }) => at), call.ends].map(
      at => opened + at * 1000
    ),
  ].sort((a, b) => a - b);
  return timeline;
}

/** What is so right now beside the timeline: the visitors, and the pause. */
export interface Around {
  isPaused: boolean;
  isShared: boolean;
  /** The channels visitors made, in the order they came. */
  made: readonly MadeChannel[];
  marks: readonly VisitorMark[];
  /** Other windows' visitors who are typing. */
  typing: { who: string; channel: string }[];
  /** Guests with a window open. */
  guests: readonly string[];
}

const IN_CALL = {
  talking: 'Talking in the call',
  listening: 'Listening to the call',
  reading: 'Reading the call',
} as const;

function peopleAt(
  script: TeamScript,
  timeline: Timeline,
  at: number,
  guests: readonly string[]
): TeamPresence[] {
  const { call, start } = script;
  const inCall = callPeople(call, (start + at - call.openedAt) / 1000, guests);
  return script.people
    .filter(person => !person.isGuest || guests.includes(person.id))
    .map(person => {
      const last = timeline.presence.findLast(
        change => change.who === person.id && change.at <= at
      );
      const { state, now } = last ?? person;
      const part = inCall.find(({ who }) => who === person.id)?.part;
      if (!part) return { ...person, state, now };
      return {
        ...person,
        state: part === 'talking' ? 'call' : 'here',
        now: IN_CALL[part],
        callPart: part,
      };
    });
}

/**
 * Who is typing, each person once in a channel. Nobody in the script types
 * while the team is paused. A visitor may.
 */
function typingAt(
  timeline: Timeline,
  at: number,
  isPaused: boolean,
  visitors: Around['typing']
): TeamView['typing'] {
  const scripted = isPaused
    ? []
    : timeline.typing.filter(({ from, to }) => from <= at && at < to);
  const all = [...scripted, ...visitors];
  return all
    .filter(
      ({ who, channel }, k) =>
        all.findIndex(one => one.who === who && one.channel === channel) === k
    )
    .map(({ who, channel }) => ({ who, channel }));
}

/** The page `at` milliseconds into the visit. */
export function viewAt(
  script: TeamScript,
  timeline: Timeline,
  at: number,
  { isPaused, isShared, made, marks, typing, guests }: Around
): TeamView {
  const chosen = new Map<string, Map<string, Set<string>>>();
  const reactionsTo = (message: string, emoji: string) => {
    const emojis = chosen.get(message) ?? new Map<string, Set<string>>();
    chosen.set(message, emojis);
    const who = emojis.get(emoji) ?? new Set<string>();
    emojis.set(emoji, who);
    return who;
  };
  for (const { message, who, emoji, at: when } of timeline.reactions)
    if (when <= at) reactionsTo(message, emoji).add(who);
  const edits = new Map<string, string>();
  for (const { who, isOn, reaction, edit } of marks) {
    // An edit is its writer's alone, so the key holds who made it.
    if (edit) edits.set(JSON.stringify([who, edit.message]), edit.text);
    if (!reaction) continue;
    const whoChose = reactionsTo(reaction.message, reaction.emoji);
    if (isOn) whoChose.add(who);
    else whoChose.delete(who);
  }
  const editOf = ({
    id,
    who,
    text,
  }: {
    id: string;
    who: string;
    text: string;
  }) => {
    const edited = edits.get(JSON.stringify([who, id]));
    return edited === undefined || edited === text
      ? {}
      : { text: edited, isEdited: true };
  };
  return {
    isPaused,
    isShared,
    channels: [
      ...script.channels,
      ...made.map(({ id, name, icon, about, members }) => ({
        id,
        name,
        icon,
        about,
        members,
      })),
    ],
    messages: timeline.messages
      .filter(message => message.at <= script.start + at)
      .map(message => ({
        ...message,
        ...editOf(message),
        reactions: [...(chosen.get(message.id) ?? [])]
          .filter(([, who]) => who.size > 0)
          .map(([emoji, who]) => ({ emoji, who: [...who] })),
      })),
    typing: typingAt(timeline, at, isPaused, typing),
    people: peopleAt(script, timeline, at, guests),
  };
}
