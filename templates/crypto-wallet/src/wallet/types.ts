/** An amount, written out whole as text, so no coin loses its last digits. */
export type Amount = string;

export interface Network {
  id: string;
  name: string;
  on: boolean;
  /** Its coins are worth nothing: a network for trying things out. */
  isPractice?: boolean;
  /** What a payment on it costs, about. */
  fee?: { amount: Amount; symbol: string };
  /** How long it took to answer last, in seconds. */
  answersIn?: number;
}

export interface Account {
  id: string;
  name: string;
  /** Its address on each network it has one on, by the network's id. */
  addresses: Record<string, string>;
}

export interface Holding {
  coin: string;
  symbol: string;
  network: string;
  amount: Amount;
  /** What one of them is worth, in the site's currency. Left out when nobody knows. */
  price?: number;
  /** How much the price moved today, in percent. */
  change?: number;
}

export interface Move {
  id: string;
  at: Date;
  way: 'in' | 'out';
  amount: Amount;
  symbol: string;
  network: string;
  /** An address, or the name of a site. */
  with: string;
  /** Who moved it: you, a site you gave a limit, or somebody paying you. */
  by: 'you' | 'site' | 'other';
  state: 'sending' | 'settled' | 'failed';
  note?: string;
}

export interface MoveSearch {
  /** Only what this moved. Everything, left out. */
  by?: Move['by'];
  /** A name's addresses, a site, a coin or a note to look for. */
  find?: string[];
  from: number;
  count: number;
}

export interface Order {
  account: string;
  network: string;
  symbol: string;
  to: string;
  amount: Amount;
  note?: string;
}

/** What will happen, worked out before anything does. The slip prints it. */
export interface Slip {
  id: string;
  order: Order;
  fee: { amount: Amount; symbol: string };
  /** What is left of the coin after it, and after the fee when that is the same coin. */
  leaves: Amount;
  /** About how long it takes to arrive. */
  seconds?: number;
  checks: Check[];
}

export interface Check {
  ok: boolean;
  words: string;
  /** Nothing can be sent while this one fails. */
  stops?: boolean;
}

/** What a site may take without asking. */
export interface Grant {
  id: string;
  site: string;
  origin: string;
  /** What the site is for, in a few words. */
  about?: string;
  account: string;
  symbol: string;
  network: string;
  /** What is left for it to take, not what it started with. */
  limit: Amount | 'none';
  /** The limit fills up again each month. */
  every?: 'month';
  until?: Date;
  uses?: number;
  lastUsed?: Date;
}

/** What a site wants to be allowed. `grant` is what it asked for. */
export interface Ask {
  id: string;
  grant: Omit<Grant, 'id'>;
  /** What it says it wants it for. */
  why?: string;
  /** When you first used the site. */
  known?: Date;
}

/** `limited` lets a person allow less than the site asked for. */
export type Answer =
  | { say: 'refuse' }
  | { say: 'once'; amount: Amount }
  | { say: 'limited'; limit: Amount | 'none'; until?: Date };

/** Somebody you send to, under a name you gave them. */
export interface Person {
  id: string;
  name: string;
  address: string;
  network: string;
  /** How many times you've sent to them. */
  sent?: number;
}

export interface WayBack {
  id: string;
  kind: 'device' | 'people' | 'words';
  /** What it is, such as "Casey’s tablet". */
  words: string;
  ready: boolean;
  /** Why it isn't ready, in a few words. */
  status?: string;
  checkedAt?: Date;
}

/**
 * Everything the site and the extension need from a wallet. No key and no
 * recovery phrase ever passes through it: whatever you plug in keeps those to
 * itself. A method that can't do its work throws an Error, whose message is
 * shown to the person.
 */
export interface Wallet {
  /** Opens the purse however your library does it. The demo asks for nothing. */
  unlock(): Promise<void>;
  lock(): Promise<void>;
  isOpen(): Promise<boolean>;

  networks(): Promise<Network[]>;
  setNetwork(id: string, on: boolean): Promise<void>;
  accounts(): Promise<Account[]>;
  holdings(account: string): Promise<Holding[]>;
  moves(
    account: string,
    search: MoveSearch
  ): Promise<{ moves: Move[]; total: number }>;

  /** Works an order out. Sends nothing. */
  prepare(order: Order): Promise<Slip>;
  /** Sends exactly what the slip says. */
  send(slip: Slip): Promise<Move>;

  grants(account: string): Promise<Grant[]>;
  /** Lowers a limit, or cuts the site off with null. */
  setLimit(grant: string, limit: Amount | null): Promise<void>;
  asks(): Promise<Ask[]>;
  answer(ask: string, answer: Answer): Promise<void>;

  people(): Promise<Person[]>;
  addPerson(person: Omit<Person, 'id' | 'sent'>): Promise<Person>;
  removePerson(id: string): Promise<void>;

  waysBack(): Promise<WayBack[]>;
  /** Checks that a way back still works, without showing any secret here. */
  checkWayBack(id: string): Promise<WayBack>;

  /** Calls back when anything above may have changed. Returns a function that stops it. */
  onChange(changed: () => void): () => void;
}
