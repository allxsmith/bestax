/**
 * Everything Tollstamp reads and changes goes through `ReleaseStore`. The
 * demo's keeps what's changed in the browser (`browserStore.ts`). Write one
 * over your own build tool and hand it to `ReleaseProvider` in
 * `src/Layout.tsx`; the README has a short one over plain fetch.
 */
import type { ServiceId } from '../blocks/skelderby-world';

/** One of the company's own checks. Every release gets the same ones. */
export interface Check {
  /** Each check's stamp has its own shape and ink, by this: see `Stamps.tsx`. */
  id: string;
  name: string;
  /** What it's called inside a note, such as "Way back" in "Way back waived". */
  short: string;
  /** What its stamp says. */
  stamp: string;
  /** The question it answers. */
  asks: string;
}

/** Why a release may go without one check, this once. */
export interface Waiver {
  why: string;
  /** Who asked. The stamp's `by` allowed it, and is never the same person. */
  asked: string;
  ends: Date;
  /** What's asked for after that. */
  then: string;
  /** When the check was done after all. */
  settled?: Date;
}

export interface Stamp {
  check: string;
  /** A person, or the machine that ran the check. */
  by: string;
  isMachine?: boolean;
  at: Date;
  says: string;
  /** Where the proof is. */
  proof: string;
  /** Let through without the check. */
  waiver?: Waiver;
  /** The check was done, and didn't pass. */
  hasFailed?: boolean;
}

/**
 * Who was asked to fill a box. It stays here once they have, so the box is
 * theirs again if they take the stamp back.
 */
export interface Asked {
  check: string;
  who: string;
  how: string;
  /** What the stamp will say and where its proof is, from the last run. */
  says: string;
  proof: string;
}

export interface Release {
  id: string;
  service: ServiceId;
  version: string;
  /** The version it takes the place of. */
  replaces: string;
  /** When it's wanted. It leaves when somebody sends it. */
  wanted: Date;
  /** When it left and who sent it, or null while it hasn't. */
  left: Date | null;
  sentBy: string | null;
  /** What's new in it, and the finding each part closes. */
  carries: { text: string; finding?: string }[];
  stamps: Stamp[];
  asked: Asked[];
}

export interface ReleaseStore {
  /** In the order they're asked for. */
  checks(): Promise<Check[]>;
  /** The newest first. */
  releases(): Promise<Release[]>;
  /** The visitor fills a box. */
  stamp(release: string, stamp: Stamp): Promise<void>;
  /** The visitor takes their own stamp back, which works until it leaves. */
  unstamp(release: string, check: string): Promise<void>;
  /** Sends a release off. Nothing takes that back. */
  send(release: string, at: Date, by: string): Promise<void>;
  /** For a demo: puts everything back to how it was. Leave it out of a real one. */
  startOver?(): Promise<void>;
}
