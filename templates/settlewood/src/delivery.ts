/**
 * When a sofa ordered today can arrive: a weekday once it's made, in the
 * weeks its region takes, in a two-hour window. A mock of a real schedule.
 */
import { formatDay, formatTime, type TimeGroup } from './blocks/booking-form';
import { REGIONS, type Region } from './data';

const addDays = (day: Date, days: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

export const isWeekend = (day: Date) =>
  day.getDay() === 0 || day.getDay() === 6;

const weekdayFrom = (day: Date) => {
  let found = day;
  while (isWeekend(found)) found = addDays(found, 1);
  return found;
};

/** The first and last days a region's delivery is likely, from an order today. */
export function arrival(region: Region, today = new Date()) {
  if (!region.weeks) return null;
  return {
    from: weekdayFrom(addDays(today, region.weeks[0] * 7)),
    to: weekdayFrom(addDays(today, region.weeks[1] * 7)),
  };
}

/** The first day that can be booked. Before a ZIP code is known, the soonest anywhere. */
export const firstDay = (region?: Region) =>
  arrival(region?.weeks ? region : REGIONS[0])!.from;

/** The last: eight weeks after the first. */
export const lastDay = (region?: Region) => addDays(firstDay(region), 56);

const WINDOWS = [
  { icon: 'sun', label: 'Morning', times: ['08:00', '10:00'] },
  { icon: 'cloud-sun', label: 'Midday', times: ['12:00', '14:00'] },
  { icon: 'moon', label: 'Late afternoon', times: ['16:00'] },
];

/** A day's windows by the hour each starts. Some are full, the same ones each visit. */
export const windowsOn = (day: Date): TimeGroup[] =>
  WINDOWS.map((group, row) => ({
    icon: group.icon,
    label: group.label,
    times: group.times.map((time, at) => ({
      time,
      taken: (day.getDate() * 3 + row * 2 + at) % 5 === 0,
    })),
  }));

/** "8:00 AM to 10:00 AM" */
export function windowOf(time: string) {
  const [hours, minutes] = time.split(':');
  const end = `${String(Number(hours) + 2).padStart(2, '0')}:${minutes}`;
  return `${formatTime(time)} to ${formatTime(end)}`;
}

export const deliveryLine = (day: Date, time: string) =>
  `${formatDay(day)}, ${windowOf(time)}`;

export const shortDay = (day: Date) =>
  day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const weeksLine = ([least, most]: readonly [number, number]) =>
  `${least} to ${most} weeks`;
