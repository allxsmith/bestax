// The times an agent can show a home, made up from the hours they work so the
// form has something real to show. Swap it for a call to your calendar.
import type { TimeGroup } from '../blocks/booking-form';

/** How long a tour takes, in minutes. */
export const TOUR_MINUTES = 30;

/** Nobody shows homes on a Sunday, on December 25 or on January 1. */
export const isClosed = (day: Date) =>
  day.getDay() === 0 ||
  (day.getMonth() === 11 && day.getDate() === 25) ||
  (day.getMonth() === 0 && day.getDate() === 1);

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function openTimes(day: Date): TimeGroup[] {
  if (isClosed(day)) return [];
  const now = new Date();
  const today = day.toDateString() === now.toDateString();
  const soonest = today ? now.getHours() * 60 + now.getMinutes() + 60 : 0;
  const groups: TimeGroup[] = [
    { label: 'Morning', icon: 'sun', times: [] },
    { label: 'Afternoon', icon: 'cloud-sun', times: [] },
  ];
  // From nine to half past four, with an hour for lunch at noon.
  for (let at = 9 * 60, i = 0; at <= 16 * 60 + 30; at += 30, i++) {
    if (at < soonest || (at >= 12 * 60 && at < 13 * 60)) continue;
    groups[at < 12 * 60 ? 0 : 1].times.push({
      time: clock(at),
      // Picked from the date, so a day always shows the same times.
      taken: (day.getDate() * 3 + i) % 4 === 1,
    });
  }
  return groups.filter(group => group.times.length > 0);
}

export const isoDay = (day: Date) =>
  `${String(day.getFullYear())}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;

export const dayOf = (iso: string) => new Date(`${iso}T12:00:00`);
