import { clock, random, sum } from './format.ts';
import { FIRST_STOP, NEXT_ROUND, VANS, type Van } from './vans.ts';

/** The one moment the board shows: Thursday, January 14, 2027, at 14:20. */
export const NOW = clock(14, 20);
export const TODAY = 'Thursday, January 14';
/** The share of stops the depot means to reach in their promised hour. */
export const TARGET = 0.95;
/** A van that ends its round this many minutes behind finishes late. */
export const LATE = 15;
export const DRIVERS_DAY_ENDS = clock(18);

export const REASONS = [
  'Nobody in',
  'Ran out of time',
  'Address wrong',
  'Refused',
  'Damaged',
] as const;
export type Reason = (typeof REASONS)[number];

export interface Stop {
  /** Its place on the round, as the driver's list numbers it. */
  no: number;
  address: string;
  /** When it was planned for, and when the van reached it or is expected. */
  plan: number;
  at: number;
  /** The hour the customer was promised. */
  opens: number;
  closes: number;
  isDone: boolean;
  /** Why nothing was left there, on a stop that failed. */
  failed?: Reason;
  /** Where it came from, on a stop another van gave up. */
  from?: { van: string; no: number };
}

/** Reached after the hour it was promised in, or expected to be. */
export const isLate = (stop: Stop) => stop.at > stop.closes;

const STREETS = [
  'Bellmaker Row',
  'Cinder Lane',
  'Hopyard Street',
  'Pinfold Way',
  'Osier Bank',
  'Tallow Court',
  'Weir Street',
  'Quarrel Hill',
  'Lantern Yard',
  'Mosscrop Road',
  'Fuller Street',
  'Starling Walk',
  'Gimlet Lane',
  'Rope Walk',
  'Sexton Row',
  'Barley Close',
];

/** An invented address, from the next two numbers of a run. */
export const address = (next: () => number) => {
  const house = 2 + Math.floor(next() * 88);
  return `${house} ${STREETS[Math.floor(next() * STREETS.length)]}`;
};

/** Today's failed stops: each van's stop numbers, with why. */
const FAILED: Readonly<Record<string, readonly (readonly [number, Reason])[]>> =
  {
    W01: [[6, 'Nobody in']],
    W03: [[9, 'Address wrong']],
    W05: [
      [4, 'Nobody in'],
      [15, 'Refused'],
    ],
    W07: [
      [8, 'Nobody in'],
      [13, 'Nobody in'],
    ],
    W10: [[11, 'Nobody in']],
    W11: [[14, 'Address wrong']],
    W13: [[17, 'Nobody in']],
    W14: [[7, 'Damaged']],
    W16: [[12, 'Nobody in']],
  };

/** Minutes behind plan at a time of day. A delay builds evenly while it lasts. */
export const minutesBehind = (van: Van, at: number) =>
  sum(
    van.delays.map(
      ({ from, to, minutes }) =>
        minutes * Math.min(1, Math.max(0, (at - from) / (to - from)))
    )
  );

/** A van's stops as its round was planned, reached or expected at the pace it keeps. */
function plannedStops(van: Van): Stop[] {
  const next = random(Number(van.id.slice(1)) * 977 + 5);
  const gaps = Array.from({ length: van.size - 1 }, () => 0.7 + next() * 0.6);
  const all = sum(gaps);
  let gone = 0;
  return Array.from({ length: van.size }, (_, index) => {
    if (index > 0) gone += gaps[index - 1];
    const plan = Math.round(
      FIRST_STOP + ((van.last - FIRST_STOP) * gone) / all
    );
    // It's as late as the van is when it gets there, which its lateness moves.
    let at = plan;
    for (let turn = 0; turn < 6; turn += 1) at = plan + minutesBehind(van, at);
    at = Math.round(at);
    // An hour from the half hour before it, promised the evening before.
    const opens = Math.floor((plan - 12) / 30) * 30;
    const isDone = at <= NOW;
    const stop: Stop = {
      no: index + 1,
      address: address(next),
      plan,
      at,
      opens,
      closes: opens + 60,
      isDone,
    };
    // A number no page shows, kept so the next address stays the same.
    next();
    next();
    const failed = FAILED[van.id]?.find(([no]) => no === stop.no)?.[1];
    if (isDone && failed) stop.failed = failed;
    return stop;
  });
}

/** One van's day: its stops, and what the board says of it. */
export interface Round {
  van: Van;
  stops: readonly Stop[];
  /** Minutes behind plan now, and at its last stop. */
  now: number;
  end: number;
  finish: number;
  plannedFinish: number;
  /** Stops the van has been to, the failed ones too. */
  reached: number;
  /** Stops to come that may miss their hour, and reached ones that did. */
  mayMiss: number;
  missed: number;
  /** Minutes behind plan at any time up to the end of the round. */
  behind: (at: number) => number;
}

/** A change of plan: from `at` on, a van runs to its stops' own times. */
function roundOf(
  van: Van,
  stops: readonly Stop[],
  replannedAt?: number
): Round {
  const last = stops[stops.length - 1];
  const behind = (at: number) => {
    if (replannedAt === undefined || at <= replannedAt)
      return Math.round(minutesBehind(van, at));
    const reached = stops.filter(stop => stop.at <= at).pop();
    return reached ? reached.at - reached.plan : 0;
  };
  return {
    van,
    stops,
    now: behind(NOW),
    end: last.at - last.plan,
    finish: last.at,
    plannedFinish: last.plan,
    reached: stops.filter(stop => stop.isDone).length,
    mayMiss: stops.filter(stop => !stop.isDone && isLate(stop)).length,
    missed: stops.filter(stop => stop.isDone && isLate(stop)).length,
    behind,
  };
}

/** Every van's day, and the depot's sums over them. */
export interface Day {
  /** The latest finish first, as the board lists them. */
  rounds: readonly Round[];
  stops: number;
  reached: number;
  mayMiss: number;
  missed: number;
  /** Vans that will finish late. */
  late: number;
  /** The share of the day's stops reached in their hour, once it's over. */
  onTime: number;
}

function dayOf(rounds: Round[]): Day {
  const total = (key: 'reached' | 'mayMiss' | 'missed') =>
    sum(rounds.map(round => round[key]));
  const stops = sum(rounds.map(round => round.stops.length));
  return {
    rounds: [...rounds].sort(
      (one, two) => two.end - one.end || one.van.id.localeCompare(two.van.id)
    ),
    stops,
    reached: total('reached'),
    mayMiss: total('mayMiss'),
    missed: total('missed'),
    late: rounds.filter(round => round.end >= LATE).length,
    onTime: 1 - (total('missed') + total('mayMiss')) / stops,
  };
}

/** The day as it stands, with nothing moved. */
export const AS_PLANNED: Day = dayOf(
  VANS.map(van => roundOf(van, plannedStops(van)))
);

export const roundIn = (day: Day, van: string) =>
  day.rounds.find(round => round.van.id === van);

/** Stops one van gives another, and what comes of it. */
export interface Move {
  giver: Round;
  taker: Round;
  /** The stops moved, as the giver had them and as the taker makes them. */
  given: readonly Stop[];
  taken: readonly Stop[];
  /** Where and when the two vans meet to hand the parcels over. */
  meetingStop: Stop;
  meetingAt: number;
  giverAfter: Round;
  takerAfter: Round;
  day: Day;
}

// Minutes: to drive to where the vans meet, to hand the parcels over, to the
// first stop from there, and from each stop to the next.
const DRIVE_TO_MEET = 12;
const HAND_OVER = 5;
const FIRST_FROM_THERE = 8;
const EACH_STOP = 11;
/** The share of a stop's time its driver still spends going past it. */
const STILL_DRIVEN = 0.15;

/**
 * Tries giving `size` of the stops still to come away, from the one at
 * `first`. The parcels ride in the giver's van, so the two meet at the stop
 * before them. Nobody rings a bell before the promised hour opens, so a van
 * that gets there early waits.
 */
function tryMove(giver: Round, taker: Round, first: number, size: number) {
  const left = giver.stops.filter(stop => !stop.isDone);
  const given = left.slice(first, first + size);
  const meetingStop = left[first - 1];
  const meetingAt = Math.max(meetingStop.at, taker.finish + DRIVE_TO_MEET);

  const kept = left.slice(0, first);
  let clockNow = meetingAt + HAND_OVER;
  let before = given[size - 1];
  let driven = sum(
    given.map((stop, index) => stop.at - left[first + index - 1].at)
  );
  driven *= STILL_DRIVEN;
  for (const stop of left.slice(first + size)) {
    const there = Math.round(clockNow + (stop.at - before.at) + driven);
    before = stop;
    driven = 0;
    clockNow = Math.max(there, stop.opens);
    kept.push({ ...stop, at: clockNow });
  }

  let next = meetingAt + HAND_OVER + FIRST_FROM_THERE;
  const taken = given.map((stop, index): Stop => {
    const at = Math.max(next, stop.opens);
    next = at + EACH_STOP;
    return {
      ...stop,
      // The change of plan is the plan, for the van that takes them on.
      no: taker.stops.length + index + 1,
      plan: at,
      at,
      from: { van: giver.van.id, no: stop.no },
    };
  });
  const stayed = kept.slice(first);
  return {
    given,
    taken,
    kept,
    meetingStop,
    meetingAt,
    misses: [...kept, ...taken].filter(isLate).length,
    /** The least time to spare on a stop the giver keeps, after the meeting. */
    spare: Math.min(...stayed.map(stop => stop.closes - stop.at)),
  };
}

const ENOUGH_TO_SPARE = 10;

/**
 * The best move off the latest van, to the round next to it: the fewest stops
 * missed, then some minutes to spare on the ones that stay, then the fewest
 * stops moved. Nothing when no move saves a stop.
 */
export function bestMove(day: Day): Move | null {
  const giver = day.rounds[0];
  const taker = roundIn(day, NEXT_ROUND[giver.van.id] ?? '');
  if (!taker) return null;
  const left = giver.stops.filter(stop => !stop.isDone).length;
  const tries: ReturnType<typeof tryMove>[] = [];
  for (let first = 1; first < left; first += 1)
    for (let size = 1; first + size <= left; size += 1)
      tries.push(tryMove(giver, taker, first, size));
  const [best] = tries.sort(
    (one, two) =>
      one.misses - two.misses ||
      Number(two.spare >= ENOUGH_TO_SPARE) -
        Number(one.spare >= ENOUGH_TO_SPARE) ||
      one.given.length - two.given.length
  );
  if (!best || best.misses >= giver.mayMiss) return null;

  const giverAfter = roundOf(
    giver.van,
    [...giver.stops.filter(stop => stop.isDone), ...best.kept],
    best.meetingAt
  );
  const takerAfter = roundOf(
    taker.van,
    [...taker.stops, ...best.taken],
    taker.finish
  );
  return {
    giver,
    taker,
    given: best.given,
    taken: best.taken,
    meetingStop: best.meetingStop,
    meetingAt: best.meetingAt,
    giverAfter,
    takerAfter,
    day: dayOf(
      day.rounds.map(round =>
        round === giver ? giverAfter : round === taker ? takerAfter : round
      )
    ),
  };
}

/** The move the board suggests today. */
export const SUGGESTED = bestMove(AS_PLANNED);
