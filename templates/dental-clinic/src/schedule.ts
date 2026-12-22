/**
 * The practice's open times, made up from its hours so the booking form has
 * something real to show. A visit starts every 45 minutes while the practice
 * is open, and some are already taken, picked from the date so the same day
 * always shows the same times. Swap this for a call to your booking system.
 */
import { formatTime, type TimeGroup } from './blocks/booking-form';
import { HOURS } from './content';

/**
 * "8:45 AM" from `08:45`, with a no-break space before AM or PM, so a time
 * never splits across two lines.
 */
export const clockTime = (time: string) =>
  formatTime(time).replace(/\s/g, '\u00a0');

const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const timeOf = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Whether the practice is shut all day. */
export const isClosed = (day: Date) => HOURS[day.getDay()][1] === null;

/** Today's hours, as the top bar says them. */
export function hoursOn(day: Date) {
  const [, open, close] = HOURS[day.getDay()];
  return open && close ? { open, close } : null;
}

export function openTimes(day: Date): TimeGroup[] {
  const hours = hoursOn(day);
  if (!hours) return [];
  const now = new Date();
  const isToday = day.toDateString() === now.toDateString();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const groups: TimeGroup[] = [
    { label: 'Morning', icon: 'sun', times: [] },
    { label: 'Afternoon', icon: 'cloud-sun', times: [] },
    { label: 'Evening', icon: 'moon', times: [] },
  ];
  // Visits stop an hour before closing, and the team takes lunch from noon
  // to 12:45.
  for (
    let start = minutesOf(hours.open), i = 0;
    start <= minutesOf(hours.close) - 60;
    start += 45, i++
  ) {
    // A visit of up to an hour from here would run into lunch.
    if (start + 60 > 12 * 60 && start < 12 * 60 + 45) continue;
    if (isToday && start <= nowMinutes + 60) continue;
    const taken = (day.getDate() + i) % 4 === 1;
    const group = start < 12 * 60 ? 0 : start < 17 * 60 ? 1 : 2;
    groups[group].times.push({ time: timeOf(start), taken });
  }
  return groups.filter(group => group.times.length > 0);
}

/** The soonest open time from now, for the home page. */
export function nextOpening(from = new Date()) {
  for (let offset = 0; offset < 14; offset++) {
    const day = new Date(from);
    day.setDate(from.getDate() + offset);
    if (isClosed(day)) continue;
    for (const group of openTimes(day)) {
      const slot = group.times.find(time => !time.taken);
      if (slot) return { day, time: slot.time, offset };
    }
  }
  return null;
}
