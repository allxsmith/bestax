/**
 * Everything the site asks of whatever keeps the diary. The pages know this
 * type and nothing else, so a real diary is an object of it, put in the one
 * line of ./index.ts.
 */
export interface Visits {
  /** The times still free, soonest first. */
  times(): Promise<Slot[]>;
  /** Books a time. Throws `TimeGone` when somebody else has just taken it. */
  book(request: Request): Promise<Visit>;
  /** Moves a visit to another free time. Throws `TimeGone` too. */
  change(id: string, slotId: string): Promise<Visit>;
  /** One visit, or null when there's none by that id. */
  find(id: string): Promise<Visit | null>;
  /** Where the van is, or null until the plumber has set off. */
  where(id: string): Promise<Round | null>;
}

/** A time somebody can come. */
export interface Slot {
  id: string;
  start: Date;
  end: Date;
  /** A plumber's id, from site.ts. */
  plumber: string;
}

export interface Request {
  slotId: string;
  /** The ids of the jobs, from prices.ts. */
  jobs: string[];
  name: string;
  phone: string;
  address: string;
  town: string;
  note: string;
}

export interface Visit extends Omit<Request, 'slotId'> {
  id: string;
  slot: Slot;
}

/** The plumber's round on the day of a visit, as far as the visit. */
export interface Round {
  /** When the van was last heard from. */
  at: Date;
  stops: Stop[];
}

export interface Stop {
  id: string;
  time: Date;
  /** The part of town, never somebody else's address. */
  place: string;
  note: string;
  state: 'done' | 'here' | 'next' | 'you';
}

/** The time was free when the page was read, and isn't now. */
export class TimeGone extends Error {
  constructor() {
    super('Somebody has just taken that time.');
    this.name = 'TimeGone';
  }
}
