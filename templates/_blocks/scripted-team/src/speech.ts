/**
 * What visitors change about a call written in advance: a question typed while
 * it's live is answered out loud by someone in it, what a visitor in it says
 * is heard, and a raised hand is called on. The rest of the call waits for
 * each, and nothing already said ever moves.
 */
import { answerFrom, byOrder, isAsked, type VisitorPost } from './answers';
import { callPeople } from './call';
import type {
  CallScript,
  KeptThing,
  SpokenLine,
  TeamAnswer,
  TeamReplies,
  TeamScript,
} from './types';

/** Seconds from the end of one line to the start of one it makes room for. */
const BREATH = 0.8;
/** Seconds someone takes to read a typed question before answering it. */
const READING = 2;

/** How long a line takes to say, in seconds. */
export function speakingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.min(12, Math.max(1.5, 0.6 + words / 2.5));
}

/** Moves everything from `at` on later by `by` seconds, or sooner if that's negative. */
export function push(call: CallScript, at: number, by: number): CallScript {
  const later = (time: number) => (time >= at ? time + by : time);
  const spans = <T extends { from: number; to: number }>(list: T[]) =>
    list.map(one => ({ ...one, from: later(one.from), to: later(one.to) }));
  return {
    ...call,
    lines: call.lines.map(line => (line.isFixed ? line : spans([line])[0])),
    shares: spans(call.shares),
    hands: spans(call.hands),
    soundOnly: spans(call.soundOnly),
    breaks: call.breaks && spans(call.breaks),
    moves: call.moves.map(move => ({ ...move, at: later(move.at) })),
    ends: call.ends + by,
  };
}

/** When a voice can be heard from `wanted` on, once whoever is talking stops and a break is over. */
function whenQuiet(call: CallScript, wanted: number): number {
  let at = wanted;
  for (const line of [...call.lines, ...(call.breaks ?? [])].sort(
    (a, b) => a.from - b.from
  ))
    if (line.from < at + 0.3 && line.to > at - 0.3) at = line.to + 0.3;
  return at;
}

/** Puts a line in at the first quiet moment, and holds back what follows it. */
export function putIn(
  call: CallScript,
  wanted: number,
  line: Pick<SpokenLine, 'id' | 'who' | 'text'>
): { call: CallScript; from: number; to: number } {
  const from = whenQuiet(call, wanted);
  const to = from + speakingTime(line.text);
  const next = Math.min(
    ...call.lines
      .filter(one => one.from >= from && !one.isFixed)
      .map(one => one.from)
  );
  const held = next < to + BREATH ? push(call, from, to + BREATH - next) : call;
  const lines = [
    // A line with a time of its own gives way to one that runs into it.
    ...held.lines.filter(
      one => !one.isFixed || one.from < from || one.from > to
    ),
    { ...line, from, to },
  ];
  return {
    call: {
      ...held,
      lines: lines.sort((a, b) => a.from - b.from),
      // It stays open for the line, when that's the last thing said.
      ends: Math.max(held.ends, to + 1),
    },
    from,
    to,
  };
}

/** What only the people `who` holds would say. */
function saidBy(replies: TeamReplies, who: Set<string>): TeamReplies {
  const theirs = (answers: TeamAnswer[]) =>
    answers.filter(answer => who.has(answer.who));
  return {
    topics: replies.topics.map(topic => ({
      ...topic,
      says: theirs(topic.says),
    })),
    asked: theirs(replies.asked),
    told: theirs(replies.told),
  };
}

/** When the last thing anyone has to say is said. The quiet after it can give way. */
const lastOf = (call: CallScript) =>
  Math.max(...call.lines.filter(one => !one.isFixed).map(({ to }) => to));

export interface HeardCall {
  call: CallScript;
  /** The ids of the posts that are lines in it. */
  said: Set<string>;
  /** The ids of the posts someone in it answered out loud. */
  answered: Set<string>;
}

/** A hand a visitor put up in a call, `at` milliseconds into the visit. */
export interface FirstHand {
  call: string;
  who: string;
  at: number;
}

/** The call with what visitors did in it. */
export function callHearing(
  script: TeamScript,
  written: CallScript,
  posts: readonly VisitorPost[],
  hands: readonly FirstHand[],
  kept: readonly KeptThing[] = []
): HeardCall {
  let call = written;
  const said = new Set<string>();
  const answered = new Set<string>();
  const used = new Map<TeamAnswer, number>();
  // A call someone knocked for ends when it said it would, and the written
  // one runs on for what visitors add, up to the length it said.
  const keepsTime = written.isKnock ?? false;
  const full = written.minutes * 60;
  let latest = Math.max(written.ends, full);
  const inTime = (next: CallScript) => ({
    ...next,
    ends: keepsTime ? written.ends : Math.min(next.ends, latest),
  });
  const named = (text: string, id: string) =>
    text.replaceAll(
      '{name}',
      script.people.find(person => person.id === id)?.first ?? id
    );

  const since = (at: number) => (script.start + at - call.openedAt) / 1000;
  const waiting = hands
    .filter(hand => hand.call === call.id)
    .sort((a, b) => a.at - b.at || (a.who < b.who ? -1 : 1));
  const things = [...kept];
  /** Lets in what was kept, and calls on hands, up to a moment of the visit. */
  const callOn = (before: number) => {
    while (things.length && things[0].at - script.start <= before) {
      const thing = things[0];
      const at = thing.at - script.start;
      callOnHands(at);
      things.shift();
      if (since(at) < 0 || since(at) >= call.ends) continue;
      const next = script.rules?.during?.(call, thing, since(at)) ?? call;
      // A call they made longer, or shorter again, has that much more or less.
      latest += next.ends - call.ends;
      call = next;
    }
    callOnHands(before);
  };
  const callOnHands = (before: number) => {
    while (waiting.length && waiting[0].at <= before) {
      const { who, at } = waiting.shift()!;
      const host = call.callsOn;
      if (!host || since(at) < 0 || since(at) >= call.ends) continue;
      const id = `${call.id}:hand-${who}`;
      const text = named(host.text, who);
      const line = { id, who: host.who, text };
      const put = putIn(call, since(at) + 1.5, line);
      // Up too late to be called on.
      if (put.from < call.ends) call = inTime(put.call);
    }
  };

  for (const post of [...posts].sort(byOrder)) {
    callOn(post.at);
    const at = since(post.at);
    // What answers one sentence is answered there, in writing.
    const isHere = post.sayIn
      ? post.sayIn === call.id
      : post.channel === call.channel &&
        !post.thread &&
        !post.quotes &&
        // A private call hears only what was typed in it, and no other does.
        (post.call === call.id || (!post.call && !call.isPrivate));
    if (!isHere || at < 0 || at >= call.ends) continue;

    let from = at + READING;
    if (post.sayIn) {
      const { id, who, text } = post;
      const put = putIn(call, at, { id, who, text });
      // Too late to be heard, so it's a message like any other.
      if (put.from >= (keepsTime ? written.ends : latest)) continue;
      call = inTime(put.call);
      said.add(id);
      // Ahead of what was held back for it.
      from = put.to + BREATH / 2;
    } else if (!isAsked(post.text)) continue;

    if (!call.answers) continue;
    const talking = new Set(
      callPeople(call, at, [])
        .filter(({ who, part }) => part === 'talking' && who !== post.who)
        .map(({ who }) => who)
    );
    const answer = answerFrom(
      script,
      saidBy(call.answers, talking),
      post.text,
      used
    );
    if (!answer) continue;
    const put = putIn(call, from, {
      id: `${post.id}-aloud`,
      who: answer.who,
      text: named(answer.text, post.who),
    });
    // By the call's full length, so what was answered still was once one of
    // them has left.
    if (keepsTime ? put.to > full - 6 : lastOf(put.call) > latest) continue;
    call = inTime(put.call);
    used.set(answer, (used.get(answer) ?? 0) + 1);
    if (put.from < call.ends) answered.add(post.id);
  }
  callOn(Infinity);
  return {
    call: {
      ...call,
      lines: call.lines.map(line =>
        line.late && line.from > call.minutes * 60 - 30
          ? { ...line, text: line.late }
          : line
      ),
    },
    said,
    answered,
  };
}
