/**
 * A time of day: a 24-hour `'HH:mm'` or `'HH:mm:ss'` string, such as
 * `'09:30'`, or a `Date`, of which only the time of day is read.
 */
export type TimeSlot = string | Date;

const TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

/**
 * A time of day as seconds since midnight, or `null` for a string that isn't
 * a time or a `Date` that holds none.
 */
export function secondsOfDay(time: TimeSlot): number | null {
  if (time instanceof Date) {
    const seconds =
      time.getHours() * 3600 + time.getMinutes() * 60 + time.getSeconds();
    return Number.isNaN(seconds) ? null : seconds;
  }
  const m = TIME_RE.exec(time);
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  const seconds = m[3] ? Number(m[3]) : 0;
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return hours * 3600 + minutes * 60 + seconds;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Seconds since midnight as `HH:mm`, or `HH:mm:ss` with seconds: the shape
 * `toIsoTime` writes a `Date` in.
 */
export function slotString(seconds: number, withSeconds: boolean): string {
  const hhmm = `${pad(Math.floor(seconds / 3600))}:${pad(
    Math.floor(seconds / 60) % 60
  )}`;
  return withSeconds ? `${hhmm}:${pad(seconds % 60)}` : hhmm;
}

/** What `getTimeSlots` builds its list from. */
export interface TimeSlotsOptions {
  /**
   * The first slot.
   * @defaultValue '00:00'
   */
  min?: TimeSlot | undefined;
  /**
   * The latest a slot can be. It's a slot itself only when the steps from
   * `min` land on it.
   * @defaultValue '23:59:59'
   */
  max?: TimeSlot | undefined;
  /**
   * Minutes from one slot to the next. A fraction steps by seconds, `0.5`
   * for thirty. Zero, a negative number or `NaN` gives no slots.
   * @defaultValue 30
   */
  step?: number | undefined;
}

/**
 * Builds a list of time slots, from `min` to `max` every `step` minutes, as `'HH:mm'` strings.
 *
 * It's what `TimeGrid` shows when it's given `min`, `max` and `step` and no
 * `data`. Call it yourself to change the list first, such as dropping a
 * lunch hour, and pass the result as `data`. The strings carry seconds,
 * `'HH:mm:ss'`, when a slot doesn't fall on a whole minute. A `min` or `max`
 * that isn't a time, or a `max` before `min`, gives an empty list.
 *
 * @function
 * @param {TimeSlotsOptions} [options] - The first slot, the latest one and the minutes between them.
 * @returns {string[]} The slots, earliest first.
 *
 * @example
 * getTimeSlots({ min: '09:00', max: '11:00', step: 30 });
 * // ['09:00', '09:30', '10:00', '10:30', '11:00']
 */
export function getTimeSlots({
  min = '00:00',
  max = '23:59:59',
  step = 30,
}: TimeSlotsOptions = {}): string[] {
  const first = secondsOfDay(min);
  const last = secondsOfDay(max);
  const stepSeconds = Math.round(step * 60);
  // `!(n >= 1)` is true for NaN as well as for zero and below.
  if (first === null || last === null || !(stepSeconds >= 1)) return [];
  const slots: number[] = [];
  for (let s = first; s <= last; s += stepSeconds) {
    slots.push(s);
  }
  const withSeconds = slots.some(s => s % 60 !== 0);
  return slots.map(s => slotString(s, withSeconds));
}
