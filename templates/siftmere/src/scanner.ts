import type { ServiceId, Severity } from './blocks/skelderby-world';
import { mockScanner } from './data/mockScanner.ts';

/** How the outside gets to the code an alert is about. */
export type Reach =
  /** The service itself faces the public. */
  | { by: 'public' }
  /** Another service, which does face the public, asks it. */
  | { by: 'service'; service: ServiceId }
  /** A fault that's still open lets the outside in. */
  | { by: 'finding'; finding: string };

/** Who put an alert back in the bowl, whatever the sieves say of it. */
export interface PutBack {
  /** A team, or nobody named when it was you. */
  team?: string;
  /** The day, as `2027-04-07`. */
  on: string;
  /** Why it counts, as the words that follow "because". */
  why?: string;
}

/** One line of the scanner's report: a fault in a package a service holds. */
export interface Alert {
  id: string;
  pkg: string;
  /** The version in use, and the first one without the fault. */
  has: string;
  fixed: string;
  fault: string;
  /** How bad the scanner says it is. */
  said: Severity;
  service: ServiceId;
  /** The package that asked for this one, and its version with the fix. */
  via?: { name: string; next: string };
  /** How many days ago it was found. */
  age: number;
  /** Whether it's in what you ship, and not only in a tool that builds it. */
  isShipped: boolean;
  /** The alert or the finding it repeats. */
  sameAs?: string;
  /** Whether your code calls the part that's wrong, and what for. */
  isCalled: boolean;
  usedFor?: string;
  /** The way in from outside, if there's one. */
  reach?: Reach;
  /** The finding it became, once a person looked at it. */
  finding?: string;
  back?: PutBack;
}

export interface Package {
  name: string;
  has: string;
  latest: string;
  /** How many months older yours is than the latest. */
  behind: number;
  /** Nothing when the scanner found no license. */
  license?: string;
  usedBy: ServiceId[];
  /** Whether only builds and tests use it. */
  isBuildOnly: boolean;
}

/** All that Siftmere asks of a scanner. Nothing else in the app knows which one it is. */
export interface Scanner {
  alerts(): Promise<Alert[]>;
  packages(): Promise<Package[]>;
  /** Puts an alert back in the bowl by hand, or takes that back. */
  putBack(id: string, isBack: boolean): Promise<void>;
  /** The findings that have gone to the planner. */
  sent(): Promise<string[]>;
  /** Hands a finding to the planner, or takes it out again. */
  send(finding: string, isSent: boolean): Promise<void>;
}

/** The scanner the app reads. Put your own here. */
export const scanner: Scanner = mockScanner;
