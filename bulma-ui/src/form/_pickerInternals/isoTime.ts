/**
 * A time of day as a native time input and a hidden form input carry it:
 * `HH:mm`, or `HH:mm:ss` with seconds, on the 24-hour clock.
 */
export const toIsoTime = (d: Date, withSeconds: boolean): string => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (!withSeconds) return `${hh}:${mm}`;
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
};

/**
 * Reads {@link toIsoTime}'s shape back, as that time on `day`, or today
 * without one, or `null`.
 */
export const fromIsoTime = (s: string, day: Date = new Date()): Date | null => {
  // The HTML time value may carry fractional seconds (the spec allows them
  // and some engines normalize to `:ss.sss`); accept and drop.
  const m = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?$/.exec(s);
  if (!m) return null;
  // A copy of `day` with the time set, not a date built from its parts: the
  // `Date` constructor reads a year from 0 to 99 as 1900 to 1999.
  const at = new Date(day);
  at.setHours(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : 0, 0);
  return at;
};
