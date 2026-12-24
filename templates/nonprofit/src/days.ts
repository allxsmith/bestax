// The volunteer days on real dates, and the ones this visitor signed up for,
// kept until the page is loaded again. No React but the hook that reads
// them. A real organization's would come from its calendar.
import { useSyncExternalStore } from 'react';
import type { EventItem } from './blocks/event-list';
import { CAMPAIGN, DAYS, PROGRAMS } from './content';
import type { VolunteerDay } from './types';

/** `2026-12-17` from a date, in the visitor's own time zone. */
const toDay = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** The date a volunteer day falls on, counted from this week's Sunday. */
export function dateOf({ week, weekday }: VolunteerDay, now = new Date()) {
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - now.getDay() + week * 7 + weekday
  );
}

/** The campaign's last day: this year's, or next year's once it's past. */
export function campaignEnd(now = new Date()) {
  const { month, day } = CAMPAIGN.ends;
  const end = new Date(now.getFullYear(), month, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return end < today ? new Date(now.getFullYear() + 1, month, day) : end;
}

/** Whole days until the campaign's last one, which is 0. */
export function daysLeft(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Rounded, since a day the clocks change is an hour off.
  return Math.round((campaignEnd(now).getTime() - today.getTime()) / 86400000);
}

export const dayById = (id?: string) => DAYS.find(day => day.id === id);

const listeners = new Set<() => void>();
let signUps: Record<string, number> = {};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Puts this visitor and whoever is with them on a day's list. */
export function signUpFor(id: string, people: number) {
  signUps = { ...signUps, [id]: people };
  listeners.forEach(listener => listener());
}

/** How many people this visitor has signed up, by the day's id. */
export const useSignUps = () => useSyncExternalStore(subscribe, () => signUps);

/** A volunteer day as the event list shows one, with this visitor counted. */
export function asEvent(day: VolunteerDay, mine: number | undefined) {
  const { icon, tone, day: label } = PROGRAMS[day.program];
  const full = day.taken >= day.cap;
  return {
    id: day.id,
    title: day.title,
    date: toDay(dateOf(day)),
    time: day.time,
    place: day.place,
    text: day.note,
    tag: { label, color: tone, icon },
    note: mine
      ? {
          label: full ? 'On the waitlist' : 'You’re on the list',
          color: 'success' as const,
          icon: 'check',
        }
      : undefined,
    spots: {
      taken: Math.min(day.cap, day.taken + (full ? 0 : (mine ?? 0))),
      cap: day.cap,
    },
  } satisfies EventItem;
}
