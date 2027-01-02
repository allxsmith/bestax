/**
 * Everything the pages know about the work, and the one way they change it.
 * A day is written '2027-05-17', and a size is whole working days.
 */

/** Where something stands. */
export type Stage = 'todo' | 'doing' | 'check' | 'done';

export interface Person {
  id: string;
  name: string;
  initials: string;
  job: string;
  /** Behind the initials, dark enough for white words. */
  color: string;
  /** Working days they have in a two-week shelf. */
  days: number;
}

/** A part of the project, with the color its books take. */
export interface Area {
  id: string;
  name: string;
  color: string;
}

/** A stretch of weeks that work is planned into. */
export interface Shelf {
  id: number;
  name: string;
  starts: string;
  ends: string;
}

/** A day something has to be ready by. */
export interface Goal {
  name: string;
  short: string;
  date: string;
}

/** One thing to do: a book on the shelf. */
export interface Thing {
  /** Its number, which its address uses. */
  n: number;
  title: string;
  /** How long it takes. */
  days: number;
  /** Days of it done so far. */
  did: number;
  who: string;
  area: string;
  stage: Stage;
  /** Null while nobody has said when. */
  due: string | null;
  /** What has to be finished first, by number. */
  after: number[];
  /** Null while it waits to be planned. */
  shelf: number | null;
  /** Why it can't wait, in a sentence. */
  why?: string;
}

export interface Finished {
  n: number;
  title: string;
  /** The days it was put down as. */
  guess: number;
  /** The days it took. */
  took: number;
}

export interface Board {
  /**
   * Goes up with each change, so a board that comes late never takes the place
   * of a newer one.
   */
  revision: number;
  project: string;
  /** The moment the board is read at. `time` is minutes after midnight. */
  now: { date: string; time: number };
  /** Who's signed in. */
  you: string;
  people: Person[];
  areas: Area[];
  shelves: Shelf[];
  /** The last of them is the day it opens. */
  goals: Goal[];
  /** In the order they're to be done. */
  things: Thing[];
  /** Days of work finished on each working day so far, oldest first. */
  worked: { date: string; days: number }[];
  /** What's been finished, oldest first. */
  finished: Finished[];
}

export interface Comment {
  who: string;
  date: string;
  text: string;
  /** The name of a file that came with it. */
  file?: string;
}

/** What's inside a book, read when it's opened. */
export interface Story {
  about: string;
  steps: { text: string; isDone: boolean }[];
  talk: Comment[];
  /** Newest first. */
  history: { date: string; what: string }[];
}

/** What can be written in by hand. Without `n` it's something new. */
export interface Draft {
  n?: number;
  title: string;
  days: number;
  who: string;
  area: string;
  due: string | null;
  shelf: number | null;
}

/** Where to put things. What's left out stays as it was. */
export interface Place {
  shelf?: number | null;
  stage?: Stage;
  /** The days of it that are done, to put back what a tick took. */
  did?: number;
  /** The thing it goes in front of, or null for last. */
  before?: number | null;
  /**
   * The day each is due, by its number. Without one, a thing due outside its
   * new shelf is due on that shelf's last day.
   */
  dues?: Record<number, string | null>;
}

/** Write one of these over your own server, and the pages run on it. */
export interface BoardService {
  /** Everything as it stands. */
  list(): Promise<Board>;
  /** Calls back with the board each time something changes, until you call what it returns. */
  watch(onChange: (board: Board) => void): () => void;
  /** One thing's words, steps, talk and history. */
  story(n: number): Promise<Story>;
  /** Writes something new, or changes what's there. Gives back its number. */
  save(draft: Draft): Promise<number>;
  /** Moves one or more to another shelf, pile or place, in the order given. */
  move(things: number[], to: Place): Promise<void>;
  /** Counts one more day of it as done. */
  finishDay(n: number): Promise<void>;
  /** Ticks one of its steps, or takes the tick off. */
  tick(n: number, step: number, isDone: boolean): Promise<void>;
  /** Adds to its talk, with a file if there is one. */
  say(n: number, text: string, file?: File): Promise<void>;
}
