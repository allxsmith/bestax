// What the student's record adds up to.
import type { Student } from './course';
import type { PracticeSet, Sight } from './practice';

export const sightKey = (set: PracticeSet, { id }: Sight) =>
  `${set.slug}/${id}`;

/** The sights of a set the student has worked. */
export const solvedIn = ({ solved }: Student, set: PracticeSet) =>
  set.sights.filter(sight => solved.includes(sightKey(set, sight)));
