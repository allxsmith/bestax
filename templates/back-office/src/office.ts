/** Everything the pages read, and the one interface they change it through. */

/** A day as it's kept: 2027-10-04. */
export type Day = string;

export interface Person {
  id: string;
  name: string;
  job: string;
  color: string;
}

/** Something that happened to a record. */
export interface Entry {
  date: Day;
  what: string;
  /** Who did it, by their id. Nobody, when it happened by itself. */
  who?: string;
}

export interface Customer {
  id: string;
  name: string;
  /** What the line has room for. */
  short: string;
  address: string;
  contact: { name: string; phone: string };
  /** How many days late each invoice they've paid was. */
  paidLate: number[];
}

export interface Supplier {
  id: string;
  name: string;
  /** How long they give you to pay, in days. */
  terms: number;
  shipping: number;
}

export interface Thing {
  id: string;
  name: string;
  /** More than one of it, the way a sentence has it. */
  many: string;
  /** Where it's kept, and how to find it there. */
  at: string;
  near: string;
  on: number;
  /** What it's counted in, when that isn't each. */
  unit?: string;
  /** How many go in a week of five days. */
  weekly: number;
  /** Working days until more can be here. */
  lead: number;
  cost: number;
  /** What customers pay. Nothing for what goes into a brush. */
  price?: number;
  /** Who it's bought from. Nobody, when the workshop makes it. */
  supplier?: string;
  /** What one of them is made of, by id. */
  needs?: { id: string; each: number }[];
  /** How many come at a time. */
  batch: number;
  /** How many go in a box. */
  box: number;
  /** More that's already on its way. */
  coming?: { count: number; day: Day };
  /** What was there at the start of each week, oldest first. */
  levels: { day: Day; on: number }[];
  /** Newest first. */
  story: Entry[];
}

/** Money going out on a day. */
export interface Bill {
  id: string;
  short: string;
  full: string;
  amount: number;
  day: Day;
  /** The last day it can be paid. Its own day when it can't wait. */
  latest: Day;
  /** What comes with it, whenever it's paid. */
  brings?: { what: string; day: Day };
  /** The day it was on before somebody moved it. */
  movedFrom?: Day;
}

export interface InvoiceLine {
  /** What it is, by its id in the stock. */
  thing: string;
  count: number;
  each: number;
}

export interface Invoice {
  n: number;
  customer: string;
  lines: InvoiceLine[];
  /** Null while it's a draft. */
  sent: Day | null;
  /** The days they have to pay. */
  terms: number;
  seen?: Day;
  reminded: Day[];
  paid?: Day;
  startedBy: string;
  /** Newest first. */
  story: Entry[];
}

export interface Receipt {
  from: string;
  place: string;
  lines: { what: string; amount: number }[];
}

export type ClaimKind =
  | 'Travel'
  | 'Meals'
  | 'Van'
  | 'Workshop'
  | 'Stores'
  | 'Sales'
  | 'Trade fair'
  | 'Office';

export interface Claim {
  n: number;
  who: string;
  what: string;
  amount: number;
  date: Day;
  kind: ClaimKind;
  /** Nights in a hotel, for a claim that has some. */
  nights?: number;
  /** How many ate, for a meal. */
  heads?: number;
  receipt: Receipt | null;
  /** What they said about it. */
  note?: string;
  state: 'waiting' | 'approved' | 'back';
  /** The day an approved one is paid. */
  payOn?: Day;
  /** What it was split into. */
  parts?: { kind: ClaimKind; amount: number }[];
  /** Newest first. */
  story: Entry[];
}

/** What the house allows. */
export interface Rules {
  hotel: number;
  meal: number;
  /** Anything over this needs a receipt. */
  receipt: number;
  /** Anything over this is the owner's to approve. */
  owner: number;
}

/** A count that's under way, shelf by shelf. */
export interface Count {
  started: Day;
  shelves: { thing: string; expected: number; got: number | null }[];
}

export interface Office {
  /**
   * Goes up with each change, so an office that comes late never takes the
   * place of a newer one.
   */
  revision: number;
  company: { name: string; address: string };
  /** The moment the office is read at. `time` is minutes after midnight. */
  now: { date: Day; time: number };
  /** Who's signed in. */
  you: string;
  owner: string;
  people: Person[];
  customers: Customer[];
  suppliers: Supplier[];
  stock: Thing[];
  invoices: Invoice[];
  claims: Claim[];
  bank: number;
  /** Everything that's due to go out, but for the claims. */
  bills: Bill[];
  /** The day of each month approved claims are paid. */
  claimsDay: Day;
  months: { name: string; in: number; out: number }[];
  rules: Rules;
  count: Count | null;
}

/** An invoice as it's written. Without `n` it's a new one. */
export interface InvoiceDraft {
  n?: number;
  customer: string;
  terms: number;
  lines: InvoiceLine[];
}

export type ClaimDraft = Pick<
  Claim,
  | 'who'
  | 'what'
  | 'amount'
  | 'date'
  | 'kind'
  | 'nights'
  | 'heads'
  | 'receipt'
  | 'note'
>;

/** What was read off a picture of a receipt. */
export type ReadReceipt = Pick<
  ClaimDraft,
  'what' | 'amount' | 'date' | 'kind' | 'nights' | 'receipt'
>;

export interface OrderDraft {
  thing: string;
  count: number;
  /** Tax, or anything else the supplier puts on it. */
  extra: number;
  /** The day to pay. Nothing is paid for what the workshop makes. */
  payOn?: Day;
}

/** Write one of these over your own server, and the pages run on it. */
export interface OfficeService {
  /** Everything as it stands. */
  read(): Promise<Office>;
  /** Calls back with the office each time something changes, until you call what it returns. */
  watch(onChange: (office: Office) => void): () => void;
  /** Pays a bill on another day. */
  move(bill: string, to: Day): Promise<void>;
  /** Orders more of something, or asks the workshop for it. */
  order(draft: OrderDraft): Promise<void>;
  /** Starts a count of every shelf. */
  startCount(): Promise<void>;
  /** Writes down what was on a shelf. */
  count(thing: string, got: number): Promise<void>;
  /** Puts the stock right, with why each gap is there. */
  finishCount(why: Record<string, string>): Promise<void>;
  /** Writes an invoice, and sends it if it's finished. Gives back its number. */
  write(draft: InvoiceDraft, isSent: boolean): Promise<number>;
  /** Sends a reminder in the words given. */
  remind(n: number, words: string): Promise<void>;
  /** Adds a line to an invoice's history. */
  note(n: number, what: string): Promise<void>;
  /** Marks an invoice paid today, or takes that back. */
  setPaid(n: number, isPaid: boolean): Promise<void>;
  /** Approves claims, to be paid on a day. A split one gives its parts. */
  approve(ns: number[], payOn: Day, parts?: Claim['parts']): Promise<void>;
  /** Hands a claim back with what to change. */
  sendBack(n: number, why: string): Promise<void>;
  /** Hands a claim in. Gives back its number. */
  claim(draft: ClaimDraft): Promise<number>;
  /** Reads what it can off a picture of a receipt. */
  readReceipt(picture: File): Promise<ReadReceipt>;
}
