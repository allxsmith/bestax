// What a bakehouse's people office keeps.

export type TeamId = 'bake' | 'shop' | 'van' | 'off';
/** How somebody is spoken of. */
export type Says = 'she' | 'he' | 'they';

export interface DaysOff {
  from: string;
  to: string;
}
export interface Goal {
  name: string;
  text: string;
  done: number;
  of: number;
}
export interface Person {
  id: string;
  name: string;
  says: Says;
  team: TeamId;
  job: string;
  /** The day they joined, or will. */
  joined: string;
  /** Who looks after their week, by id. */
  lead?: string;
  off: readonly DaysOff[];
  /** Days off taken or booked this year. */
  used: number;
  goals: readonly Goal[];
  checkIn?: { on: string; said: string; answered: string; next: string };
  past: readonly Entry[];
  /** The job whose chair they took. */
  chair?: string;
}
/** Somebody who has left: only the days, for the count. */
export interface Former {
  joined: string;
  left: string;
}

export interface Job {
  id: string;
  title: string;
  team: TeamId;
  emptySince: string;
  why: string;
  where: string;
  advert: string;
  /** What everybody on a trial shift writes about. */
  questions: readonly [string, string, string];
  /** What an applicant is asked. */
  asks: readonly [string, string, string];
  pay: number;
  /** When its chair got a name. */
  filledOn?: string;
}

/** From the door to the chair. */
export const STAGES = ['New', 'Talk', 'Trial shift', 'Offer'] as const;
export type Stage = (typeof STAGES)[number];
export type MeetKind = 'talk' | 'trial';

export interface Entry {
  on: string;
  what: string;
}
export interface Meet {
  kind: MeetKind;
  on: string;
  at: string;
  /** Who's there from here, by id. */
  with: readonly string[];
}
export const ANSWERS = ['Yes', 'Mostly', 'Not yet'] as const;
export type Said = (typeof ANSWERS)[number];
/** One person's words on a talk or a trial shift. They're never added up. */
export interface Note {
  by: string;
  kind: MeetKind;
  answers: readonly { said: Said; saw: string }[];
}
export type Source = 'site' | 'window' | 'college' | 'known';

export interface Applicant {
  id: string;
  name: string;
  says: Says;
  job: string;
  stage: Stage;
  applied: string;
  from: Source;
  /** Who here knows them, by id. */
  knownBy?: string;
  told: readonly [string, string, string];
  /** Since when they've been waiting to hear. Nothing when it's their turn. */
  waitingSince?: string;
  /** Somebody has read it, so an answer can be written. */
  isRead: boolean;
  meets: readonly Meet[];
  notes: readonly Note[];
  reminded: readonly string[];
  past: readonly Entry[];
  offer?: { pay: number; start: string; by: string };
  hasSaidYes?: boolean;
  /** How it ended. */
  ended?: { on: string; how: 'no' | 'withdrew' | 'seated' };
}

export interface Request extends DaysOff {
  id: string;
  who: string;
  note: string;
  /** The day and time it's wanted by. */
  by: string;
  at: string;
  /** Somebody who could swap, by id. */
  swap?: string;
  state: 'asked' | 'checking' | 'yes' | 'no';
}

export interface Change {
  id: string;
  who: string;
  what: 'Pay' | 'Job' | 'Hours';
  now: string;
  next: string;
  from: string;
  by: string;
  why: string;
  /** Who has to say yes, in order, and how many have. */
  needs: readonly string[];
  yeses: number;
}

export interface Office {
  people: readonly Person[];
  jobs: readonly Job[];
  applicants: readonly Applicant[];
  requests: readonly Request[];
  changes: readonly Change[];
  /** What's ticked off for somebody new, as `person/task`. */
  ticked: readonly string[];
  /** Who has been nudged, as `person/who`. */
  nudged: readonly string[];
}
