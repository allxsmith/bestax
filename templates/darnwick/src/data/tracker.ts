/**
 * Everything Darnwick reads and changes goes through `Tracker`. The demo's
 * keeps it all in the browser (`browserTracker.ts`). Write one over your own
 * tracker and hand it to `DeskProvider` in `src/Layout.tsx`; the README has a
 * short one over plain fetch.
 */
import type {
  Finding,
  Severity,
  Team,
  TeamId,
} from '../blocks/skelderby-world';

/** A team, with the hours it gives to fixes each week now. */
export interface TeamHours extends Omit<Team, 'hours'> {
  /** What it usually gives. */
  usual: number;
  /** What the plan counts on. */
  hours: number;
}

export interface Fix extends Finding {
  isDone: boolean;
}

/** Days from found to fixed, for each severity. */
export type Promises = Record<Severity, number>;

/** A fix that's finished: what it was thought to take, and what it took. */
export interface PastFix {
  week: number;
  severity: Severity;
  guess: number;
  took: number;
  isLate: boolean;
}

export interface History {
  /** The Monday each week began, as a date. */
  weeks: Date[];
  /** How many findings turned up in each. */
  found: number[];
  fixes: PastFix[];
}

export interface Tracker {
  teams(): Promise<TeamHours[]>;
  findings(): Promise<Fix[]>;
  promises(): Promise<Promises>;
  /** The days each severity has before anyone changes them. */
  usualPromises(): Promise<Promises>;
  history(): Promise<History>;
  setHours(team: TeamId, hours: number): Promise<void>;
  markDone(id: string, isDone: boolean): Promise<void>;
  setPromise(severity: Severity, days: number): Promise<void>;
}
