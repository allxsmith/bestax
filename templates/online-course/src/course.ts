// The student's place in the course: what's done, where each video stopped,
// notes, sights worked and seats saved. It's kept in the browser's
// localStorage, and nowhere else. Swap it for calls to your own API.
import { useSyncExternalStore } from 'react';
import { LESSONS, PARTS } from './lessons';
import type { PlanKey } from './types';

export interface Note {
  /** Seconds into the video. */
  at: number;
  text: string;
}

export interface Student {
  name: string;
  email: string;
  plan: PlanKey;
  /** The lessons finished, by slug. */
  done: string[];
  /** The day the last one was, `2027-02-20`. */
  finished?: string;
  /** Where each video was left, in seconds. */
  left: Record<string, number>;
  notes: Record<string, Note[]>;
  /** Questions asked under each lesson. */
  asked: Record<string, { on: string; text: string }[]>;
  /** The practice sights worked, by their set and id. */
  solved: string[];
  /** How many miles off each sight was, oldest first. */
  off: number[];
  /** The live events with a seat saved, by id. */
  seats: string[];
  review?: { stars: number; text: string };
  /** What Thea said about the last real sight sent in. */
  marked?: { text: string; line: string };
}

/** The last enrollment sent, for the page that follows it. */
export interface Order {
  name: string;
  email: string;
  plan: PlanKey;
  gift?: { name: string; email: string };
}

const slugsOf = (parts: number) =>
  PARTS.slice(0, parts).flatMap(({ lessons }) => lessons.map(l => l.slug));

/** The demo's student, part of the way through part three. */
const CASEY: Student = {
  name: 'Casey Miller',
  email: 'casey@example.com',
  plan: 'feedback',
  done: [
    ...slugsOf(2),
    'what-happens-at-noon',
    'take-the-sight',
    'correct-the-angle',
  ],
  left: { 'find-your-latitude': 500 },
  notes: {
    'find-your-latitude': [
      {
        at: 130,
        text: 'Always use the corrected angle, never the one on the arc.',
      },
      {
        at: 380,
        text: 'Zenith distance is the book name for “how far from overhead.”',
      },
    ],
  },
  asked: {},
  solved: [1, 2, 3, 4, 5, 6, 7, 8].map(n => `read-the-arc/${n}`),
  off: [14, 11, 12, 8, 6, 7, 4, 3],
  seats: [],
  marked: {
    text: 'Good timing. Rock the sextant a little more before you read it, and you’ll lose that last mile.',
    line: 'Sight 2 of 3 · December 18',
  },
};

const newStudent = ({ name, email, plan }: Order): Student => ({
  name,
  email,
  plan,
  done: [],
  left: {},
  notes: {},
  asked: {},
  solved: [],
  off: [],
  seats: [],
});

const KEY = 'noon-sight';

interface Kept {
  student: Student;
  order?: Order;
}

let kept: Kept | undefined;
/** What storage held when `kept` was read from it or written to it. */
let raw: string | null = null;
/** Whether storage refused the last write, so only this page has it. */
let unsaved = false;
const listeners = new Set<() => void>();

const read = () => kept ?? reread();

/** Reads storage again, since another tab may have saved to it. */
function reread(): Kept {
  if (kept && unsaved) return kept;
  try {
    const saved = localStorage.getItem(KEY);
    if (!kept || saved !== raw) {
      raw = saved;
      kept = (saved && (JSON.parse(saved) as Kept)) || { student: CASEY };
    }
  } catch {
    // Storage is blocked or what it holds is broken, so start with Casey.
    kept ??= { student: CASEY };
  }
  return kept;
}

function write(next: Kept) {
  kept = next;
  try {
    raw = JSON.stringify(next);
    localStorage.setItem(KEY, raw);
    unsaved = false;
  } catch {
    // Storage is blocked: the course is kept until the page is closed.
    unsaved = true;
  }
  listeners.forEach(listener => listener());
}

const onStorage = ({ key }: StorageEvent) => {
  if (key !== null && key !== KEY) return;
  reread();
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
};

const useKept = () => useSyncExternalStore(subscribe, read, read);

export const useStudent = () => useKept().student;
export const useOrder = () => useKept().order;

export const getStudent = () => read().student;

/** Changes the record as storage has it now, not as this tab last saw it. */
const change = (part: (now: Student) => Partial<Student>) => {
  const now = reread();
  write({ ...now, student: { ...now.student, ...part(now.student) } });
};

/** A day as `2026-12-23`, on the visitor's own calendar. */
export const dayKey = (day: Date) =>
  [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('-');

/** The day a `2026-12-23` names. */
export function parseDay(key: string) {
  const [year, month, date] = key.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** Enrolls the visitor as a new student, or keeps the demo's for a gift. */
export function enroll(order: Order) {
  write({ student: order.gift ? reread().student : newStudent(order), order });
}

/** Puts the demo's student back as they were. */
export const startOver = () => write({ student: CASEY });

export function setDone(slug: string, done: boolean) {
  if (reread().student.done.includes(slug) === done) return;
  change(now => {
    const next = done
      ? [...now.done, slug]
      : now.done.filter(one => one !== slug);
    return {
      done: next,
      finished: next.length === LESSONS.length ? dayKey(new Date()) : undefined,
    };
  });
}

export function leaveAt(slug: string, seconds: number) {
  const at = Math.floor(seconds);
  if ((reread().student.left[slug] ?? 0) !== at)
    change(({ left }) => ({ left: { ...left, [slug]: at } }));
}

export const addNote = (slug: string, note: Note) =>
  change(({ notes }) => ({
    notes: {
      ...notes,
      [slug]: [...(notes[slug] ?? []), note].sort((a, b) => a.at - b.at),
    },
  }));

export const removeNote = (slug: string, { at, text }: Note) =>
  change(({ notes }) => {
    const list = notes[slug] ?? [];
    const place = list.findIndex(note => note.at === at && note.text === text);
    return {
      notes: { ...notes, [slug]: list.filter((_, i) => i !== place) },
    };
  });

export const ask = (slug: string, text: string) =>
  change(({ asked }) => ({
    asked: {
      ...asked,
      [slug]: [{ on: dayKey(new Date()), text }, ...(asked[slug] ?? [])],
    },
  }));

/** Marks a practice sight worked, with how many miles off it put you. */
export function solve(id: string, miles?: number) {
  if (reread().student.solved.includes(id)) return;
  change(({ solved, off }) => ({
    solved: [...solved, id],
    off: miles === undefined ? off : [...off, miles],
  }));
}

export const setSeat = (id: string, saved: boolean) =>
  change(({ seats }) => {
    const others = seats.filter(seat => seat !== id);
    return { seats: saved ? [...others, id] : others };
  });

export const setReview = (review: Student['review']) =>
  change(() => ({ review }));

/** The first lesson not done yet, or the last one of all. */
export const nextLesson = ({ done }: Student) =>
  LESSONS.find(({ slug }) => !done.includes(slug)) ??
  LESSONS[LESSONS.length - 1];

export const firstName = (name: string) => name.trim().split(/\s+/)[0];
