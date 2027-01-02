import { z } from 'zod';
import { hub } from '../hub';
import { keep, useKept } from '../home/kept';
import { clockOf } from '../home/time';

/** What starts a routine. */
export const WHENS = {
  time: 'a time',
  sunset: 'sunset',
  sunrise: 'sunrise',
  leak: 'a sensor gets wet',
  hand: 'you turn it on',
} as const;

export const DAYS = {
  every: {
    label: 'every night',
    list: 'Every night',
    days: [0, 1, 2, 3, 4, 5, 6],
  },
  weekdays: { label: 'weekdays', list: 'Weekdays', days: [1, 2, 3, 4, 5] },
  weekends: { label: 'weekends', list: 'Weekends', days: [0, 6] },
  school: {
    label: 'school nights',
    list: 'School nights',
    days: [0, 1, 2, 3, 4],
  },
} as const;

export const WHO = {
  home: 'someone’s home',
  away: 'everyone’s out',
  any: 'anyone’s home or not',
} as const;

export const UNLESS = {
  never: 'nothing stops it',
  late: 'Up late is on',
  guests: 'Guests is on',
} as const;

const keysOf = <T extends object>(of: T) =>
  Object.keys(of) as [keyof T & string, ...(keyof T & string)[]];

const routine = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string(),
  isOn: z.boolean(),
  when: z.enum(keysOf(WHENS)),
  /** "22:30", for one that starts at a time. */
  time: z.string().regex(/^\d\d:\d\d$/),
  days: z.enum(keysOf(DAYS)),
  who: z.enum(keysOf(WHO)),
  unless: z.enum(keysOf(UNLESS)),
  /** Steps by id, in order. */
  steps: z.array(z.string()),
});
export type Routine = z.output<typeof routine>;

const START: Routine[] = [
  {
    id: 'morning',
    name: 'Morning',
    icon: 'sun',
    isOn: true,
    when: 'time',
    time: '06:30',
    days: 'weekdays',
    who: 'home',
    unless: 'never',
    steps: ['heat-up', 'blinds-up', 'kitchen-on'],
  },
  {
    id: 'porch-at-sunset',
    name: 'Porch at sunset',
    icon: 'cloud-sun',
    isOn: true,
    when: 'sunset',
    time: '18:41',
    days: 'every',
    who: 'any',
    unless: 'never',
    steps: ['porch-on'],
  },
  {
    id: 'ottos-bedtime',
    name: 'Otto’s bedtime',
    icon: 'bed',
    isOn: true,
    when: 'time',
    time: '20:00',
    days: 'school',
    who: 'home',
    unless: 'never',
    steps: ['otto-dim'],
  },
  {
    id: 'lock-up',
    name: 'Lock up',
    icon: 'lock',
    isOn: true,
    when: 'time',
    time: '22:30',
    days: 'every',
    who: 'home',
    unless: 'late',
    steps: ['garage-close', 'front-lock', 'lamps-down', 'blinds-down'],
  },
  {
    id: 'night',
    name: 'Night',
    icon: 'moon',
    isOn: true,
    when: 'time',
    time: '23:00',
    days: 'every',
    who: 'any',
    unless: 'never',
    steps: ['heat-down', 'bedroom-off'],
  },
  {
    id: 'while-were-away',
    name: 'While we’re away',
    icon: 'suitcase-rolling',
    isOn: false,
    when: 'hand',
    time: '20:00',
    days: 'every',
    who: 'away',
    unless: 'never',
    steps: ['heat-down', 'plugs-off', 'front-lock', 'garage-close'],
  },
  {
    id: 'leak',
    name: 'Leak',
    icon: 'droplet',
    isOn: true,
    when: 'leak',
    time: '00:00',
    days: 'every',
    who: 'any',
    unless: 'never',
    steps: ['tap-off', 'lamps-all'],
  },
];

const routines = keep<Routine[]>('routines', z.array(routine), START);
const FRESH = {
  day: '',
  skipped: [] as string[],
  isUpLate: false,
  hasGuests: false,
};
/** Routines left out of tonight, and the switches that hold some back. */
const tonight = keep(
  'tonight',
  z.object({
    /** The day it's for. Another day starts afresh. */
    day: z.string(),
    skipped: z.array(z.string()),
    isUpLate: z.boolean(),
    hasGuests: z.boolean(),
  }),
  FRESH
);

export function useRoutines() {
  const [list, set] = useKept(routines);
  const [kept, setNight] = useKept(tonight);
  const day = hub.now().toDateString();
  const night = kept.day === day ? kept : FRESH;
  return {
    routines: list,
    tonight: night,
    changeTonight: (next: Partial<typeof night>) =>
      setNight(was => ({ ...(was.day === day ? was : FRESH), ...next, day })),
    change: (id: string, next: Partial<Routine>) =>
      set(was => was.map(one => (one.id === id ? { ...one, ...next } : one))),
    add: (next: Routine) => set(was => [...was, next]),
    remove: (id: string) => set(was => was.filter(one => one.id !== id)),
  };
}

const short = (time: string) => clockOf(time).replace(/ [AP]M$/, '');

/** "Weekdays at 6:30", under a routine's name in a list. */
export function whenOf({ when, time, days }: Routine, sunset: string): string {
  switch (when) {
    case 'time':
      return `${DAYS[days].list} at ${short(time)}`;
    case 'sunset':
      return `${days === 'every' ? 'Every day' : DAYS[days].list}, ${sunset} today`;
    case 'sunrise':
      return `${days === 'every' ? 'Every day' : DAYS[days].list} at sunrise`;
    case 'leak':
      return 'When a sensor gets wet';
    case 'hand':
      return 'When you turn it on';
  }
}
