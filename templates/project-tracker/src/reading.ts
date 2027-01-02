import type { Board, Goal, Shelf, Stage, Thing } from './board';
import {
  capital,
  daysOn,
  firstName,
  longDay,
  many,
  monthDay,
  weekday,
  workdays,
} from './write';

/** Works out everything the pages say, so that they agree with each other. */

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

export const STAGES: Stage[] = ['todo', 'doing', 'check', 'done'];
export const STAGE_NAMES: Record<Stage, string> = {
  todo: 'Not started',
  doing: 'In hand',
  check: 'Being checked',
  done: 'Done',
};

export const daysIn = (things: Thing[]) => sum(things.map(({ days }) => days));

/** The days of it that are done. */
export const didOf = (thing: Thing) =>
  thing.stage === 'done' ? thing.days : thing.did;

export const thingOf = (board: Board, n: number) =>
  board.things.find(thing => thing.n === n);
export const personOf = (board: Board, id: string) =>
  board.people.find(person => person.id === id)!;
export const areaOf = (board: Board, id: string) =>
  board.areas.find(area => area.id === id)!;
export const shelfOf = (board: Board, id: number | null) =>
  board.shelves.find(shelf => shelf.id === id);

/** The shelf today is on, or the nearest one there is. */
export const currentShelf = (board: Board) =>
  board.shelves.find(({ ends }) => ends >= board.now.date) ??
  board.shelves.at(-1)!;
export const shelfAfter = (board: Board, shelf: Shelf) =>
  board.shelves[board.shelves.indexOf(shelf) + 1];

/** The shelf a due day belongs to. The last one holds what's due by the opening. */
export const shelfFor = (board: Board, due: string | null) =>
  due === null
    ? undefined
    : (board.shelves.find(({ ends }) => due <= ends) ??
      (due <= opening(board).date ? board.shelves.at(-1) : undefined));

/** The working days the team has for a shelf. A person's are for two weeks. */
export const roomOf = (board: Board, shelf: Shelf) =>
  Math.round(
    (sum(board.people.map(({ days }) => days)) *
      workdays(shelf.starts, shelf.ends).length) /
      10
  );

export const isLate = (board: Board, thing: Thing) =>
  thing.stage !== 'done' && thing.due !== null && thing.due < board.now.date;

/** What it still waits for. */
export const needsFirst = (board: Board, thing: Thing) =>
  thing.stage === 'done'
    ? []
    : thing.after
        .map(n => thingOf(board, n))
        .filter(other => other !== undefined)
        .filter(({ stage }) => stage !== 'done');

/** What can't go on until it's finished. */
export const waitingFor = (board: Board, thing: Thing) =>
  thing.stage === 'done'
    ? []
    : board.things.filter(
        other => other.stage !== 'done' && other.after.includes(thing.n)
      );

const RANK: Record<Stage, number> = { done: 0, check: 1, doing: 1, todo: 2 };

/**
 * A shelf's books from left to right, what's done first. Everything from the
 * first one past the bookend comes off.
 */
export function layShelf(board: Board, shelf: Shelf) {
  const books = board.things
    .filter(thing => thing.shelf === shelf.id)
    .sort((a, b) => RANK[a.stage] - RANK[b.stage]);
  const room = roomOf(board, shelf);
  let used = 0;
  const first = books.findIndex(({ days }) => (used += days) > room);
  const on = first < 0 ? books : books.slice(0, first);
  const off = first < 0 ? [] : books.slice(first);
  const total = daysIn(books);
  return {
    books,
    on,
    off,
    room,
    total,
    over: Math.max(0, total - room),
    free: Math.max(0, room - total),
  };
}

/** Each person's share of a shelf, against the days they have. */
export const loads = (board: Board, shelf: Shelf) =>
  board.people.map(person => {
    const things = layShelf(board, shelf).books.filter(
      ({ who }) => who === person.id
    );
    const room = Math.round(
      (person.days * workdays(shelf.starts, shelf.ends).length) / 10
    );
    const days = daysIn(things);
    return {
      person,
      things,
      days,
      room,
      over: Math.max(0, days - room),
      isDone:
        things.length > 0 && things.every(({ stage }) => stage === 'done'),
    };
  });

/** When it's due, as it reads after a name: "was due Friday", "due today". */
export function dueWords(board: Board, thing: Thing) {
  const { due } = thing;
  const today = board.now.date;
  if (thing.stage === 'done') return 'done';
  if (due === null) return 'no date yet';
  if (due < today)
    return `was due ${due >= daysOn(today, -7) ? weekday(due) : monthDay(due)}`;
  if (due === today) return 'due today';
  if (due === daysOn(today, 1)) return 'due tomorrow';
  return `due ${due < daysOn(today, 7) ? weekday(due) : monthDay(due)}`;
}

/** The same as the start of a sentence: "it was due Friday", "it’s due today". */
export function dueSentence(board: Board, thing: Thing) {
  const words = dueWords(board, thing);
  if (words.startsWith('no date')) return `it has ${words}`;
  return words.startsWith('was') ? `it ${words}` : `it’s ${words}`;
}

/** What a screen reader says for a book. */
export const spoken = (board: Board, thing: Thing) =>
  [
    thing.title,
    many(thing.days, 'day'),
    firstName(personOf(board, thing.who).name),
    thing.stage === 'done' ? null : STAGE_NAMES[thing.stage].toLowerCase(),
    thing.did && thing.stage !== 'done' ? `${thing.did} done` : null,
    dueWords(board, thing),
    needsFirst(board, thing).length ? 'needs something else first' : null,
  ]
    .filter(Boolean)
    .join(', ');

const byDue = (a: Thing, b: Thing) =>
  (a.due ?? '9999').localeCompare(b.due ?? '9999');

/** Left to do on a shelf, the soonest first. */
export const leftOn = (board: Board, shelf: Shelf) =>
  layShelf(board, shelf)
    .books.filter(({ stage }) => stage !== 'done')
    .sort(byDue);

/** What could be started now, the soonest first. */
export const firstThings = (board: Board) =>
  leftOn(board, currentShelf(board)).filter(
    thing => thing.stage === 'todo' && !needsFirst(board, thing).length
  );

/** Why something comes first, in a sentence or two. */
export function reasonFor(board: Board, thing: Thing) {
  const waiting = waitingFor(board, thing);
  const why =
    thing.why ??
    (waiting.length ? `“${waiting[0]!.title}” waits for it.` : undefined);
  return `${capital(dueWords(board, thing))}.${why ? ` ${why}` : ''}`;
}

/** What others wait for, the late ones first and then the longest wait. */
export const inTheWay = (board: Board) =>
  board.things
    .map(thing => ({ thing, days: daysIn(waitingFor(board, thing)) }))
    .filter(({ days }) => days > 0)
    .sort(
      (a, b) =>
        Number(isLate(board, b.thing)) - Number(isLate(board, a.thing)) ||
        b.days - a.days
    );

/** Work done against an even pace, over one shelf or all of them. */
export function progress(board: Board, shelf?: Shelf) {
  const from = shelf?.starts ?? board.shelves[0]!.starts;
  const to = shelf?.ends ?? board.shelves.at(-1)!.ends;
  const days = workdays(from, to);
  const things = board.things.filter(each =>
    shelf ? each.shelf === shelf.id : each.shelf !== null
  );
  const all = daysIn(things);
  const goal = shelf ? Math.min(roomOf(board, shelf), all) : all;
  const worked = board.worked.filter(({ date }) => date >= from && date <= to);
  // Today counts once there's something to count.
  const shown = worked.filter(
    ({ date, days: done }) => date < board.now.date || done > 0
  );
  const done = sum(worked.map(({ days: each }) => each));
  const pace = (goal * shown.length) / days.length;
  let soFar = 0;
  return {
    all,
    goal,
    done,
    pace,
    gap: Math.round(Math.abs(done - pace)),
    isBehind: Math.round(pace - done) > 0,
    last: shown.at(-1),
    /** Whether the last day did better than an even one. */
    isCatchingUp: (shown.at(-1)?.days ?? 0) > goal / days.length,
    left: Math.max(0, goal - done),
    daysLeft: days.filter(day => day >= board.now.date).length,
    ends: to,
    points: days.map((day, index) => {
      const point = shown.find(({ date }) => date === day);
      if (point) soFar += point.days;
      return {
        day,
        done: point ? soFar : null,
        pace: (goal * (index + 1)) / days.length,
      };
    }),
  };
}

export const opening = (board: Board): Goal => board.goals.at(-1)!;
export const goalOn = (board: Board, day: string) =>
  board.goals.find(({ date }) => date === day);

/** The goal something is part of: the first one on or after the day it's due. */
export const goalFor = (board: Board, thing: Thing) =>
  board.goals.find(({ date }) => thing.due !== null && date >= thing.due);

/** The day from today on with the most due. */
export function busiestDay(board: Board) {
  const counts = new Map<string, number>();
  for (const { due, stage, shelf } of board.things)
    if (due && shelf !== null && stage !== 'done' && due >= board.now.date)
      counts.set(due, (counts.get(due) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0];
}

export const dayAndGoal = ({ name, date }: Goal) => `${name}, ${longDay(date)}`;
