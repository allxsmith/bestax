import type { Severity } from './blocks/skelderby-world';
import { mockInventory } from './data/mockInventory.ts';

/** Somewhere that can be reached. Only the `data` ones are worth the trip. */
export interface Place {
  id: string;
  name: string;
  /** Outside, a door that faces it, what sits behind, or where data is kept. */
  kind: 'outside' | 'edge' | 'inside' | 'data';
  /** What's in it, as a sentence without its period. */
  holds: string;
  host?: string;
}

/** A way from one place to the next. */
export interface Way {
  from: string;
  to: string;
  /** Why it's there, as a sentence without its period. */
  why: string;
}

/** A gate: somewhere one fix would close one way or more. */
export interface Point {
  id: string;
  /** The place whose page tells of it. */
  place: string;
  /** What to do, in a few words. */
  name: string;
  /** What's wrong, in a few words and in full. */
  title: string;
  wrong: string;
  fix: string;
  /** How anyone can tell it's closed, to follow "It's done when". */
  done: string;
  team: string;
  hours: number;
  cuts: Pick<Way, 'from' | 'to'>[];
  /** The finding it became, if it's one. */
  finding?: { id: string; severity: Severity; due: Date };
}

/** All that Gapmarsh asks of an inventory. Nothing else in the app knows which one it is. */
export interface Inventory {
  places(): Promise<Place[]>;
  ways(): Promise<Way[]>;
  points(): Promise<Point[]>;
  /** The gates handed to their teams, by id. */
  handed(): Promise<string[]>;
  /** Hands a gate to its team, or takes it back. */
  hand(point: string, isHanded: boolean): Promise<void>;
}

/** The inventory the app reads. Put your own here. */
export const inventory: Inventory = mockInventory;
