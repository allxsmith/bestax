// Asking the team which day suits, and what each of them says. A real app
// would have their answers from them. Here they come from how their week
// goes, a little after the question does.
import type { KeptThing } from '../blocks/scripted-team';
import { BACK_AT, nudgeKey, partsOfKey, type KeptPoll } from './agenda';
import { LAUNCH_DAY } from './busy';
import { momentOf } from './zones';

export type Says = 'yes' | 'no' | 'maybe';

export interface Poll extends KeptPoll {
  id: string;
  /** Who asked. */
  asker: string;
  at: number;
}

/** What someone says of a day of the week, where it isn't yes. */
const WEEKS: Record<string, Partial<Record<number, Says>>> = {
  greer: { 4: 'no' },
  mabry: { 2: 'no' },
  ludo: { 2: 'maybe', 5: 'maybe' },
  joss: { 3: 'maybe', 5: 'no' },
  perrin: { 1: 'maybe' },
  yusra: { 3: 'no' },
  edda: { 4: 'maybe' },
};

/** How long each takes to see it, in seconds. */
const SEES: Record<string, number> = {
  greer: 9,
  mabry: 16,
  ludo: 24,
  yusra: 30,
  perrin: 37,
  joss: 52,
  edda: 20,
};
/** How long someone away takes to answer a nudge on their phone. */
const NUDGED = 12;

export const pollsIn = (kept: readonly KeptThing[]): Poll[] =>
  kept.flatMap(({ key, value, who, at }) => {
    const { kind, id } = partsOfKey(key);
    return kind === 'poll'
      ? [{ ...(value as KeptPoll), id, asker: who, at }]
      : [];
  });

/** When someone answers, whether they have by now or not. */
export function answersAt(
  poll: Pick<Poll, 'id' | 'at'>,
  who: string,
  kept: readonly KeptThing[]
) {
  const nudge = kept.find(({ key }) => key === nudgeKey(poll.id, who))?.at;
  const seen = Math.max(poll.at, BACK_AT[who] ?? 0) + (SEES[who] ?? 40) * 1000;
  return Math.min(seen, nudge === undefined ? Infinity : nudge + NUDGED * 1000);
}

/** What someone says of a day, 2027-01-18. */
export function saysOf(who: string, day: string): Says {
  if (day === LAUNCH_DAY) return 'no';
  const weekday = new Date(momentOf(day, 12 * 60)).getUTCDay();
  return WEEKS[who]?.[weekday] ?? 'yes';
}

/**
 * The day most can come, the soonest of them if there are several, once
 * someone beside whoever asked has answered.
 */
export function bestOf(counts: readonly number[]) {
  const most = Math.max(...counts);
  return most > 1 ? counts.indexOf(most) : undefined;
}
