import type { Severity } from './blocks/skelderby-world';
import { mockScanner } from './data/mockScanner.ts';

/** Something a scan can be given, such as a sign-in, to get further. */
export interface Key {
  id: string;
  /** What went wrong without it, in a few words. */
  missing: string;
  /** What to give it, as `A customer sign-in`. */
  give: string;
  /** Why it has none, as a sentence. */
  why: string;
  /** How to come by one, as a sentence. */
  how: string;
  /** When tonight's scan would start with it, if that changes. */
  starts?: string;
}

/** A page of the site, and the keys a scan needs to read it. */
export interface Page {
  address: string;
  needs: string[];
}

/** A part of the site. The plan draws it as a room, with its pages as tiles. */
export interface Room {
  id: string;
  name: string;
  pages: Page[];
}

export interface Scan {
  id: string;
  on: Date;
  /** The keys it had. */
  keys: string[];
  /** The findings it saw, by id. */
  saw: string[];
  /** Anything worth knowing about that night, as a sentence without its period. */
  note?: string;
}

/** A fault a scan found on a page. */
export interface Finding {
  id: string;
  title: string;
  severity: Severity;
  room: string;
  /** The page's address, as the room gives it, and the site it's on. */
  page: string;
  host: string;
  wrong: string;
  touches: string;
  fix: string;
  /** How anyone can tell it's fixed, as a sentence. */
  done: string;
  team: string;
  hours: number;
  found: Date;
  due: Date;
}

/** What the next scan is set to do. */
export interface Next {
  /** When it starts, as `3:00 AM`. */
  starts: string;
  /** Whether you asked for one before that. */
  isAsked: boolean;
}

/** All that Latchround asks of a scanner. Nothing else in the app knows which one it is. */
export interface Scanner {
  rooms(): Promise<Room[]>;
  keys(): Promise<Key[]>;
  /** Every scan, the newest first. */
  scans(): Promise<Scan[]>;
  findings(): Promise<Finding[]>;
  next(): Promise<Next>;
  /** Asks for a scan now, or takes that back. */
  ask(isAsked: boolean): Promise<void>;
}

/** The scanner the app reads. Put your own here. */
export const scanner: Scanner = mockScanner;
