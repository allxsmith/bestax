/** What the call's parts draw, as plain data. */
import type { ReactNode } from 'react';

/** How someone is in a call: talking, listening, or reading along. */
export type Part = 'talking' | 'listening' | 'reading';

export interface CallPerson {
  id: string;
  /** What the team calls them: "Greer". */
  first: string;
  /** Their small picture, beside their name. */
  picture?: ReactNode;
}

export interface Call {
  title: string;
  /** How long it said it would take. */
  minutes: number;
  /** How long it has run. */
  seconds: number;
  /** Whether only the people in it can read it. */
  isPrivate?: boolean;
  /** Who is in it, in the order they came. Its counts are counted from these. */
  people: {
    who: string;
    part: Part;
    /** Whether only their voice is getting through. */
    isSoundOnly?: boolean;
    /** Set while their hand is up. */
    handAt?: number;
  }[];
  /** Who is speaking, and how loud they are, from 0 to 1. */
  speaking?: { who: string; level: number };
  /** The words being said, or the last that were. */
  caption?: { who: string; text: string };
  sharing?: { who: string; what: string };
}

/** What someone in a tile is doing, for their picture to do too. */
export type Doing = 'rest' | 'speak' | 'hand';
