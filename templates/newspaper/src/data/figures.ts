/** Thousands of ferry passengers a month, from May 2025 to April 2027. */
const PASSENGERS = [
  21.4, 27.8, 33.1, 34.6, 28.9, 24.2, 19.8, 18.1, 16.9, 17.4, 21.0, 24.8, 28.3,
  32.9, 38.4, 39.7, 33.5, 28.8, 23.1, 21.7, 19.6, 20.3, 24.9, 29.2,
];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const FERRY = PASSENGERS.map((passengers, index) => {
  const month = (index + 4) % 12;
  return {
    month: `${MONTHS[month]} ${2025 + Math.floor((index + 4) / 12)}`,
    passengers,
  };
});

export const hourName = (hour: number) =>
  hour === 12 ? 'Noon' : hour > 12 ? `${hour - 12} pm` : `${hour} am`;

const AROUND = [19, 27, 41, 34, 25, 23, 24, 24, 26, 33, 38, 44, 35, 25, 20];
const OVER = [5, 7, 11, 9, 7, 6, 7, 7, 7, 9, 11, 12, 9, 7, 5];

/** Minutes from Bell Hill to the fish market, by the hour it starts. */
export const TRIPS = AROUND.map((around, index) => ({
  hour: hourName(index + 6),
  around,
  over: OVER[index] ?? 0,
}));

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY = [4, 12, 21, 14, 8, 7, 9, 8, 8, 13, 18, 22, 14, 6];
/** How each weekday's line compares with Monday's. */
const SHARE = [1, 0.94, 0.97, 1, 1.18];
const SATURDAY = [1, 2, 5, 11, 17, 21, 23, 22, 20, 17, 13, 10, 7, 4];
const SUNDAY = [1, 1, 3, 7, 12, 16, 18, 17, 15, 12, 9, 7, 5, 3];

export const QUEUE_DAYS = DAYS;
export const QUEUE_HOURS = WEEKDAY.map((_, index) => hourName(index + 6));
/** Minutes waiting for the ferry, by day and hour, in April 2027. */
export const QUEUE = DAYS.flatMap((day, at) =>
  QUEUE_HOURS.map((hour, index) => ({
    day,
    hour,
    minutes:
      at < 5
        ? Math.round((WEEKDAY[index] ?? 0) * (SHARE[at] ?? 1))
        : ((at === 5 ? SATURDAY : SUNDAY)[index] ?? 0),
  }))
);

/** Where the $6.4 million went, in millions. */
export const COSTS = [
  { part: 'Steel and rivets', cost: 2.3 },
  { part: 'Turning gear', cost: 1.5 },
  { part: 'Round pier', cost: 1.1 },
  { part: 'Running the ferry', cost: 0.9 },
  { part: 'Paint', cost: 0.6 },
];
