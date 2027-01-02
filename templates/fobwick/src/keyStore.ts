import type { TeamId } from './blocks/skelderby-world';
import { mockKeyStore } from './data/mockKeyStore.ts';

/** Something that stops for people when a use of a key stops. */
export interface Effect {
  name: string;
  /** Who would notice first. */
  who: string;
}

/** Something that still uses a key. */
export interface Use {
  id: string;
  name: string;
  /** When it last used the key, in UTC. */
  lastUsed: string;
  /** How often it does: a count for each of something, or a few words. */
  often: { times: number; every: 'day' | 'night' | '90 days' } | string;
  effects: Effect[];
  /** Whether it was seen using the key and nobody can say what it is. */
  isUnknown?: boolean;
}

/**
 * A key that got out. The key itself never comes here, only its name and a
 * word to tell it from the others, and that word is made up too.
 */
export interface Key {
  id: string;
  name: string;
  /** The made-up word it "ends in". */
  word: string;
  /** How it got out, in a sentence. */
  story: string;
  /** The finding about it. */
  finding: string;
  /** What someone who holds it can do. */
  opens: string;
  /** The day it was made, as `2024-02-08`. */
  made: string;
  team: TeamId;
  owner: string;
  /** Where it was found, and the exact spot if there is one. */
  where: string;
  place?: string;
  /** How many people have had it or seen it. */
  had: number;
  /** What used it in the last 90 days. */
  uses: Use[];
}

/** All that Fobwick asks of a key store. Nothing else in the app knows which one it is. */
export interface KeyStore {
  /** The moment every "ago" is counted from. A real one gives `new Date()`. */
  now(): Date;
  keys(): Promise<Key[]>;
  /** How many steps of its replacement each key is through, by its id. */
  done(): Promise<Record<string, number>>;
  setDone(key: string, steps: number): Promise<void>;
}

/** The key store the app reads. Put your own here. */
export const keyStore: KeyStore = mockKeyStore;
