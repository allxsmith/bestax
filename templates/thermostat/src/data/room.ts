/** What a room is being kept at and until when, and the ways to change it. */
import type { Hold, Room } from '../stat';
import { holdAt, nextTurnAt, settingAt } from '../stat/plan';
import { HOUR, isSameDay } from '../stat/time';
import { useHouse } from './house';
import { shortDay, useWords } from './words';

/** How long a target set by hand is kept. */
export type Length = 'next' | 'hours' | 'hold';

const isMoment = (a: Date | null, b: Date | null) =>
  a?.getTime() === b?.getTime();

export function useRoom(room: Room) {
  const { house, now, send } = useHouse();
  const { hour, between, degrees } = useWords();
  const { controls } = house;
  const hold = holdAt(room, now);
  const next = nextTurnAt(house);
  const { target, by } = settingAt(controls, room, now);
  const length: Length = !hold
    ? 'next'
    : !hold.until
      ? 'hold'
      : isMoment(hold.until, next)
        ? 'next'
        : 'hours';
  /** What the schedule keeps it at, and how far that is from the other rooms. */
  const plain = settingAt(controls, { ...room, hold: null }, now).target;
  const gap = between(
    plain,
    settingAt(controls, { ...room, hold: null, offset: 0 }, now).target
  );
  const beside = `${Math.abs(gap)}° ${gap < 0 ? 'under' : 'over'}`;
  const untilOf = (at: Date) => (isSameDay(at, now) ? hour(at) : shortDay(at));
  const until = next ? `until ${untilOf(next)}` : 'all week';
  const state = hold
    ? hold.until
      ? `Held until ${untilOf(hold.until)}`
      : 'Held until you end it'
    : by === 'away'
      ? `Away, ${until}`
      : `${gap ? `${beside} the schedule` : 'Schedule'}, ${until}`;
  const ends = `${until[0].toUpperCase()}${until.slice(1)}`;
  /** The same for a phone, which has room for a few words. */
  const brief = hold
    ? hold.until
      ? `Held, ${untilOf(hold.until)}`
      : 'Held'
    : by === 'away'
      ? 'Away'
      : gap
        ? beside
        : ends;
  const endOf: Record<Length, Date | null> = {
    next,
    hours: new Date(now.getTime() + 2 * HOUR),
    hold: null,
  };
  const keep = (to: Hold | null) =>
    void send({ roomId: room.id, set: { hold: to } });
  return {
    target,
    by,
    length,
    state,
    brief,
    until,
    isHeld: hold !== null,
    /** Sets the target, for a length picked now or for what's left of its hold. */
    set: (to: number, kept?: Length) =>
      keep(
        // What the schedule asks for anyway needs no hold until it next changes.
        (kept ?? length) === 'next' && degrees(to) === degrees(plain)
          ? null
          : {
              target: to,
              until: hold && !kept ? hold.until : endOf[kept ?? length],
            }
      ),
    release: () => keep(null),
  };
}
