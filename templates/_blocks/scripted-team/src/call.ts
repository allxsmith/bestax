/** What a call written in advance looks like at one moment of it. */
import type {
  CallNow,
  CallPart,
  CallPerson,
  CallScript,
  HeardLine,
  RaisedHand,
  SpokenLine,
} from './types';

/** How a visitor chose to be in a call. One who left has no part. */
export interface ChosenPart {
  who: string;
  part: CallPart | null;
}

/** Who is in the call `seconds` after it opened, and how. */
export function callPeople(
  call: CallScript,
  seconds: number,
  guests: readonly string[],
  parts: readonly ChosenPart[] = []
): CallPerson[] {
  if (seconds < 0 || seconds >= call.ends) return [];
  const now = new Map<string, CallPart>();
  for (const { at, who, part } of [...call.moves].sort((a, b) => a.at - b.at)) {
    if (at > seconds) break;
    if (part) now.set(who, part);
    else now.delete(who);
  }
  for (const guest of guests) now.set(guest, 'reading');
  for (const { who, part } of parts) {
    if (part) now.set(who, part);
    else now.delete(who);
  }
  return [...now].map(([who, part]) => ({
    who,
    part,
    isSoundOnly: call.soundOnly.some(
      gap => gap.who === who && gap.from <= seconds && seconds < gap.to
    ),
  }));
}

/** The words of a line said by now: one of them as it starts, all by its end. */
function heardOf(line: SpokenLine, seconds: number): string {
  const words = line.text.split(' ');
  const share = (seconds - line.from) / (line.to - line.from);
  return words.slice(0, Math.max(1, Math.ceil(words.length * share))).join(' ');
}

/**
 * How loud a voice is this instant: the line's own loudness, rising and
 * falling the way speech does. It comes from the time alone, so it's the same
 * in every window and on every visit.
 */
function levelOf(line: SpokenLine, seconds: number): number {
  const beat = Math.floor(seconds * 4);
  const swing = ((beat * 7919 + line.from * 104729) % 97) / 96;
  return Math.round((line.loud ?? 1) * (0.55 + 0.45 * swing) * 100) / 100;
}

export interface CallOptions {
  /** Visitors who put a hand up. One who isn't in the call has none up. */
  hands?: readonly RaisedHand[];
  /** Guests with a window open. */
  guests?: readonly string[];
  /** How visitors chose to be in it, which stands over the script. */
  parts?: readonly ChosenPart[];
  /** Gives each line whole as it starts, at one loudness, for reduced motion. */
  isStill?: boolean;
}

/** The call `seconds` after it opened. */
export function callAt(
  call: CallScript,
  seconds: number,
  { hands = [], guests = [], parts = [], isStill = false }: CallOptions = {}
): CallNow {
  const isLive = seconds >= 0 && seconds < call.ends;
  const lines: HeardLine[] = call.lines
    .filter(line => line.from <= seconds && line.from < call.ends)
    .map(line => {
      // Someone who leaves in the middle of a line has said only that much.
      if (!isLive && line.to > call.ends) {
        const text = `${heardOf(line, call.ends)}…`;
        return { ...line, text, heard: text, isOver: true };
      }
      const isOver = line.to <= seconds;
      const heard = isOver || isStill ? line.text : heardOf(line, seconds);
      return { ...line, heard, isOver };
    });
  const inIt = callPeople(call, seconds, guests, parts);
  const counts = { talking: 0, listening: 0, reading: 0 };
  for (const { part } of inIt) counts[part] += 1;
  const up: RaisedHand[] = isLive
    ? [
        ...call.hands
          .filter(({ from, to }) => from <= seconds && seconds < to)
          .map(({ who, from }) => ({ who, at: call.openedAt + from * 1000 })),
        // A guest who has gone took their hand with them.
        ...hands.filter(hand => inIt.some(({ who }) => who === hand.who)),
      ].sort((a, b) => a.at - b.at)
    : [];
  const now = isLive ? lines.find(line => !line.isOver) : undefined;
  const share = call.shares.find(
    ({ from, to }) => from <= seconds && seconds < to
  );
  return {
    isLive,
    seconds: Math.floor(Math.min(Math.max(seconds, 0), call.ends)),
    lines,
    speaking: now && {
      who: now.who,
      line: now.id,
      level: isStill ? (now.loud ?? 1) : levelOf(now, seconds),
    },
    sharing: isLive && share ? { who: share.who, what: share.what } : undefined,
    hands: up,
    people: inIt.map(person => {
      const hand = up.find(({ who }) => who === person.who);
      return hand
        ? { ...person, handAt: (hand.at - call.openedAt) / 1000 }
        : person;
    }),
    counts,
  };
}
