/**
 * Everything Owlbarrow reads and changes goes through `LogStore`. The demo's
 * keeps what's changed in the browser (`browserStore.ts`). Write one over your
 * own log store and hand it to `WatchProvider` in `src/Layout.tsx`; the README
 * has a short one over plain fetch.
 */
import type { ServiceId, Severity, TeamId } from '../blocks/skelderby-world';

/** Something that sends lines: a service, or a set of readers. */
export interface LogSource {
  id: string;
  name: string;
  about: string;
  /** What it's called inside a sentence, such as "the doors". */
  called: string;
  /** What its lines say that no other source does. */
  tells?: string;
  service: ServiceId;
  /** Minutes without a line before it counts as silent. */
  quiet: number;
  /** Says hello every minute, so silence always means something. */
  isSteady?: boolean;
  /** What to do when it falls silent, in order. */
  tries?: string[];
}

/** Ten minutes of one source. */
export interface Count {
  time: Date;
  /** The lines that came in then. */
  came: number;
  /** The lines that turned up after all, later. */
  late: number;
  /** A guess from the days before. */
  usual: number;
}

/** One thing to look out for, and the sources it can't work without. */
export interface Watch {
  id: string;
  name: string;
  needs: string[];
  team: TeamId;
}

/** A line from a log, as an alert shows it. */
export interface Line {
  time: Date;
  source: string;
  text: string;
}

export interface Alert {
  id: string;
  title: string;
  watch: string;
  source: string;
  time: Date;
  severity: Severity;
  seen: string;
  lines: Line[];
  /** What would settle it, and where to look. */
  settles: { name: string; text: string }[];
  /** A finding that's true of the same service. */
  finding?: { id: string; text: string };
  /** What a silence at the time leaves open. */
  doubt?: string;
  /** The team that has it, or nobody yet, before the visitor takes it. */
  had: TeamId | null;
  /** Who has it now: that team, the visitor as `me`, or nobody. */
  who: TeamId | 'me' | null;
  /** How it ended, once it's closed. */
  ended: string | null;
}

/** A silence from an earlier day. */
export interface PastSilence {
  source: string;
  day: Date;
  minutes: number;
  told: string;
  /** When the finding it led to is due. */
  due?: Date;
}

export interface LogStore {
  sources(): Promise<LogSource[]>;
  /** The last day of one source in steps of ten minutes, oldest first. */
  counts(source: string): Promise<Count[]>;
  watches(): Promise<Watch[]>;
  /** The last day's alerts. */
  alerts(): Promise<Alert[]>;
  pastSilences(): Promise<PastSilence[]>;
  /** The sources whose silence the visitor has taken. */
  taken(): Promise<string[]>;
  /** The visitor takes an alert, or gives it back to whoever had it. */
  takeAlert(id: string, isTaken: boolean): Promise<void>;
  /** Closes an alert with how it ended, or opens it again with null. */
  closeAlert(id: string, ended: string | null): Promise<void>;
  takeSilence(source: string, isTaken: boolean): Promise<void>;
}
