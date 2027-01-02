// Days as `2027-02-10` and times as `14:00`, and how they're said.

/** The demo's one fixed morning, a Wednesday. */
export const TODAY = '2027-02-10';

const DAY = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, many: number) =>
  new Date(at(day) + many * DAY).toISOString().slice(0, 10);
export const daysFrom = (from: string, to = TODAY) =>
  Math.round((at(to) - at(from)) / DAY);

const said = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', {
    ...options,
    timeZone: 'UTC',
  });
  return (day: string) => format.format(at(day));
};
/** "Saturday" */
export const weekday = said({ weekday: 'long' });
export const shortWeekday = said({ weekday: 'short' });
/** "February 20" */
export const monthDay = said({ month: 'long', day: 'numeric' });
export const shortDay = said({ month: 'short', day: 'numeric' });
export const monthYear = said({ month: 'short', year: 'numeric' });
export const longMonthYear = said({ month: 'long', year: 'numeric' });
export const shortMonth = said({ month: 'short' });

/** "20th" */
export function ordinal(day: string) {
  const many = Number(day.slice(8));
  const end =
    many % 100 >= 11 && many % 100 <= 13
      ? 'th'
      : (['th', 'st', 'nd', 'rd'][many % 10] ?? 'th');
  return `${many}${end}`;
}

/** "2 PM", or "2:30 PM" */
export function clock(time: string) {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return `${hours % 12 || 12}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** A day near enough to go by its name: "today", "Friday" or "February 20". */
export function dayName(day: string) {
  const ahead = daysFrom(TODAY, day);
  if (ahead === 0) return 'today';
  if (ahead === 1) return 'tomorrow';
  if (ahead === -1) return 'yesterday';
  return Math.abs(ahead) < 7 ? weekday(day) : monthDay(day);
}

/** "On Friday", but "today" and "tomorrow" on their own. */
export const onDay = (day: string) => {
  const name = dayName(day);
  return /^(today|tomorrow|yesterday)$/.test(name) ? name : `on ${name}`;
};

/** "tonight at 10 PM", "on Friday at 2 PM" */
export const dayAndTime = (day: string, time: string) =>
  `${day === TODAY && Number(time.slice(0, 2)) >= 18 ? 'tonight' : onDay(day)} at ${clock(time)}`;
