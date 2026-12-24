// Joining: what a visitor can join on, when an intro can be, what is due at
// the first visit, and a join as the form hands it on. No React.
import { COACHES, FREE_CLASS, PLANS, type Coach } from './content';
import type { TimeGroup } from './blocks/booking-form';
import { hoursOn } from './week';

export type Period = 'monthly' | 'yearly';

/** A plan's name as the address and the form write it: `off-peak`. */
export const planKey = (name: string) => name.toLowerCase().replace(/ /g, '-');

/** What to join on: the memberships, then the free class alone. */
export const CHOICES = [
  ...PLANS.map(plan => ({ ...plan, key: planKey(plan.name) })),
  { ...FREE_CLASS, key: 'free', price: 0, popular: false },
];

export const choiceOf = (key: string | null) =>
  CHOICES.find(choice => choice.key === key) ??
  CHOICES.find(choice => choice.popular) ??
  CHOICES[0];

export type Choice = ReturnType<typeof choiceOf>;

/** What a choice costs each time it is paid, in dollars. A year is ten months. */
export const dueFor = (choice: Choice, period: Period) =>
  period === 'yearly' ? choice.price * 10 : choice.price;

/** "$69 a month", "$690 a year", or "Free". */
export const priceWords = (choice: Choice, period: Period) =>
  choice.price
    ? `$${dueFor(choice, period)} a ${period === 'yearly' ? 'year' : 'month'}`
    : 'Free';

/** A coach is on intros each day, in turn. */
export const introCoach = (day: Date): Coach =>
  COACHES[day.getDate() % COACHES.length];

const INTROS: TimeGroup[] = [
  {
    label: 'Morning',
    icon: 'sun',
    times: [{ time: '06:30' }, { time: '08:00' }, { time: '11:00' }],
  },
  {
    label: 'Afternoon and evening',
    icon: 'moon',
    times: [{ time: '12:00' }, { time: '17:00' }, { time: '18:00' }],
  },
];

/** The intro times on a day while the club is open, with some already taken. */
export function introTimes(day: Date): TimeGroup[] {
  const hours = hoursOn(day);
  return INTROS.map(group => ({
    ...group,
    times: group.times
      .filter(({ time }) => hours && time >= hours.open)
      .map(({ time }, i) => ({
        time,
        taken: (day.getDate() * 3 + i + Number(time.slice(0, 2))) % 5 === 0,
      })),
  }));
}

/** What the form hands to the page that says someone has joined. */
export interface Joining {
  id: string;
  choice: string;
  period: Period;
  firstName: string;
  email: string;
  day: Date;
  time: string;
}

/** Whose membership the last page shows when nobody has joined yet. */
export function exampleJoining(): Joining {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  do day.setDate(day.getDate() + 1);
  while (!hoursOn(day) || day.getDay() !== 1);
  return {
    id: 'example',
    choice: 'unlimited',
    period: 'monthly',
    firstName: 'Sam',
    email: 'sam.rivera@example.com',
    day,
    time: '17:00',
  };
}

/** `SY-04812`, the same for the same join. */
export const memberNumber = (id: string) =>
  `SY-${String([...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9000, 7) + 1000).padStart(5, '0')}`;
