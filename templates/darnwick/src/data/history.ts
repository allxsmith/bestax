/** Twelve weeks of finished fixes, made up from a fixed seed, so they're the same each time. */
import { NOW, SEVERITIES, addDays, rng } from '../blocks/skelderby-world';
import type { History, PastFix } from './tracker';

const WEEKS = 12;

function makeUp(): History {
  const next = rng(41);
  const found: number[] = [];
  const fixes: PastFix[] = [];
  for (let week = 0; week < WEEKS; week += 1) {
    const done = 2 + Math.floor(next() * 3);
    // One bad week, when a scan was pointed at more of the site.
    found.push(2 + Math.floor(next() * 3) + (week === 7 ? 2 : 0));
    for (let one = 0; one < done; one += 1) {
      const guess = 3 + Math.round(next() * 13);
      const severity = SEVERITIES[Math.min(3, Math.floor(next() * 4))]!;
      const took = Math.max(
        2,
        Math.round(guess * (0.75 + next() * next() * 1.3))
      );
      fixes.push({ week, severity, guess, took, isLate: took > guess * 1.25 });
    }
  }
  const today = new Date(
    Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate())
  );
  return {
    weeks: found.map((_, week) => addDays(today, (week - WEEKS) * 7)),
    found,
    fixes,
  };
}

export const HISTORY = makeUp();
