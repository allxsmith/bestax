import {
  CLEANING,
  CLINICIANS,
  LUNCH,
  ROOMS,
  type Clinician,
} from './clinicians.ts';
import {
  AS_BOOKED,
  inventedDay,
  NO_SHOWS,
  NOW,
  OPENS,
  waitOf,
  type Visit,
} from './day.ts';
import { average, clock, sum, time } from './format.ts';

/** The minutes a room was in use, cleaned and empty since the clinic opened. */
export interface RoomDay {
  room: number;
  seen: number;
  ready: number;
  cleaning: number;
  empty: number;
  /** Who has it now, since when, or nothing while it's free or cleaned. */
  now?: { clinician: Clinician; since: number };
  isCleaned: boolean;
}

/** How each room has spent the day up to now. */
export const ROOM_DAYS: readonly RoomDay[] = Array.from(
  { length: ROOMS },
  (_, index) => {
    const visits = AS_BOOKED.visits.filter(visit => visit.room === index + 1);
    const minutes = (from: number, to: number) =>
      Math.max(0, Math.min(to, NOW) - Math.max(from, OPENS));
    const total = (span: (visit: Visit) => readonly [number, number]) =>
      sum(visits.map(visit => minutes(...span(visit))));
    const seen = total(({ starts, ends }) => [starts, ends]);
    const ready = total(({ roomed, starts }) => [roomed, starts]);
    const cleaning = total(({ ends }) => [ends, ends + CLEANING]);
    const current = visits.find(
      ({ roomed, ends }) => roomed <= NOW && ends > NOW
    );
    return {
      room: index + 1,
      seen,
      ready,
      cleaning,
      empty: NOW - OPENS - seen - ready - cleaning,
      now: current && {
        clinician: current.clinician,
        since: current.starts <= NOW ? current.starts : current.roomed,
      },
      isCleaned: visits.some(
        ({ ends }) => ends <= NOW && ends + CLEANING > NOW
      ),
    };
  }
);

/** Minutes today no room was free: each was in use or being cleaned. */
export const MINUTES_FULL = Array.from(
  { length: NOW - OPENS },
  (_, index) => OPENS + index
).filter(
  at =>
    AS_BOOKED.visits.filter(
      ({ roomed, ends }) => roomed <= at && ends + CLEANING > at
    ).length >= ROOMS
).length;

/** The wait of visits booked in a half hour, today's and a usual Tuesday's. */
export interface HalfHour {
  time: string;
  low: number;
  usual: number;
  high: number;
  /** Nothing until everyone booked in it is in a room. */
  today: number | null;
}

/** When the last clinician goes home. */
const CLOSES = Math.max(...CLINICIANS.map(({ to }) => to));

const TUESDAYS = Array.from(
  { length: 8 },
  (_, index) => inventedDay(700 + index * 13, false).visits
);

export const HALF_HOURS: readonly HalfHour[] = Array.from(
  { length: Math.ceil((CLOSES - OPENS) / 30) },
  (_, index) => OPENS + index * 30
)
  // Lunch: too few are booked then to say.
  .filter(at => at < clock(12) || at >= clock(13))
  .map(at => {
    const booked = (visits: readonly Visit[]) =>
      visits.filter(visit => visit.booked >= at && visit.booked < at + 30);
    const wait = (visits: readonly Visit[]) =>
      average(booked(visits).map(waitOf));
    const usual = TUESDAYS.map(wait).sort((one, two) => one - two);
    const today = booked(AS_BOOKED.visits);
    const isOver =
      at + 30 <= NOW &&
      today.length > 0 &&
      today.every(visit => visit.roomed <= NOW);
    return {
      time: time(at),
      low: Math.round(usual[0]),
      usual: Math.round((usual[3] + usual[4]) / 2),
      high: Math.round(usual[usual.length - 1]),
      today: isOver ? Math.round(wait(AS_BOOKED.visits)) : null,
    };
  });

/** Minutes between one visit and the next. */
const TURN_ROUND = 2;

/** What each hour has booked, and what the clinicians there could see. */
export const HOURS = Array.from(
  { length: Math.ceil((CLOSES - OPENS) / 60) },
  (_, index) => {
    const from = OPENS + index * 60;
    const isHere = (at: number, { from: starts, to, away }: Clinician) =>
      at >= starts &&
      at < to &&
      !(at >= LUNCH[0] && at < LUNCH[1]) &&
      !(away && at >= away[0] && at < away[1]);
    const minutes = Array.from({ length: 60 }, (_, minute) => from + minute);
    return {
      time: time(from),
      booked: [...AS_BOOKED.visits, ...NO_SHOWS].filter(
        visit => visit.booked >= from && visit.booked < from + 60
      ).length,
      able: Math.floor(
        sum(
          CLINICIANS.map(
            clinician =>
              minutes.filter(at => isHere(at, clinician)).length /
              (clinician.visit + TURN_ROUND)
          )
        )
      ),
    };
  }
);

/** The hour from which every one has more booked than can be seen, if any. */
export const OVERBOOKED_FROM = HOURS.find((_, index) =>
  HOURS.slice(index).every(({ booked, able }) => booked > able)
)?.time;
