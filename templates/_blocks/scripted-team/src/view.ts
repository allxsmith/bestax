/**
 * What a page shows at one moment of a visit, worked out from the script, what
 * visitors did and the time. Nothing here keeps state or reads a clock, so the
 * same visit always comes out the same.
 */
import { answersTo, type VisitorPost } from './answers';
import { callPeople, type ChosenPart } from './call';
import { knockChanges, knocksAt, planKnocks, type KnockPlan } from './knocks';
import { keptIn } from './kept';
import { callHearing } from './speech';
import type {
  CallPart,
  CallScript,
  KnockAnswer,
  KnockAsk,
  MadeChannel,
  PresenceState,
  TeamDecision,
  TeamMessage,
  TeamPresence,
  TeamScript,
  TeamView,
} from './types';

/**
 * Something a visitor changes: a hand in a call or a reaction, on or off, the
 * words of a message of theirs, their part in a call, a knock, what was
 * decided, or something the app keeps. Windows agree on the change with the highest `rev`.
 */
export interface VisitorMark {
  key: string;
  who: string;
  isOn: boolean;
  /** Set for a reaction. A mark with none of these is a hand in the script's call. */
  reaction?: { message: string; emoji: string };
  /** Set for new words in a message. */
  edit?: { message: string; text: string };
  /** Set for a hand in another call, by that call's id. */
  hand?: string;
  /** When the hand first went up, whatever it did since. */
  firstAt?: number;
  /** Set for how they are in a call. One who left has no part. */
  part?: { call: string; part: CallPart | null };
  /** Set for a knock on someone's door. */
  knock?: KnockAsk & { id: string };
  /** Set for what was done about a knock. */
  door?: { knock: string; does: KnockAnswer | 'stop' | 'hold' | 'release' };
  /** Set for something confirmed or declined. Off again, it's undecided. */
  decision?: Pick<TeamDecision, 'id' | 'state' | 'owner'>;
  /** Set for something the app keeps, whatever that is. */
  kept?: { key: string; value: unknown };
  /** Milliseconds into the visit. */
  at: number;
  rev: number;
  /** Where it comes among what was done at the same moment, as while paused. */
  nth?: number;
  /** The window that made it. */
  by: string;
}

/** Everything the script and the posts will do. Times are ms into the visit. */
export interface Timeline {
  messages: Omit<TeamMessage, 'reactions'>[];
  typing: {
    who: string;
    channel: string;
    from: number;
    to: number;
    /** What they type, by its id, where not everyone may know of it. */
    message?: string;
  }[];
  reactions: { message: string; who: string; emoji: string; at: number }[];
  presence: { who: string; at: number; state: PresenceState; now: string }[];
  /** Every call, with what visitors did in it. The script's `call` is first. */
  calls: CallScript[];
  knocks: KnockPlan;
  /** The call each message that only its readers see belongs to, by the message's id. */
  kept: Map<string, string>;
  /** Each moment at which something above changes, in order. */
  changes: number[];
}

export function timelineOf(
  script: TeamScript,
  posts: readonly VisitorPost[],
  marks: readonly VisitorMark[] = [],
  made: readonly MadeChannel[] = []
): Timeline {
  const { start } = script;
  const hands = marks.flatMap(({ who, hand, firstAt }) =>
    firstAt === undefined
      ? []
      : [{ call: hand ?? script.call.id, who, at: firstAt }]
  );
  const kept = keptIn(script, marks);
  const main = callHearing(script, script.call, posts, hands, kept);
  const added = script.rules?.adds?.(kept, main.call) ?? {};
  /** How much longer it runs than written, in seconds. */
  const over = main.call.ends - script.call.ends;
  const timeline: Timeline = {
    messages: [],
    typing: [],
    reactions: [],
    presence: [],
    calls: [],
    knocks: { knocks: [], calls: [], messages: [] },
    kept: new Map(),
    changes: [],
  };
  const { messages, typing, reactions, presence } = timeline;
  for (const { reactions: given = [], ...message } of [
    ...script.earlier,
    ...(added.messages ?? []),
  ]) {
    messages.push(message);
    const at = message.at - start;
    for (const { emoji, who } of given)
      who.forEach(id =>
        reactions.push({ message: message.id, who: id, emoji, at })
      );
  }
  for (const beat of script.beats) {
    const waits = beat.kind !== 'presence' && beat.afterCall;
    const at = (beat.at + (waits ? over : 0)) * 1000;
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
  presence.sort((a, b) => a.at - b.at);
  const heard = [main];
  // One question has one answer, so a call hears what none before it answered.
  const hear = (call: CallScript) => {
    const left = posts.filter(
      ({ id }) => !heard.some(({ answered }) => answered.has(id))
    );
    const next = callHearing(script, call, left, hands, kept);
    heard.push(next);
    return next.call;
  };
  const written = [...(script.calls ?? []), ...(added.calls ?? [])].map(call =>
    call.afterCall ? { ...call, openedAt: call.openedAt + over * 1000 } : call
  );
  const knocks = planKnocks(script, main.call, written, presence, marks, hear);
  timeline.knocks = knocks;
  const calls = heard.map(({ call }) => call);
  timeline.calls = calls;
  for (const { typingFrom, at, channel, who, ...message } of knocks.messages) {
    messages.push({ ...message, channel, who, at: start + at });
    typing.push({ who, channel, from: typingFrom, to: at });
  }
  // What was said in a call is a line of it.
  const typed = posts.filter(
    ({ id }) => !heard.some(({ said }) => said.has(id))
  );
  for (const {
    id,
    channel,
    who,
    at,
    text,
    thread,
    attachments,
    quotes,
  } of typed)
    messages.push({
      id,
      channel,
      who,
      at: start + at,
      text,
      thread,
      attachments,
      quotes,
    });
  // What was typed in a call, or said too late to be a line of it.
  const typedIn = new Map(
    typed.map(post => [
      post.id,
      calls.find(({ id }) => id === (post.call ?? post.sayIn)),
    ])
  );
  // Nobody outside a private call could answer what was typed in it.
  const unanswered = typed.filter(
    post =>
      !heard.some(({ answered }) => answered.has(post.id)) &&
      !(post.call && typedIn.get(post.id)?.isPrivate)
  );
  for (const answer of answersTo(script, unanswered, made)) {
    const { id, channel, who, at, text, thread, quotes, react, typingFrom } =
      answer;
    messages.push({ id, channel, who, at: start + at, text, thread, quotes });
    // The typing line is the channel's, and an answer in a thread isn't there.
    if (!thread)
      typing.push({ who, channel, from: typingFrom, to: at, message: id });
    const asked = typedIn.get(id.replace(/-answer$/, ''));
    if (asked) timeline.kept.set(id, asked.id);
    if (react) reactions.push({ message: id, ...react });
  }
  for (const message of messages) {
    if (message.thread) continue;
    // What was answered out loud is in the call that answered it.
    const answeredIn = heard.find(({ answered }) => answered.has(message.id));
    const isDuring = ({ channel, openedAt, ends }: CallScript) =>
      channel === message.channel &&
      message.at >= openedAt &&
      message.at < openedAt + ends * 1000;
    const own = typedIn.get(message.id);
    const call =
      answeredIn?.call ??
      (own && isDuring(own)
        ? own
        : // What is typed beside a private call isn't in it.
          calls.findLast(one => !one.isPrivate && isDuring(one)));
    message.call = call?.id;
    if (call?.id === script.call.id) message.duringCall = true;
  }
  // Apart from `kept` above, which is what the app keeps.
  const held = timeline.kept;
  for (const { id, quotes } of messages) {
    const call =
      typedIn.get(id) ??
      calls.find(({ lines }) => lines.some(line => line.id === quotes));
    if (call) held.set(id, call.id);
  }
  // The replies to a message are as private as it is.
  for (const { id, thread } of messages) {
    const call = thread === undefined ? undefined : held.get(thread);
    if (call) held.set(id, call);
  }
  // A stable sort, so messages of one moment keep the order they came in.
  messages.sort((a, b) => a.at - b.at);
  reactions.sort((a, b) => a.at - b.at);
  timeline.changes = [
    ...messages.map(({ at }) => at - start),
    ...typing.flatMap(({ from, to }) => [from, to]),
    ...reactions.map(({ at }) => at),
    ...presence.map(({ at }) => at),
    ...knockChanges(knocks),
    ...calls.flatMap(({ openedAt, ends, moves }) =>
      [0, ...moves.map(({ at }) => at), ends].map(
        at => openedAt - start + at * 1000
      )
    ),
  ].sort((a, b) => a - b);
  return timeline;
}

/** What is so right now beside the timeline: the visitors, and the pause. */
export interface Around {
  /** Whose window this is. */
  me: string;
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

/** How visitors chose to be in a call. A guest takes their part with them. */
export const partsIn = (
  script: TeamScript,
  call: string,
  marks: readonly VisitorMark[],
  guests: readonly string[]
): ChosenPart[] =>
  marks.flatMap(({ who, part }) =>
    part?.call === call &&
    (guests.includes(who) ||
      !script.people.some(({ id, isGuest }) => id === who && isGuest))
      ? [{ who, part: part.part }]
      : []
  );

/** Who a guest's window puts in a call unasked: the script's own. */
export const guestsIn = (
  script: TeamScript,
  call: string,
  guests: readonly string[]
) => (call === script.call.id ? guests : []);

/** Everyone who was in a call by `seconds` into it. */
export const membersOf = (
  { moves }: CallScript,
  seconds: number,
  parts: readonly ChosenPart[]
) => {
  const joined = moves.filter(one => one.part && one.at <= seconds);
  return [...new Set([...joined, ...parts].map(({ who }) => who))];
};

/** Whether someone can read a call. A guest reads only those they were asked into. */
export const readsCall = (
  script: TeamScript,
  { id, isPrivate }: CallScript,
  members: readonly string[],
  me: string
) => {
  const isGuest = script.people.some(one => one.id === me && one.isGuest);
  return (
    members.includes(me) ||
    (isGuest ? guestsIn(script, id, [me]).length > 0 : !isPrivate)
  );
};

function peopleAt(
  script: TeamScript,
  timeline: Timeline,
  at: number,
  guests: readonly string[],
  marks: readonly VisitorMark[]
): TeamPresence[] {
  // The one someone talks in comes before one they only follow.
  const inCalls = timeline.calls
    .flatMap(call =>
      callPeople(
        call,
        (script.start + at - call.openedAt) / 1000,
        guestsIn(script, call.id, guests),
        partsIn(script, call.id, marks, guests)
      ).map(person => ({ ...person, call }))
    )
    .sort(
      (a, b) => Number(b.part === 'talking') - Number(a.part === 'talking')
    );
  return script.people
    .filter(person => !person.isGuest || guests.includes(person.id))
    .map(person => {
      const last = timeline.presence.findLast(
        change => change.who === person.id && change.at <= at
      );
      const { state, now } = last ?? person;
      const { part, call } = inCalls.find(({ who }) => who === person.id) ?? {};
      if (!part || !call) return { ...person, state, now };
      return {
        ...person,
        state: part === 'talking' ? 'call' : 'here',
        now: call.isPrivate ? 'In a private call' : IN_CALL[part],
        callPart: part,
      };
    });
}

/**
 * Who is typing, each person once in a channel. Nobody in the script types
 * while the team is paused. A visitor may.
 */
function typingAt(
  typing: Timeline['typing'],
  at: number,
  isPaused: boolean,
  visitors: Around['typing']
): TeamView['typing'] {
  const scripted = isPaused
    ? []
    : typing.filter(({ from, to }) => from <= at && at < to);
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
  { me, isPaused, isShared, made, marks, typing, guests }: Around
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
  const mayRead = new Map(
    timeline.calls.map(call => {
      const parts = partsIn(script, call.id, marks, guests);
      const seconds = (script.start + at - call.openedAt) / 1000;
      const members = membersOf(call, seconds, parts);
      return [call.id, readsCall(script, call, members, me)];
    })
  );
  /** Whether a message is this person's to see. Their own always is. */
  const isOpen = ({ id, who }: { id: string; who: string }) => {
    const call = timeline.kept.get(id);
    return call === undefined || who === me || mayRead.get(call) === true;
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
      .filter(message => message.at <= script.start + at && isOpen(message))
      .map(message => ({
        ...message,
        ...editOf(message),
        reactions: [...(chosen.get(message.id) ?? [])]
          .filter(([, who]) => who.size > 0)
          .map(([emoji, who]) => ({ emoji, who: [...who] })),
      })),
    typing: typingAt(
      timeline.typing.filter(
        ({ who, message }) =>
          message === undefined || isOpen({ id: message, who })
      ),
      at,
      isPaused,
      typing
    ),
    people: peopleAt(script, timeline, at, guests, marks),
    knocks: knocksAt(script, timeline.knocks, me, at),
    decisions: marks.flatMap(({ who, isOn, decision, at: when }) =>
      isOn && decision ? [{ ...decision, who, at: script.start + when }] : []
    ),
    kept: keptIn(script, marks),
  };
}
