import { AS_PLANNED, isLate, type Day, type Round } from './day.ts';
import { count } from './format.ts';

/** Vans the chart names, each in a color of its own. It adds up the rest. */
const NAMED = 3;
const HALF_HOUR = 30;

/** Stops at risk in one color: a van's, or those of the vans not named. */
export interface Risk {
  id: string;
  label: string;
  color: string;
  /** When the promised hour of each ends. */
  closes: readonly number[];
}

const closesOf = ({ stops }: Round) =>
  stops.filter(stop => !stop.isDone && isLate(stop)).map(stop => stop.closes);

/**
 * The stops at risk, a color to each of the latest vans and one to the others
 * together, with the half hours their promises end in. Vans and half hours
 * come from the day as it was planned too, so neither changes place once stops
 * have moved.
 */
export function risksIn(day: Day, planned: Day = AS_PLANNED) {
  const named = planned.rounds
    .filter(round => round.mayMiss > 0)
    .slice(0, NAMED)
    .map(({ van }) => van);
  const risks = named.map(({ id, round }, index): Risk => {
    const own = day.rounds.find(({ van }) => van.id === id);
    const closes = own ? closesOf(own) : [];
    return {
      id,
      label: `${id} ${round}, ${closes.length}`,
      color: `var(--risk-${index + 1})`,
      closes,
    };
  });
  const others = day.rounds.filter(
    ({ van, mayMiss }) => mayMiss > 0 && !named.some(({ id }) => id === van.id)
  );
  if (others.length > 0) {
    const closes = others.flatMap(closesOf);
    risks.push({
      id: 'others',
      label: `${count(others.length, 'other van')}, ${closes.length}`,
      color: 'var(--quiet)',
      closes,
    });
  }

  const ends = [...planned.rounds, ...day.rounds].flatMap(closesOf);
  const first = Math.min(...ends);
  const between = Array.from(
    { length: ends.length > 0 ? (Math.max(...ends) - first) / HALF_HOUR : 0 },
    (_, index) => first + index * HALF_HOUR
  );
  const halfHours = [...new Set([...between, ...ends])].sort(
    (one, two) => one - two
  );
  return { risks, halfHours };
}
