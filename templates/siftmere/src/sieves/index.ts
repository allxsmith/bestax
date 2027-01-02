import type { Alert } from '../scanner.ts';
import { called } from './called.ts';
import { outside } from './outside.ts';
import { shipped } from './shipped.ts';
import { twice } from './twice.ts';

/** One plain question, and everything the app says about an alert that fails it. */
export interface Sieve {
  /** Kept in the address and in the browser. */
  id: string;
  ask: string;
  /** What the alerts it catches have in common. */
  no: string;
  /** Why an alert that fails it can wait. */
  why: string;
  /** What gets past when it's lifted out, inside a sentence. */
  noise: string;
  /** How it can be wrong. */
  blind: string;
  passes: (alert: Alert) => boolean;
  /** Why it caught this alert, as the words that follow "because". */
  caught: (alert: Alert) => string;
  /** What makes it a yes for an alert that got through. */
  yes: (alert: Alert, all: Alert[]) => string;
}

/** The sieves in order. An alert stops at the first one it can't pass. */
export const SIEVES: Sieve[] = [shipped, twice, called, outside];
