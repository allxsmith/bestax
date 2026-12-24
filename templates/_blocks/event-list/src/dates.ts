// A day is written `2026-12-17`, a day on the wall with no time zone.

/** The day at noon, so no offset moves it. */
export function toDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export const say = (
  day: string,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
) => toDate(day).toLocaleDateString(locale, options);

/** A day, or the first and last of several, in full: "Thursday, December 17". */
export function sayDays(
  date: string,
  end: string | undefined,
  locale: string | undefined
) {
  const full = {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  } as const;
  const first = say(date, locale, full);
  return end && end > date ? `${first} to ${say(end, locale, full)}` : first;
}
