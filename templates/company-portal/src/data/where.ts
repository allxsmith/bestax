/** Who sits where on a day, and what the rooms are doing. */
import type { Booking } from './bookings';
import { NOW, TODAY, shortTime, timeWords, weekdayOf } from './clock';
import {
  deskOf,
  floorWith,
  roomOf,
  type Desk,
  type Floor,
  type Room,
} from './floors';
import { ME, PEOPLE, me, type Person } from './people';
import type { State } from './store';

/** The days someone's desk is empty, whatever the week. */
const OUT: Record<string, string> = {
  'ottoline-grieve': 'Friday',
  'sinead-kilbourn': 'Wednesday',
  'esme-quarrie': 'Monday',
};

export interface Seat {
  desk: Desk;
  /** `hidden` is taken by someone who'd rather not say. */
  is: 'free' | 'taken' | 'mine' | 'hidden';
  who?: Person;
}

/** Casey's desk on a day: another one if it's booked, or the usual one. */
export const myDesk = (state: State, day = TODAY) =>
  deskOf(state.desks[day] ?? me.desk)!;

/** Where someone sits on a day, unless they'd rather not say. */
export function deskFor(person: Person, state: State, day = TODAY) {
  if (person.id === ME) return state.showsDesk ? myDesk(state, day) : undefined;
  return person.hidesDesk ? undefined : deskOf(person.desk);
}

export function seatsOn(floor: Floor, state: State, day = TODAY): Seat[] {
  const mine = myDesk(state, day).id;
  return floor.desks.map(desk => {
    if (desk.id === mine)
      return state.showsDesk
        ? { desk, is: 'mine', who: me }
        : { desk, is: 'hidden' };
    const who = PEOPLE.find(
      person =>
        person.id !== ME &&
        person.desk === desk.id &&
        OUT[person.id] !== weekdayOf(day)
    );
    if (!who) return { desk, is: 'free' };
    return who.hidesDesk ? { desk, is: 'hidden' } : { desk, is: 'taken', who };
  });
}

/** `In, desk B1`, `In, kiln hall`, or why not. */
export function whereWords(person: Person, state: State) {
  if (person.away) return { isIn: false, words: person.away };
  const desk = deskFor(person, state);
  if (desk) return { isIn: true, words: `In, desk ${desk.name}` };
  const room = roomOf(person.room);
  return {
    isIn: true,
    words: room ? `In, ${inWords(room)}` : 'In today',
  };
}
/** A room's name inside a sentence. Meeting rooms keep their capital. */
export const inWords = (room: Room) =>
  room.seats ? room.name : room.name.toLowerCase();

/** What's floor-wide to say about a person's spot: `Studio, desk B1`. */
export function spotOf(person: Person, state: State) {
  const desk = deskFor(person, state);
  const place = desk?.id ?? person.room;
  return place && !person.away
    ? { id: place, floor: floorWith(place) }
    : undefined;
}

const inRoom = (bookings: Booking[], room: string) =>
  bookings
    .filter(booking => booking.room === room)
    .sort((a, b) => a.from - b.from);

/** Whether a room is busy now, and what to say about it. */
export function roomNow(room: Room, bookings: Booking[]) {
  if (!room.seats)
    return { isBusy: false, words: room.note ?? '', long: room.note ?? '' };
  const ahead = inRoom(bookings, room.id).filter(({ to }) => to > NOW);
  const now = ahead.find(({ from }) => from <= NOW);
  const next = ahead.find(({ from }) => from > NOW);
  if (now) {
    const words = `Busy until ${shortTime(now.to)}`;
    return { isBusy: true, words, long: `${words}. ${now.title}` };
  }
  if (!next)
    return { isBusy: false, words: 'Free all day', long: 'Free all day' };
  const title = next.isMine ? 'yours' : next.title;
  return {
    isBusy: false,
    words:
      next.from - NOW < 0.5
        ? `${next.title} at ${shortTime(next.from)}`
        : `Free until ${shortTime(next.from)}`,
    long: `Free until ${shortTime(next.from)}, then ${title}`,
  };
}

/** The booking that's in the way of a room, if there is one. */
export const clashIn = (
  bookings: Booking[],
  room: string,
  from: number,
  to: number
) =>
  inRoom(bookings, room).find(
    booking => booking.from < to && booking.to > from
  );

/** Which of these people are in something else then. */
export const busyPeople = (
  bookings: Booking[],
  who: string[],
  from: number,
  to: number
) =>
  who.flatMap(id => {
    const booking = bookings.find(
      each => each.who.includes(id) && each.from < to && each.to > from
    );
    return booking ? [{ id, booking }] : [];
  });

/** The next hour a room and you are both free for: where a booking starts. */
export function nextFree(bookings: Booking[], room: string) {
  const isOpen = (from: number, to: number) =>
    !clashIn(bookings, room, from, to) &&
    busyPeople(bookings, [ME], from, to).length === 0;
  for (let from = 10.5; from < 17; from += 0.5)
    if (isOpen(from, from + 0.5)) {
      const to = !isOpen(from, from + 1) ? from + 0.5 : from + 1;
      return { from, to: Math.min(to, 17) };
    }
  return { from: 16.5, to: 17 };
}

export const bookingWords = ({ from, to }: { from: number; to: number }) =>
  `${shortTime(from)} to ${timeWords(to)}`;
