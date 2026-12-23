/** The dates the pages show, written the American way and in UTC. */

const write = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    ...options,
  });
  return (date: Date) => format.format(date);
};

/** "March 3" */
export const day = write({ month: 'long', day: 'numeric' });

/** "Mar 3", where a long month would run out of room. */
export const shortDay = write({ month: 'short', day: 'numeric' });

/** "Mar 3, 5:00 PM UTC" */
export const moment = write({
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

/**
 * The Friday so many weeks back, as `2026-02-27`, so the build log's newest
 * note is always a few days old.
 */
export function friday(weeksAgo: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 2) % 7 || 7));
  date.setUTCDate(date.getUTCDate() - weeksAgo * 7);
  return date.toISOString().slice(0, 10);
}
