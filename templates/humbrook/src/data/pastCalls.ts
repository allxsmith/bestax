// Calls that were over before the visit, each written like the call in the
// script: who was in it, and what was said. Each folds into an entry in its
// channel and has its record at /app/call/<id>. What Jot wrote about one, if
// anything, goes in jot.ts.
import type { CallScript } from '../blocks/scripted-team';
import { MONDAY } from './monday';

export const PAST_CALLS: CallScript[] = [...MONDAY];
