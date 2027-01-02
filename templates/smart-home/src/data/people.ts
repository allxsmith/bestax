import { z } from 'zod';
import { keep, useKept } from '../home/kept';

export const FAMILY = [
  {
    initials: 'CM',
    name: 'Casey Miller',
    role: 'Runs the house',
    may: 'Everything, and who else gets in',
  },
  {
    initials: 'JM',
    name: 'Juniper Miller',
    role: 'Runs the house',
    may: 'Everything, and who else gets in',
  },
  {
    initials: 'OM',
    name: 'Otto Miller',
    role: 'Lives here, age 9',
    may: 'The front door and his own room. No cameras, no heat.',
  },
] as const;

const pass = z.object({
  id: z.string(),
  name: z.string(),
  note: z.string(),
  /** Days of the week, Sunday 0. */
  days: z.array(z.number().int().min(0).max(6)),
  /** Hours of the day it opens the door between. */
  from: z.number().min(0).max(24),
  to: z.number().min(0).max(24),
  /** The last day it's good, "2027-12-17", or none for no end. */
  until: z.string().nullable(),
  /** Good on its one day only. */
  isOnce: z.boolean(),
  lastUsed: z.string().nullable(),
  /** What the door's reader takes, as a code to scan or four digits. */
  code: z.string(),
  digits: z.string().length(4),
});
export type Pass = z.output<typeof pass>;

const passes = keep<Pass[]>('passes', z.array(pass), [
  {
    id: 'marnie-tull',
    name: 'Marnie Tull',
    note: 'Dog walking',
    days: [1, 2, 3, 4, 5],
    from: 9,
    to: 11,
    until: '2027-12-17',
    isOnce: false,
    lastUsed: 'Today, 9:02 AM',
    code: 'candlewren:front-door:7QK2-MARN-91TD',
    digits: '4027',
  },
  {
    id: 'opal-miller',
    name: 'Opal Miller',
    note: 'Otto’s grandmother',
    days: [0, 1, 2, 3, 4, 5, 6],
    from: 6,
    to: 22,
    until: null,
    isOnce: false,
    lastUsed: 'Sunday, 10:12 AM',
    code: 'candlewren:front-door:3HV8-OPAL-55RC',
    digits: '8816',
  },
  {
    id: 'heat-pump-service',
    name: 'Heat pump service',
    note: 'The yearly check',
    days: [2],
    from: 13,
    to: 15,
    until: '2027-10-12',
    isOnce: true,
    lastUsed: null,
    code: 'candlewren:front-door:9ZW4-PUMP-20LX',
    digits: '5309',
  },
]);

export function usePasses() {
  const [list, set] = useKept(passes);
  return {
    passes: list,
    add: (next: Pass) => set(was => [...was, next]),
    remove: (id: string) => set(was => was.filter(one => one.id !== id)),
  };
}

const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const isWeek = (days: readonly number[]) =>
  days.length === 5 && days.every(day => day > 0 && day < 6);

/** "9 to 11 AM", leaving out the first half of the day when both are in it. */
export function hoursOf({ from, to }: Pick<Pass, 'from' | 'to'>) {
  const half = (hour: number) => (hour % 24 < 12 ? 'AM' : 'PM');
  const number = (hour: number) => {
    const minutes = Math.round((hour % 1) * 60);
    return `${Math.floor(hour) % 12 || 12}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`;
  };
  return half(from) === half(to)
    ? `${number(from)} to ${number(to)} ${half(to)}`
    : `${number(from)} ${half(from)} to ${number(to)} ${half(to)}`;
}

/** "Weekdays, 9 to 11 AM". */
export function goodFor(pass: Pass): string {
  const days = [...pass.days].sort((a, b) => a - b);
  const when =
    days.length === 7
      ? 'Any day'
      : isWeek(days)
        ? 'Weekdays'
        : days.length === 1
          ? LONG[days[0]]
          : days.map(day => SHORT[day]).join(', ');
  return `${pass.isOnce ? `Once, ${when}` : when}, ${hoursOf(pass)}`;
}

/** Whether it opens the door at some hour of `date`. */
export const isGoodOn = (pass: Pass, date: Date) => {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return (
    pass.days.includes(day.getDay()) &&
    (!pass.until || day <= new Date(`${pass.until}T00:00`))
  );
};

export const dayName = (date: Date) => SHORT[date.getDay()];
