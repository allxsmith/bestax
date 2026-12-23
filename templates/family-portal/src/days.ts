// Arithmetic on days as `2026-12-16`, read at noon UTC so no time zone moves
// one. The seed's week needs it, so it imports nothing.
const DAY = 86_400_000;

export const at = (day: string) => Date.parse(`${day}T12:00:00Z`);

export const addDays = (day: string, days: number) =>
  new Date(at(day) + days * DAY).toISOString().slice(0, 10);

/** Whole days from `from` to `to`, less than zero when `to` came first. */
export const daysBetween = (from: string, to: string) =>
  Math.round((at(to) - at(from)) / DAY);

/** The Monday of the week a day is in. */
export const mondayOf = (day: string) =>
  addDays(day, -((new Date(at(day)).getUTCDay() + 6) % 7));
