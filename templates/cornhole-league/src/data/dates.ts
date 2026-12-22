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

const firstThursday = (year: number, month: number) => {
  const first = new Date(year, month, 1);
  return addDays(first, (4 - first.getDay() + 7) % 7);
};

type Half = 'Spring' | 'Fall';

// The league plays two seasons a year. The one ending is the spring season
// from March to August and the fall one the rest of the year, and a January
// or February playoff night still belongs to the fall before it.
const HALF: Half =
  PLAYOFF_NIGHT.getMonth() >= 2 && PLAYOFF_NIGHT.getMonth() <= 7
    ? 'Spring'
    : 'Fall';
const YEAR =
  PLAYOFF_NIGHT.getFullYear() - (PLAYOFF_NIGHT.getMonth() < 2 ? 1 : 0);

/** The season that is ending: "Fall 2026". */
export const SEASON = `${HALF} ${YEAR}`;

const NEXT_HALF: Half = HALF === 'Fall' ? 'Spring' : 'Fall';
const NEXT_YEAR = HALF === 'Fall' ? YEAR + 1 : YEAR;

/** The season sign-ups are open for: "Spring 2027". */
export const NEXT_SEASON = `${NEXT_HALF} ${NEXT_YEAR}`;

/** The same two seasons in a sentence: "thrown this fall", "sign up for spring". */
export const THIS_HALF = HALF.toLowerCase();
export const COMING_HALF = NEXT_HALF.toLowerCase();

/** Next season's first night: the first Thursday of March or September, and never sooner than two weeks after playoff night. */
export const NEXT_FIRST_NIGHT = (() => {
  const soonest = addDays(PLAYOFF_NIGHT, 14);
  const usual = firstThursday(NEXT_YEAR, NEXT_HALF === 'Spring' ? 2 : 8);
  return usual >= soonest ? usual : soonest;
})();

/** The seasons before this one, newest first: 1 is the last one. */
export const pastSeason = (back: number) => {
  // Seasons counted as halves of a year, the spring one first.
  const half = YEAR * 2 + (HALF === 'Fall' ? 1 : 0) - back;
  return `${half % 2 === 0 ? 'Spring' : 'Fall'} ${Math.floor(half / 2)}`;
};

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

/** "February" */
export const monthName = (date: Date) => write(date, { month: 'long' });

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
