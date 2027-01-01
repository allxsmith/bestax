import { ROOMS } from './clinicians.ts';
import { AS_BOOKED, momentsOf, waitOf, type Day, type Visit } from './day.ts';

/** How far an axis goes, and the numbers written along it. */
export interface Axis {
  domain: [number, number];
  ticks: number[];
}

/** Steps an axis can take before they double. */
const STEPS = 5;

/** From nothing up to the first whole step that holds every value. */
export function axisTo(values: readonly number[], step: number): Axis {
  const most = Math.max(step, ...values);
  let wide = step;
  while (most / wide > STEPS) wide *= 2;
  const length = Math.ceil(most / wide);
  const ticks = Array.from({ length: length + 1 }, (_, index) => index * wide);
  return { domain: [0, length * wide], ticks };
}

/**
 * The building's two ways from the line: the rooms above it, and the waiting
 * room below. It holds the day as booked too, so it stays as it is once people
 * are asked to come later.
 */
export function buildingAxis(day: Day, booked: Day = AS_BOOKED): Axis {
  const moments = [...momentsOf(booked), ...momentsOf(day)];
  const above = Math.max(
    ROOMS,
    ...moments.map(({ seen, ready }) => seen + ready)
  );
  // To an even number, which leaves most days a little room under the bars.
  const below =
    Math.ceil(Math.max(2, ...moments.map(({ waiting }) => waiting)) / 2) * 2;
  const { ticks } = axisTo([above, below], ROOMS / 2);
  return {
    domain: [-below, above],
    ticks: [...ticks.slice(1).map(tick => -tick), ...ticks]
      .filter(tick => tick >= -below && tick <= above)
      .sort((one, two) => one - two),
  };
}

/** The least every clinician's chart goes to, so that two of them compare. */
const MINUTES = 100;

/** Minutes from check-in to the end of a visit. */
export const visitsAxis = (visits: readonly Visit[]) =>
  axisTo(
    [
      MINUTES,
      ...visits.map(visit => waitOf(visit) + visit.ends - visit.roomed),
    ],
    25
  );
