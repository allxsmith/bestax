import type { TeamId } from './blocks/skelderby-world';
import { mockIncidentStore } from './data/mockIncidentStore.ts';

/** Who an incident is told to. */
export type Reader = 'responders' | 'leaders' | 'customers';

/** What sort of moment it was. Each has its own mark, so color never says it. */
export type Kind = 'began' | 'learned' | 'tried' | 'worked' | 'told';

/** A part of an incident, which runs until the next one begins. */
export type PartId = 'unnoticed' | 'why' | 'stopping' | 'restarting';

/**
 * A moment, written once with the words for each reader. Responders hear of
 * all of them. Leave the others' words out of what isn't theirs to know.
 */
export interface Moment {
  /** The time of day, as `08:04`. */
  at: string;
  kind: Kind;
  team: TeamId;
  responders: string;
  leaders?: string;
  customers?: string;
  /**
   * The part that begins here. `why` begins when somebody noticed, and
   * `stopping` when the cause was found.
   */
  begins?: PartId;
  /**
   * The customers' words here say what caused it. Without one that does, the
   * page says that customers were never told.
   */
  saysWhy?: boolean;
}

/** How things stood at one time while it went on. */
export interface Standing {
  at: string;
  headline: string;
  known: string[];
  unknown: string[];
  crew: { role: string; name: string; team: TeamId; does: string }[];
  next: { team: TeamId; does: string }[];
}

/** Something that will be different. It's due on its finding's day, or its own. */
export interface Change {
  what: string;
  team: TeamId;
  finding?: string;
  due?: string;
  isDone?: boolean;
}

interface Basics {
  id: string;
  /** The day, as `2027-04-09`. */
  day: string;
  title: string;
  /** What to call it inside a sentence. */
  called: string;
  /** Why it lasted as long as it did, after "because". */
  lastedBecause: string;
}

/** An incident told in full, moment by moment. */
export interface FullIncident extends Basics {
  /**
   * At least one, in the order they happened. A time earlier than the one
   * before it is the next day's, so none is a whole day after the last.
   */
  moments: Moment[];
  /** How anyone knows when it began. */
  startNote: string;
  partNotes: Record<PartId, string>;
  standing: Standing;
  changes: Change[];
  /** Boats that left late: when they should have left, and when they did. */
  late: { due: string; left: string }[];
  checkedByHand: number;
  missedBoat: number;
  /** What those figures can't count. */
  uncounted: string;
  /** Who decides whether customers hear more. */
  tellsCustomers: TeamId;
}

/** An incident small enough to tell in three lines. */
export interface ShortIncident extends Basics {
  minutes: number;
  team: TeamId;
  happened: string;
  why: string;
  fixed: string;
  finding?: string;
}

export type Incident = FullIncident | ShortIncident;

/** All that Bucketrow asks of an incident tool. Nothing else in the app knows which one it is. */
export interface IncidentStore {
  /** Every incident, the newest first. */
  incidents(): Promise<Incident[]>;
}

/** The incident tool the app reads. Put your own here. */
export const incidentStore: IncidentStore = mockIncidentStore;
