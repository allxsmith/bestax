/** Turns money, days and lists into words. */

const dateOf = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date!);
};

const two = (value: number) => String(value).padStart(2, '0');

/** A date as the office keeps it. */
export const written = (date: Date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** The day so many days on from another. */
export function daysOn(day: string, days: number) {
  const date = dateOf(day);
  date.setDate(date.getDate() + days);
  return written(date);
}

/** Monday is 1 and Sunday is 7. */
export const weekdayOf = (day: string) => dateOf(day).getDay() || 7;

export const isWorkday = (day: string) => weekdayOf(day) < 6;

/** The working days from one day to another, with both of them in. */
export function workdays(from: string, to: string) {
  const days: string[] = [];
  for (let day = from; day <= to; day = daysOn(day, 1))
    if (isWorkday(day)) days.push(day);
  return days;
}

/** The Monday of a day's week. */
export const mondayOf = (day: string) => daysOn(day, 1 - weekdayOf(day));

const format = (options: Intl.DateTimeFormatOptions) => {
  const style = new Intl.DateTimeFormat('en-US', options);
  return (day: string) => style.format(dateOf(day));
};

/** May 21 */
export const monthDay = format({ month: 'short', day: 'numeric' });
/** June 12 */
export const fullMonthDay = format({ month: 'long', day: 'numeric' });
/** Fri, May 21 */
export const shortDay = format({
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
/** Friday, May 21 */
export const longDay = format({
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
/** Friday */
export const weekday = format({ weekday: 'long' });
export const dateNumber = (day: string) => dateOf(day).getDate();
/** Mon 18 */
export const axisDay = (day: string) =>
  `${weekday(day).slice(0, 3)} ${dateNumber(day)}`;
/** The month a day is in: 2027-10 */
export const monthOf = (day: string) => day.slice(0, 7);
/** August 21, 2027 */
export const fullDate = format({
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});
/** Monday the 18th */
export const dayThe = (day: string) =>
  `${weekday(day)} the ${ordinal(dateNumber(day))}`;

/** The days from one to another. */
export const daysBetween = (from: string, to: string) =>
  Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000);

/** The working day so many of them on from another. */
export function workdaysOn(day: string, days: number) {
  let on = day;
  for (let left = days; left > 0;) {
    on = daysOn(on, 1);
    if (isWorkday(on)) left -= 1;
  }
  return on;
}

/** $4,380, or $192.00 with its cents. */
export const money = (amount: number, cents = 0) => {
  const text = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: cents,
    maximumFractionDigits: cents,
  });
  return `${Number(amount.toFixed(cents)) < 0 ? '-' : ''}$${text}`;
};

/** 21st */
export function ordinal(value: number) {
  const ending =
    value % 100 > 10 && value % 100 < 14
      ? 'th'
      : (['th', 'st', 'nd', 'rd'][value % 10] ?? 'th');
  return `${value}${ending}`;
}

const WORDS =
  'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(
    ' '
  );

/** A count as a word, up to twenty. */
export const count = (value: number) => WORDS[value] ?? String(value);

export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** 1 day, 4 days */
export const many = (value: number, one: string, more = `${one}s`) =>
  `${value} ${value === 1 ? one : more}`;

/** one day, four days */
export const manyWords = (value: number, one: string, more = `${one}s`) =>
  `${count(value)} ${value === 1 ? one : more}`;

/** Tobiah, Tobiah and Casey, or Tobiah, Casey and Mina */
export const listed = (items: string[]) =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export const firstName = (name: string) => name.split(' ')[0]!;
