/** What the target is, and when it changes next: the schedule, a hold, or time away. */
import type { Change, Controls, House, Room, Step, Week } from './types';
import { addDays, atMinutes, minutesOf, weekdayOf } from './time';

export const clamp = (
  target: number,
  { low, high }: Pick<Controls, 'low' | 'high'>
) => Math.min(high, Math.max(low, target));

const stepAt = (week: Week, at: Date): Step =>
  week[weekdayOf(at)].findLast(step => step.at <= minutesOf(at)) ??
  week[weekdayOf(at)][0];

const isAway = ({ away }: Controls, at: Date) =>
  away !== null && away.from <= at && at < away.until;

/** What the schedule asks of a room, whatever holds it. */
export const scheduled = (controls: Controls, room: Room, at: Date) =>
  clamp(stepAt(controls.week, at).target + room.offset, controls);

/** A room's hold, if it still holds at that moment. */
export const holdAt = ({ hold }: Room, at: Date) =>
  hold && (!hold.until || at < hold.until) ? hold : null;

/** What a room is kept at, and what says so. */
export function settingAt(
  controls: Controls,
  room: Room,
  at: Date
): { target: number; by: 'schedule' | 'hold' | 'away' } {
  const hold = holdAt(room, at);
  if (hold) return { target: clamp(hold.target, controls), by: 'hold' };
  if (controls.away && isAway(controls, at))
    return { target: clamp(controls.away.target, controls), by: 'away' };
  return { target: scheduled(controls, room, at), by: 'schedule' };
}

export const targetNow = (house: House, room: Room) =>
  settingAt(house.controls, room, house.at).target;

/** What part of the day a block is, by when it starts and how long it runs. */
export const blockName = (from: number, to: number) =>
  from < 5 * 60 || from >= 21 * 60
    ? 'Night'
    : from >= 15 * 60
      ? 'Evening'
      : from < 10 * 60 && to - from <= 4 * 60
        ? 'Morning'
        : 'Day';

export interface Turn {
  at: Date;
  name: string;
  target: number;
}

/** The schedule's next changes after a moment, soonest first. */
export function nextTurns(week: Week, after: Date, count: number): Turn[] {
  const turns: Turn[] = [];
  let was = stepAt(week, after).target;
  // A week and a day: a week that only ever holds one target has none.
  for (let day = 0; day < 9 && turns.length < count; day += 1) {
    const date = addDays(after, day);
    const steps = week[weekdayOf(date)];
    for (const [index, step] of steps.entries()) {
      const at = atMinutes(date, step.at);
      if (at <= after) continue;
      if (step.target !== was)
        turns.push({
          at,
          name: blockName(step.at, steps[index + 1]?.at ?? 24 * 60),
          target: step.target,
        });
      was = step.target;
    }
  }
  return turns.slice(0, count);
}

/** When the target changes by itself next: the schedule's turn, or either end of time away. */
export function nextTurnAt({ controls, at }: House): Date | null {
  const { away, week } = controls;
  if (away && isAway(controls, at)) return away.until;
  const turn = nextTurns(week, at, 1)[0]?.at ?? null;
  return away && away.from > at && (!turn || away.from < turn)
    ? away.from
    : turn;
}

/** What's coming: the schedule's next changes, and the next time away. */
export function comingUp(
  { controls, at }: House,
  count: number,
  offset = 0
): Turn[] {
  const { away, week } = controls;
  const trip: Turn[] = !away
    ? []
    : away.from > at
      ? [{ at: away.from, name: 'Away', target: away.target }]
      : away.until > at
        ? [
            {
              at: away.until,
              name: 'Back home',
              target: stepAt(week, away.until).target + offset,
            },
          ]
        : [];
  const turns = nextTurns(week, at, count)
    .filter(turn => !isAway(controls, turn.at))
    .map(turn => ({ ...turn, target: turn.target + offset }));
  // A trip has its place in a list however far off it is, and none to itself.
  return [...turns.slice(0, Math.max(1, count - trip.length)), ...trip]
    .map(turn => ({ ...turn, target: clamp(turn.target, controls) }))
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, count);
}

/** The house with a change made to it. */
export const apply = (house: House, change: Change): House =>
  'controls' in change
    ? { ...house, controls: { ...house.controls, ...change.controls } }
    : {
        ...house,
        rooms: house.rooms.map(room =>
          room.id === change.roomId ? { ...room, ...change.set } : room
        ),
      };
