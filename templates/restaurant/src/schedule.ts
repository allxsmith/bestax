/**
 * The restaurant's open tables, made up from its hours so the reservation
 * form has something real to show. A table starts every half hour from
 * opening until 90 minutes before closing, some are already taken, picked
 * from the date so the same day always shows the same tables, and the next
 * Saturday is full, so the waitlist has a day to show. Swap this for a call
 * to your reservation system.
 */
import type { TimeGroup } from './blocks/reservation-form';
import { HOURS } from './content';

const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const timeOf = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const dayStart = (day: Date) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate());

/** Whether the restaurant is shut all day: Mondays, and December 24 to 26. */
export function isClosed(day: Date) {
  if (HOURS[day.getDay()][1] === null) return true;
  return day.getMonth() === 11 && day.getDate() >= 24 && day.getDate() <= 26;
}

/** A day's dinner hours, or null when it's shut. */
export function hoursOn(day: Date) {
  if (isClosed(day)) return null;
  const [, open, close] = HOURS[day.getDay()];
  return open && close ? { open, close } : null;
}

/** The first Saturday from today, which the demo shows as fully booked. */
function isTheFullSaturday(day: Date) {
  if (day.getDay() !== 6) return false;
  const days = Math.round(
    (dayStart(day).getTime() - dayStart(new Date()).getTime()) / 864e5
  );
  return days >= 0 && days < 7;
}

export function openTimes(day: Date): TimeGroup[] {
  const hours = hoursOn(day);
  if (!hours) return [];
  const now = new Date();
  const isToday = day.toDateString() === now.toDateString();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const full = isTheFullSaturday(day);
  const groups: TimeGroup[] = [
    { label: 'Early evening', icon: 'sun', times: [] },
    { label: 'Dinner', icon: 'fire-flame-curved', times: [] },
    { label: 'Late', icon: 'moon', times: [] },
  ];
  for (
    let start = minutesOf(hours.open), i = 0;
    start <= minutesOf(hours.close) - 90;
    start += 30, i++
  ) {
    // A table today is offered up to half an hour before it starts.
    if (isToday && start <= nowMinutes + 30) continue;
    const taken = full || (day.getDate() + i) % 4 === 1;
    const group = start < 18 * 60 + 30 ? 0 : start <= 20 * 60 ? 1 : 2;
    groups[group].times.push({ time: timeOf(start), taken });
  }
  return groups.filter(group => group.times.length > 0);
}

/**
 * The first free table on each of the days after `day`, up to `count` of
 * them within `last`: what a full day offers instead.
 */
export function nearestTables(day: Date, last: Date, count = 3) {
  const found: { day: Date; time: string }[] = [];
  const next = dayStart(day);
  while (found.length < count) {
    next.setDate(next.getDate() + 1);
    if (next > last) break;
    const free = openTimes(next)
      .flatMap(group => group.times)
      .find(slot => !slot.taken && minutesOf(slot.time) >= 19 * 60);
    if (free) found.push({ day: new Date(next), time: free.time });
  }
  return found;
}
