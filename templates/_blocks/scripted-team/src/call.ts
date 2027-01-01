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

/** Who is in the call `seconds` after it opened, and how. */
export function callPeople(
  call: CallScript,
  seconds: number,
  guests: readonly string[]
): CallPerson[] {
  if (seconds < 0 || seconds >= call.ends) return [];
  const parts = new Map<string, CallPart>();
  for (const { at, who, part } of [...call.moves].sort((a, b) => a.at - b.at)) {
    if (at > seconds) break;
    if (part) parts.set(who, part);
    else parts.delete(who);
  }
  for (const guest of guests) parts.set(guest, 'reading');
  return [...parts].map(([who, part]) => ({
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
  /** Gives each line whole as it starts, at one loudness, for reduced motion. */
  isStill?: boolean;
}

/** The call `seconds` after it opened. */
export function callAt(
  call: CallScript,
  seconds: number,
  { hands = [], guests = [], isStill = false }: CallOptions = {}
): CallNow {
  const isLive = seconds >= 0 && seconds < call.ends;
  const lines: HeardLine[] = call.lines
    .filter(line => line.from <= seconds)
    .map(line => {
      const isOver = line.to <= seconds;
      const heard = isOver || isStill ? line.text : heardOf(line, seconds);
      return { ...line, heard, isOver };
    });
  const people = callPeople(call, seconds, guests);
  const counts = { talking: 0, listening: 0, reading: 0 };
  for (const { part } of people) counts[part] += 1;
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
    hands: isLive
      ? [
          ...call.hands
            .filter(({ from, to }) => from <= seconds && seconds < to)
            .map(({ who, from }) => ({ who, at: call.openedAt + from * 1000 })),
          // A guest who has gone took their hand with them.
          ...hands.filter(hand => people.some(({ who }) => who === hand.who)),
        ].sort((a, b) => a.at - b.at)
      : [],
    people,
    counts,
  };
}
