/**
 * What the demo remembers while it's open: bookings, requests, time off and
 * the rest. It lives in the page and a reload starts the day again. Swap the
 * actions at the bottom for calls to your own API.
 */
import { useSyncExternalStore } from 'react';
import { REQUESTS, askOf, type AskId, type Request } from './asks';
import { BOOKINGS, type Booking } from './bookings';
import { isWeekend, workdaysFrom } from './clock';
import { NEWS, type Post } from './news';
import { ME, type Team } from './people';

export interface Leave {
  id: string;
  who: string;
  from: string;
  to: string;
  state: 'asked' | 'booked' | 'no';
  note?: string;
}

export interface Draft {
  title: string;
  body: string;
  teams: Team[];
  asksRead: boolean;
  toPhones: boolean;
  takesReplies: boolean;
}

export interface State {
  /** Off takes Casey's desk out of the floor, the directory and the search. */
  showsDesk: boolean;
  /** A desk other than the usual one, by day. */
  desks: Record<string, string>;
  bookings: Booking[];
  requests: Request[];
  leave: Leave[];
  posts: Post[];
  /** A news post not sent yet. */
  draft: Draft | null;
  /** The posts and handbook pages Casey has said they've read. */
  read: string[];
  /** The to-do items that are dealt with. */
  done: string[];
  /** The notices that have been looked at. */
  seen: string[];
  courses: string[];
  /** Who Casey has said hello to. */
  hellos: string[];
}

const START: State = {
  showsDesk: true,
  desks: {},
  bookings: BOOKINGS,
  requests: REQUESTS,
  leave: [
    {
      id: 'l1',
      who: 'ottoline-grieve',
      from: '2027-07-05',
      to: '2027-07-09',
      state: 'booked',
    },
    {
      id: 'l2',
      who: 'priya-lanyon',
      from: '2027-07-21',
      to: '2027-07-30',
      state: 'asked',
      note: 'My sister is getting married. I’ll have the August repeats done first.',
    },
    {
      id: 'l3',
      who: ME,
      from: '2027-08-12',
      to: '2027-08-16',
      state: 'booked',
    },
  ],
  posts: NEWS,
  draft: null,
  read: [],
  done: [],
  seen: [],
  courses: [],
  hellos: [],
};

let state = START;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const set = (change: Partial<State>) => {
  state = { ...state, ...change };
  listeners.forEach(listener => listener());
};
const withOne = (list: string[], id: string) =>
  list.includes(id) ? list : [...list, id];

/** The demo's state, read again whenever it changes. */
export const useStore = () => useSyncExternalStore(subscribe, () => state);

/** The same, for a form's rules to check against as it's sent. */
export const getState = () => state;

let made = 0;
const newId = (kind: string) => `${kind}-new-${++made}`;

/* ---- The days ---- */

const ALL_DAYS = 25;
const TAKEN = 11;

/** Casey's year of time off, in days. */
export function daysOf(leave: Leave[]) {
  const count = (wanted: Leave['state']) =>
    leave
      .filter(({ who, state: now }) => who === ME && now === wanted)
      .reduce((sum, { from, to }) => sum + workdaysFrom(from, to).length, 0);
  const booked = count('booked');
  const asked = count('asked');
  return {
    taken: TAKEN,
    booked,
    asked,
    left: ALL_DAYS - TAKEN - booked - asked,
  };
}

/** Who is away on a day, or would be. */
export const awayOn = (leave: Leave[], day: string) =>
  isWeekend(day)
    ? []
    : leave.filter(
        ({ from, to, state: now }) => now !== 'no' && day >= from && day <= to
      );

/* ---- What you can do ---- */

export const showDesk = (showsDesk: boolean) => set({ showsDesk });

export const bookDesk = (day: string, desk: string) =>
  set({ desks: { ...state.desks, [day]: desk } });
export function giveUpDesk(day: string) {
  const desks = { ...state.desks };
  delete desks[day];
  set({ desks });
}

export function bookRoom(booking: Omit<Booking, 'id' | 'isMine'>) {
  const id = newId('booking');
  set({ bookings: [...state.bookings, { ...booking, id, isMine: true }] });
  return id;
}
export const cancelBooking = (id: string) =>
  set({ bookings: state.bookings.filter(booking => booking.id !== id) });

export function sendRequest(ask: AskId, title: string, more?: string) {
  const to = askOf(ask)!;
  const id = newId('request');
  set({
    requests: [
      {
        id,
        title,
        ask,
        icon: to.icon,
        stage: 0,
        word: to.first,
        sent: 'Sent just now',
        more,
        notes: [],
      },
      ...state.requests,
    ],
  });
  return id;
}
export const addNote = (id: string, note: string) =>
  set({
    requests: state.requests.map(request =>
      request.id === id
        ? { ...request, notes: [...request.notes, note] }
        : request
    ),
  });

export function askForLeave(from: string, to: string, note?: string) {
  const id = newId('leave');
  set({
    leave: [...state.leave, { id, who: ME, from, to, state: 'asked', note }],
  });
  return id;
}
export const answerLeave = (id: string, answer: 'booked' | 'no') =>
  set({
    leave: state.leave.map(each =>
      each.id === id ? { ...each, state: answer } : each
    ),
    done: withOne(state.done, 'priya'),
  });
export const cancelLeave = (id: string) =>
  set({ leave: state.leave.filter(each => each.id !== id) });

export function addPost(post: Omit<Post, 'id' | 'who' | 'when'>) {
  const id = newId('news');
  set({
    posts: [{ ...post, id, who: ME, when: 'Just now' }, ...state.posts],
    draft: null,
  });
  return id;
}
export const saveDraft = (draft: State['draft']) => set({ draft });
export const addReply = (id: string, text: string) =>
  set({
    posts: state.posts.map(post =>
      post.id === id
        ? {
            ...post,
            replies: [
              ...(post.replies ?? []),
              { id: newId('reply'), who: ME, text },
            ],
          }
        : post
    ),
  });

export const sayRead = (id: string) =>
  set({
    read: withOne(state.read, id),
    done: id === 'kiln-safety' ? withOne(state.done, 'kiln') : state.done,
  });
export const finish = (id: string) => set({ done: withOne(state.done, id) });
export const seeNotices = (ids: string[]) =>
  set({ seen: ids.reduce(withOne, state.seen) });
export const joinCourse = (id: string) =>
  set({ courses: withOne(state.courses, id) });
export const leaveCourse = (id: string) =>
  set({ courses: state.courses.filter(each => each !== id) });
export const sayHello = (id: string) =>
  set({ hellos: withOne(state.hellos, id) });
