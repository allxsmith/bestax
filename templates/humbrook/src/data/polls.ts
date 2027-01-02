// Asking the team which day suits, and what each of them says. A real app
// would have their answers from them. Here they come from how their week
// goes, a little after the question does.
import type { KeptThing } from '../blocks/scripted-team';
import {
  BACK_AT,
  nudgeKey,
  partsOfKey,
  plansIn,
  pollKey,
  type KeptPoll,
  type Planned,
} from './agenda';
import { busyOn } from './busy';
import { minutesAt, momentOf } from './zones';

export type Says = 'yes' | 'no' | 'maybe';

export interface Poll extends KeptPoll {
  id: string;
  /** Who asked. */
  asker: string;
  at: number;
}

const NOON = 12 * 60 * 60_000;

/** Whose week has a day of the week they aren't sure of, free or not. */
const UNSURE: Record<string, number> = { ludo: 2, joss: 3, perrin: 1 };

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

/**
 * The calls planned when a question was asked. They answer from their week as
 * it was then, so the day that is planned in the end doesn't turn into one
 * they can't make.
 */
export const plansBefore = (id: string, kept: readonly KeptThing[]) =>
  plansIn(
    kept.slice(
      0,
      kept.findIndex(({ key }) => key === pollKey(id))
    )
  );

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

/**
 * What someone says of a time: no where their day is taken, which is what the
 * page that plans a call shows of it too.
 */
export function saysOf(
  who: string,
  at: number,
  minutes: number,
  me: string,
  plans: readonly Planned[]
): Says {
  const from = minutesAt(at);
  const day = new Date(at - from * 60_000 + NOON).toISOString().slice(0, 10);
  const isTaken = busyOn(day, who, me, plans).some(
    one => one.from < from + minutes && from < one.to
  );
  if (isTaken) return 'no';
  const weekday = new Date(momentOf(day, 12 * 60)).getUTCDay();
  return UNSURE[who] === weekday ? 'maybe' : 'yes';
}

/**
 * The day most can come, the soonest of them if there are several, once
 * someone beside whoever asked has answered.
 */
export function bestOf(counts: readonly number[]) {
  const most = Math.max(...counts);
  return most > 1 ? counts.indexOf(most) : undefined;
}
