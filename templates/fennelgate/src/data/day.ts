import {
  CLEANING,
  CLINICIANS,
  LUNCH,
  ROOMS,
  SLOT,
  type Clinician,
} from './clinicians.ts';
import { average, clock, random, spread, time } from './format.ts';

/** The one moment the clinic shows: Tuesday, March 9, 2027, at 15:10. */
export const NOW = clock(15, 10);
export const TODAY = 'Tuesday, March 9';
export const OPENS = clock(8);
/** A visit is a no-show once it is this many minutes past its time. */
const GIVEN_UP = 15;

/** A visit's number is all it carries: nothing says who comes, or why. */
export interface Visit {
  no: number;
  clinician: Clinician;
  booked: number;
  /** When they were asked to come in place of then, once that has moved. */
  asked?: number;
  /** Check-in, in a room, with the clinician, and out: known or expected. */
  arrives: number;
  roomed: number;
  starts: number;
  ends: number;
  room: number;
}

/** A visit nobody came for. */
export interface NoShow {
  no: number;
  clinician: Clinician;
  booked: number;
}

/** Minutes in the waiting room, so far or expected. */
export const waitOf = (visit: Visit) => visit.roomed - visit.arrives;

interface Booking extends NoShow {
  isNoShow: boolean;
  arrives: number;
}

/** A day's bookings, one to a slot with a few left open. */
function bookings(next: () => number, isToday: boolean): Booking[] {
  const all: Booking[] = [];
  for (const clinician of CLINICIANS)
    for (let at = clinician.from; at < clinician.to; at += SLOT) {
      if (at >= LUNCH[0] && at < LUNCH[1]) continue;
      if (next() < 0.1) continue;
      const isNoShow = next() < 0.075;
      all.push({
        no: 0,
        clinician,
        booked: at,
        // Nobody knows yet who won't come later today.
        isNoShow: isNoShow && !(isToday && at + GIVEN_UP > NOW),
        arrives: Math.round(at - 7 + spread(next) * 5),
      });
    }
  return all
    .sort(
      (one, two) =>
        one.booked - two.booked ||
        CLINICIANS.indexOf(one.clinician) - CLINICIANS.indexOf(two.clinician)
    )
    .map((booking, index) => ({ ...booking, no: index + 1 }));
}

type Arrival = Pick<Visit, 'no' | 'clinician' | 'booked' | 'arrives' | 'asked'>;

/**
 * Runs a day: each clinician sees people in the order they come, and each is
 * called through once a room is free and the clinician nearly is.
 */
function run(
  arrivals: readonly Arrival[],
  minutesOf: (arrival: Arrival) => number,
  isToday: boolean
): Visit[] {
  const queues = CLINICIANS.map(clinician => ({
    clinician,
    isFreeAt: clinician.from,
    people: arrivals
      .filter(one => one.clinician === clinician)
      .sort((one, two) => one.arrives - two.arrives),
  }));
  const rooms = Array.from({ length: ROOMS }, () => OPENS - 10);
  const visits: Visit[] = [];
  for (;;) {
    const [first] = queues
      .filter(({ people }) => people.length > 0)
      .map(queue => ({
        queue,
        at: Math.max(
          queue.people[0].arrives + 3,
          queue.isFreeAt - 6,
          OPENS - 2
        ),
      }))
      .sort((one, two) => one.at - two.at);
    if (!first) break;
    const { queue } = first;
    const arrival = queue.people.shift()!;
    const { away } = queue.clinician;
    // Nobody is called through over lunch.
    const called =
      first.at > clock(12, 38) && first.at < clock(13, 10)
        ? clock(13, 10)
        : first.at;
    const free = rooms.findIndex(at => at <= called);
    const room = free < 0 ? rooms.indexOf(Math.min(...rooms)) : free;
    const roomed = Math.round(Math.max(called, rooms[room]));
    let starts = Math.max(roomed + 4, queue.isFreeAt + 2);
    if (starts > clock(12, 44) && starts < clock(13, 18))
      starts = clock(13, 18);
    if (isToday && away && starts >= away[0] - 4 && starts < away[1])
      starts = away[1];
    const ends = Math.round(starts + minutesOf(arrival));
    visits.push({
      ...arrival,
      roomed,
      starts: Math.round(starts),
      ends,
      room: room + 1,
    });
    queue.isFreeAt = ends;
    rooms[room] = ends + CLEANING;
  }
  return visits.sort((one, two) => one.no - two.no);
}

/** An invented day. A usual one is a little quicker, and nobody is called away. */
export function inventedDay(seed: number, isToday: boolean) {
  const next = random(seed);
  const all = bookings(next, isToday);
  const minutes = new Map<number, number>();
  const visits = run(
    all
      .filter(one => !one.isNoShow)
      .map(({ no, clinician, booked, arrives }) => ({
        no,
        clinician,
        booked,
        arrives,
      })),
    ({ no, clinician }) => {
      const long = Math.max(
        8,
        clinician.visit + spread(next) * 4 - (isToday ? 0 : 2.5)
      );
      minutes.set(no, long);
      return long;
    },
    isToday
  );
  const noShows = all
    .filter(one => one.isNoShow)
    .map(({ no, clinician, booked }): NoShow => ({ no, clinician, booked }));
  return { visits, noShows, minutes };
}

const today = inventedDay(58, true);

/** Who hasn't come today. */
export const NO_SHOWS: readonly NoShow[] = today.noShows;

/** Where a visit has got to. */
export type Stage = 'to-come' | 'waiting' | 'in-room' | 'seen-now' | 'done';
export const stageOf = ({ arrives, roomed, starts, ends }: Visit): Stage =>
  arrives > NOW
    ? 'to-come'
    : roomed > NOW
      ? 'waiting'
      : starts > NOW
        ? 'in-room'
        : ends > NOW
          ? 'seen-now'
          : 'done';

/** One clinician's day. */
export interface Turn {
  clinician: Clinician;
  visits: readonly Visit[];
  noShows: readonly NoShow[];
  /** Minutes past its time the next visit will start. */
  behind: number;
  lastEnds: number;
}

export interface Day {
  visits: readonly Visit[];
  turns: readonly Turn[];
  /** The one furthest behind first. */
  byBehind: readonly Turn[];
  lastEnds: number;
}

const latest = (visits: readonly Visit[]) =>
  Math.max(...visits.map(visit => visit.ends));

function dayOf(visits: readonly Visit[]): Day {
  const turns = CLINICIANS.map((clinician): Turn => {
    const own = visits.filter(visit => visit.clinician === clinician);
    const [next] = own
      .filter(visit => visit.starts > NOW)
      .sort((one, two) => one.starts - two.starts);
    return {
      clinician,
      visits: own,
      noShows: NO_SHOWS.filter(one => one.clinician === clinician),
      behind: next ? Math.max(0, next.starts - next.booked) : 0,
      lastEnds: latest(own),
    };
  });
  return {
    visits,
    turns,
    byBehind: [...turns].sort((one, two) => two.behind - one.behind),
    lastEnds: latest(visits),
  };
}

/** The day as it stands, with nobody asked to come later. */
export const AS_BOOKED: Day = dayOf(today.visits);

export const inStage = (day: Day, stage: Stage) =>
  day.visits.filter(visit => stageOf(visit) === stage);

export const turnOf = (day: Day, id: string) =>
  day.turns.find(({ clinician }) => clinician.id === id);

/** People asked to come later, and what comes of it. */
export interface Later {
  clinician: Clinician;
  /** The visits, as booked and as they are once moved. */
  before: readonly Visit[];
  after: readonly Visit[];
  minutes: number;
  /** Their wait on average, in minutes. */
  waitBefore: number;
  waitAfter: number;
  day: Day;
}

/** They have to be told before they set off, this many minutes ahead. */
const NOTICE = 45;
/** The least wait left, so a clinician who catches up isn't kept waiting. */
const TO_SPARE = 5;
const STEP = 5;

const averageWait = (visits: readonly Visit[]) =>
  Math.round(average(visits.map(waitOf)));

/**
 * Asks people of the clinician furthest behind to come later, by the most
 * minutes that keep every visit's start where it is. Nothing when nobody
 * would wait less.
 */
export function comeLater(day: Day): Later | null {
  const { clinician } = day.byBehind[0];
  const before = day.visits.filter(
    visit =>
      visit.clinician === clinician &&
      stageOf(visit) === 'to-come' &&
      visit.booked >= NOW + NOTICE
  );
  const least = Math.min(...before.map(waitOf)) - TO_SPARE;
  const minutes = Math.floor(least / STEP) * STEP;
  if (before.length === 0 || minutes <= 0) return null;

  const moved = new Set(before.map(visit => visit.no));
  const visits = run(
    day.visits.map(({ no, clinician: own, booked, arrives }): Arrival =>
      moved.has(no)
        ? {
            no,
            clinician: own,
            booked,
            asked: booked + minutes,
            arrives: arrives + minutes,
          }
        : { no, clinician: own, booked, arrives }
    ),
    ({ no }) => today.minutes.get(no) ?? SLOT,
    true
  );
  const after = visits.filter(visit => moved.has(visit.no));
  return {
    clinician,
    before,
    after,
    minutes,
    waitBefore: averageWait(before),
    waitAfter: averageWait(after),
    day: dayOf(visits),
  };
}

/** What the clinic suggests now. */
export const SUGGESTED = comeLater(AS_BOOKED);

/** Who is where at a time of day. */
export interface Moment {
  time: string;
  at: number;
  seen: number;
  ready: number;
  waiting: number;
}

/** From before the doors open until the last visit's end, and a while after. */
const FIVE_MINUTES = Array.from(
  {
    length:
      Math.ceil(
        (Math.max(...AS_BOOKED.visits.map(({ ends }) => ends)) + 30 - OPENS) / 5
      ) + 3,
  },
  (_, index) => OPENS - 10 + index * 5
);

const at = ({ visits }: Day, minute: number) => {
  const between = (from: keyof Visit, to: keyof Visit) =>
    visits.filter(
      visit => Number(visit[from]) <= minute && Number(visit[to]) > minute
    ).length;
  return {
    seen: between('starts', 'ends'),
    ready: between('roomed', 'starts'),
    waiting: between('arrives', 'roomed'),
  };
};

/**
 * The day in steps of five minutes, each with the most people at once in the
 * rooms and in the waiting room, so no crowd falls between two steps. The step
 * at the time the page shows holds that minute alone, as the cards do.
 */
export const momentsOf = (day: Day): Moment[] =>
  FIVE_MINUTES.map(start => {
    const minutes = Array.from({ length: start === NOW ? 1 : 5 }, (_, index) =>
      at(day, start + index)
    );
    const { seen, ready } = minutes.reduce((most, one) =>
      one.seen + one.ready > most.seen + most.ready ? one : most
    );
    return {
      at: start,
      time: time(start),
      seen,
      ready,
      waiting: Math.max(...minutes.map(({ waiting }) => waiting)),
    };
  });
