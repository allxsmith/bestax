// How close a visitor found Jot's notes on a call, from one star to five. It's
// kept in their own browser and shown to nobody else.
import { JOT_NOTES } from './jot';

const nameFor = (userId: string, call: string) =>
  `humbrook:rating:${userId}:${call}`;

export function savedRating(userId: string, call: string): number {
  try {
    const stars = Number(localStorage.getItem(nameFor(userId, call)));
    return Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars : 0;
  } catch {
    // Storage is blocked, so there is none.
    return 0;
  }
}

export function saveRating(userId: string, call: string, stars: number) {
  try {
    if (stars) localStorage.setItem(nameFor(userId, call), String(stars));
    else localStorage.removeItem(nameFor(userId, call));
  } catch {
    // Storage is blocked, so it lasts as long as the page.
  }
}

/** For a visit that starts again. */
export function forgetRatings(userId: string) {
  JOT_NOTES.forEach(({ call }) => saveRating(userId, call, 0));
}
