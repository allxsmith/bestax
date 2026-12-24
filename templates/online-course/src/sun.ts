// Where the sun is, and the arithmetic of a sight. Angles are in minutes of
// arc, sixty to a degree, to a tenth, which is how a sextant is read. North
// is positive and so is east.

const RAD = Math.PI / 180;

/** To a tenth of a minute. */
export const tenth = (minutes: number) => Math.round(minutes * 10) / 10;

/** 90°, straight overhead. */
export const OVERHEAD = 90 * 60;

/** An angle from its degrees and minutes. */
export const angle = (degrees: number, minutes = 0) =>
  tenth(degrees * 60 + minutes);

/** Its degrees and minutes, whatever its sign: `41` and `48.5`. */
export function parts(value: number) {
  const all = Math.round(Math.abs(value) * 10);
  return { degrees: Math.floor(all / 600), minutes: (all % 600) / 10 };
}

/** An angle as it's written on a worksheet: `41° 48.5′`. */
export function inWords(value: number) {
  const { degrees, minutes } = parts(value);
  return `${degrees}° ${minutes.toFixed(1).padStart(4, '0')}′`;
}

export type Side = 'N' | 'S' | 'E' | 'W';

export const sideOf = (value: number): 'N' | 'S' => (value < 0 ? 'S' : 'N');

/** A latitude with its side of the equator: `41° 48.5′ N`. */
export const latitude = (value: number) => `${inWords(value)} ${sideOf(value)}`;

/**
 * How far north or south of the equator the sun is overhead, in minutes of
 * arc, and how many minutes ahead of the clock it runs. It's a short formula,
 * good to about a minute of arc, which is plenty for practice and not enough
 * for a real passage: a navigator uses this year's almanac.
 */
export function sunAt(when: Date) {
  const days = when.getTime() / 86_400_000 + 2_440_587.5 - 2_451_545;
  const mean = 280.46 + 0.9856474 * days;
  const g = (357.528 + 0.9856003 * days) * RAD;
  const along = (mean + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.0000004 * days) * RAD;
  const north = Math.asin(Math.sin(tilt) * Math.sin(along)) / RAD;
  const right =
    Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)) / RAD;
  const ahead = (((mean - right) % 360) + 540) % 360;
  return { place: tenth(north * 60), ahead: (ahead - 180) * 4 };
}

/** The sun at noon in Greenwich on a day. `month` counts from 1. */
export const sunOn = (year: number, month: number, day: number) =>
  sunAt(new Date(Date.UTC(year, month - 1, day, 12)));

/** When the sun crosses Greenwich that day, in minutes past midnight. */
export const crossing = (year: number, month: number, day: number) =>
  Math.round(12 * 60 - sunOn(year, month, day).ahead);

/** Minutes past midnight as a clock shows them, `15:26`. */
export const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** A noon sight worked through, from where it was taken and the sun's place. */
export function noonAt(place: number, sun: number) {
  const fromOverhead = tenth(Math.abs(place - sun));
  return {
    sun,
    place,
    height: tenth(OVERHEAD - fromOverhead),
    fromOverhead,
    /** Which way you look to see it. */
    facing: place >= sun ? ('South' as const) : ('North' as const),
    /** Whether you and the sun are on one side of the equator. */
    sameSide: place * sun >= 0,
  };
}
export type Noon = ReturnType<typeof noonAt>;

/** The one the course is built around: March 4, from 41° 48.5′ N. */
export const MARCH = noonAt(angle(41, 48.5), sunOn(2026, 3, 4).place);
