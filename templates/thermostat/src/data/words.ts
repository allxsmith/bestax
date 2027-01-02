/** How a figure is written, in the unit and the clock a person picked. */
import { minutesOf } from '../stat/time';
import { useSettings } from './settings';

const toUnit = (fahrenheit: number, unit: 'f' | 'c') =>
  unit === 'f' ? fahrenheit : ((fahrenheit - 32) * 5) / 9;
const fromUnit = (degrees: number, unit: 'f' | 'c') =>
  unit === 'f' ? degrees : (degrees * 9) / 5 + 32;
/** Minus nothing is nothing. */
const whole = (value: number) => Math.round(value) || 0;

const clockIn = (minutes: number, clock: '12' | '24', isShort: boolean) => {
  const all = Math.round(minutes) % (24 * 60);
  const hour = Math.floor(all / 60);
  const rest = String(all % 60).padStart(2, '0');
  if (clock === '24') return `${String(hour).padStart(2, '0')}:${rest}`;
  const figures =
    isShort && rest === '00'
      ? `${hour % 12 || 12}`
      : `${hour % 12 || 12}:${rest}`;
  return `${figures} ${hour < 12 ? 'AM' : 'PM'}`;
};

const inMinutes = (at: Date | number) =>
  typeof at === 'number' ? at : minutesOf(at);

export function useWords() {
  const {
    settings: { unit, clock, price },
  } = useSettings();
  return {
    unit,
    hourFormat: clock,
    /** A temperature, such as "68°". */
    degrees: (fahrenheit: number) => `${whole(toUnit(fahrenheit, unit))}°`,
    /** A difference between two, which has no freezing point to take off. */
    apart: (fahrenheit: number) => {
      const many = whole(unit === 'f' ? fahrenheit : (fahrenheit * 5) / 9);
      return `${many}°`;
    },
    /** What's between two temperatures as they're printed, so the three agree. */
    between: (one: number, other: number) =>
      whole(toUnit(one, unit)) - whole(toUnit(other, unit)),
    /** A whole degree of the unit picked, up or down, in °F. */
    turn: (fahrenheit: number, by: number) =>
      fromUnit(whole(toUnit(fahrenheit, unit)) + by, unit),
    /** The same, for a difference. */
    widen: (fahrenheit: number, by: number) =>
      unit === 'f'
        ? fahrenheit + by
        : ((whole((fahrenheit * 5) / 9) + by) * 9) / 5,
    /** "7:40 PM", of a moment or of minutes after midnight. */
    clock: (at: Date | number) => clockIn(inMinutes(at), clock, false),
    /** "10 PM" where there are no minutes to say. */
    hour: (at: Date | number) => clockIn(inMinutes(at), clock, true),
    /** What some kWh came to. */
    cost: (kwh: number, cents = false) => dollars(kwh * price, cents),
    price,
  };
}
export type Words = ReturnType<typeof useWords>;

export const dollars = (value: number, cents = false) =>
  value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });

export const kwh = (value: number) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

const dated = (options: Intl.DateTimeFormatOptions) => (date: Date) =>
  date.toLocaleDateString('en-US', options);
export const weekday = dated({ weekday: 'long' });
export const shortWeekday = dated({ weekday: 'short' });
/** "January 19". */
export const longDay = dated({ month: 'long', day: 'numeric' });
/** "Jan 19". */
export const shortDay = dated({ month: 'short', day: 'numeric' });
export const monthName = dated({ month: 'long' });
export const shortMonth = dated({ month: 'short' });

export const count = (many: number, one: string, more = `${one}s`) =>
  `${many} ${many === 1 ? one : more}`;
