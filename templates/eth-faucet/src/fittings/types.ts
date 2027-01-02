import type { ComponentType } from 'react';

/** Why a part said no. The page has words for each, and plain ones for any other. */
export type Reason =
  | 'already-claimed' // with `until`
  | 'address-paid' // with `until`
  | 'day-empty' // with `until`
  | 'reservoir-dry'
  | 'paused'
  | 'account-too-new'
  | 'turned-away'
  | 'human-check-failed'
  | 'signed-out'
  | 'bad-address'
  | 'not-answering';

/** What a part throws to refuse. */
export class Refusal extends Error {
  readonly reason: Reason;
  /** When it's worth trying again. */
  readonly until?: Date;

  constructor(reason: Reason, until?: Date) {
    super(reason);
    this.reason = reason;
    this.until = until;
  }
}

export interface Account {
  name: string;
  /** A line under the name, such as how they signed in. */
  note?: string;
  /** An address to start step 3 from, such as the last one they gave. */
  address?: string;
  /** When this account may claim next, if it has claimed. */
  nextClaimAt?: Date;
}

export interface SignIn {
  /** The buttons step 1 shows, with a Font Awesome icon each. */
  ways: { id: string; label: string; icon: string }[];
  /** Who is signed in now, or null. */
  current(): Promise<Account | null>;
  /** Signs in, or sends the browser to a provider's page and never resolves. */
  start(way: string): Promise<Account>;
  signOut(): Promise<void>;
}

export interface HumanCheck {
  /** Draws the check in step 2, and hands back a proof for the server to verify. */
  Check: ComponentType<{
    onPass: (proof: string) => void;
    onRefuse: (refusal: Refusal) => void;
  }>;
}

export interface Claim {
  id: string;
  to: string;
  amount: number;
  askedAt: Date;
  state: 'sending' | 'in-a-block' | 'settled' | 'failed';
  /** When it was sent, and when a block took it, if the payout keeps them. */
  sentAt?: Date;
  inBlockAt?: Date;
  block?: number;
  settledAt?: Date;
  /** The network's own reference, once it's sent. */
  reference?: string;
}

export interface Level {
  /** What is left of today's allowance, and what it started with. */
  left: number;
  allowance: number;
  refillsAt: Date;
  /** Everything the faucet holds. */
  reservoir: number;
  paused: boolean;
}

export interface Activity {
  claimsToday: number;
  /** Each hour of the day, from 0: what it gave today, and what it usually gives. */
  hours: { hour: number; given: number; usual: number }[];
  /** The last four weeks, today last. */
  days: { day: Date; given: number; claims: number; ranOutAt?: Date }[];
  /** Today's settled claims by how long they took, the last with no limit. */
  took: { upToSeconds: number; claims: number }[];
}

export interface Payout {
  level(): Promise<Level>;
  /** Asks for one claim. Throws a Refusal when the answer is no. */
  send(ask: { to: string; proof: string }): Promise<Claim>;
  /** One claim, or null when there is none by that number. */
  claim(id: string): Promise<Claim | null>;
  /** Claims, newest first: `count` of them from the `from`th, and how many there are. */
  claims(page: {
    find?: string;
    days: number;
    from: number;
    count: number;
  }): Promise<{ claims: Claim[]; total: number }>;
  activity(): Promise<Activity>;
}

/** Everything the site needs from outside. The pages know nothing else. */
export interface Fittings {
  signIn: SignIn;
  humanCheck: HumanCheck;
  payout: Payout;
}
