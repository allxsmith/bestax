// Every date on the site is worked out from the day the page is opened, so
// the league is always a day or so from its playoff night: the quarterfinals
// were the Monday just gone, week 10 the Thursday before that, and playoff
// night is the coming Thursday. Swap this module for your league's calendar.

const day = (date: Date, offset = 0) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);

export const TODAY = day(new Date());

export const addDays = (date: Date, days: number) => day(date, days);

/** Whole days from today to a date: 1 for tomorrow, -1 for yesterday. */
export const daysFromToday = (date: Date) =>
  Math.round((day(date).getTime() - TODAY.getTime()) / 86_400_000);

/** The coming Thursday, today included. */
export const PLAYOFF_NIGHT = addDays(TODAY, (4 - TODAY.getDay() + 7) % 7);

/** The last Monday before today. */
export const QUARTERFINALS = addDays(TODAY, -((TODAY.getDay() + 6) % 7 || 7));

/** Week 10 was the Thursday before the quarterfinals, and each week before it a Thursday earlier. */
export const weekNight = (week: number) =>
  addDays(QUARTERFINALS, -4 - 7 * (10 - week));

/** The Sunday a snowed-off week 10 match was made up on. */
export const MAKE_UP_DAY = addDays(QUARTERFINALS, -1);

const firstThursdayOfMarch = (year: number) => {
  const first = new Date(year, 2, 1);
  return addDays(first, (4 - first.getDay() + 7) % 7);
};

/** Next season's first night: the first Thursday of the next March that is still a month away. */
export const SPRING_FIRST_NIGHT = (() => {
  const soonest = addDays(PLAYOFF_NIGHT, 30);
  const thisYear = firstThursdayOfMarch(soonest.getFullYear());
  return thisYear >= soonest
    ? thisYear
    : firstThursdayOfMarch(soonest.getFullYear() + 1);
})();

const SPRING_YEAR = SPRING_FIRST_NIGHT.getFullYear();

export const SEASON = `Fall ${SPRING_YEAR - 1}`;
export const NEXT_SEASON = `Spring ${SPRING_YEAR}`;

/** The seasons before this one, newest first. */
export const pastSeason = (back: number) =>
  back % 2 === 1
    ? `Spring ${SPRING_YEAR - (back + 1) / 2}`
    : `Fall ${SPRING_YEAR - 1 - back / 2}`;

const write = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', options).format(date);

/** "Thursday, December 17" */
export const longDate = (date: Date) =>
  write(date, { weekday: 'long', month: 'long', day: 'numeric' });

/** "Dec 17" */
export const shortDate = (date: Date) =>
  write(date, { month: 'short', day: 'numeric' });

/** "December 10" */
export const monthDay = (date: Date) =>
  write(date, { month: 'long', day: 'numeric' });

/** "Thursday" */
export const weekday = (date: Date) => write(date, { weekday: 'long' });

/** "Today", "Tomorrow" or "Yesterday" for a day that close, and nothing for any other. */
export const nearDay = (date: Date) =>
  ({ '-1': 'Yesterday', '0': 'Today', '1': 'Tomorrow' })[
    String(daysFromToday(date))
  ];

/** "Tonight", "Tomorrow", or the weekday for an evening later this week. */
export const evening = (date: Date) => {
  const days = daysFromToday(date);
  return days === 0 ? 'Tonight' : days === 1 ? 'Tomorrow' : weekday(date);
};

/** A day for a calendar file: "20261217". */
export const icsDay = (date: Date) =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
