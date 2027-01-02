import { TODAY, dateOf, dayOf, dayWords, isWeekend, weekdayOf } from './clock';

/** The five working days a desk can be booked for, today first. */
export const DESK_DAYS: string[] = [];
for (const date = dateOf(TODAY); DESK_DAYS.length < 5;) {
  const day = dayOf(date);
  if (!isWeekend(day)) DESK_DAYS.push(day);
  date.setDate(date.getDate() + 1);
}

/** `Today`, or `Wednesday, June 9`. */
export const deskDayWords = (day: string) =>
  day === TODAY ? 'Today' : `${weekdayOf(day)}, ${dayWords(day)}`;
/** `today`, or `on Wednesday`. */
export const onDay = (day: string) =>
  day === TODAY ? 'today' : `on ${weekdayOf(day)}`;
