/** The rest of the day, worked out from the routines that are on. */
import type { Change, Home } from '../hub';
import { DAYS, type Routine } from '../data/routines';
import { changesOf } from '../data/steps';
import { apply } from './changes';
import { atHour, hourOf, hoursIn } from './time';

/** The sun's hours on the demo's day. A house of your own takes them from its place and date. */
export const SUNRISE = 7 + 8 / 60;
export const SUNSET = 18 + 41 / 60;
/** When the washing in now is done. */
export const WASH_ENDS = 19 + 2 / 60;
export const WASH_MINUTES = 90;

export interface Planned {
  id: string;
  at: Date;
  title: string;
  /** The routine behind it, which can be skipped for a night. */
  routine?: Routine;
  changes: (home: Home) => Change[];
}

/** What an evening's line says in place of a routine's name, while it still does that. */
const TITLES: Record<string, { step: string; title: string }> = {
  'porch-at-sunset': { step: 'porch-on', title: 'Porch lamp on' },
  'ottos-bedtime': { step: 'otto-dim', title: 'Otto’s lamps down to 15%' },
  night: { step: 'heat-down', title: 'Heat down to 62°' },
};
const titleOf = ({ id, name, steps }: Routine) =>
  TITLES[id] && steps.includes(TITLES[id].step) ? TITLES[id].title : name;

const hourFor = ({ when, time }: Routine) =>
  when === 'time'
    ? hoursIn(time)
    : when === 'sunset'
      ? SUNSET
      : when === 'sunrise'
        ? SUNRISE
        : null;

export function planOf(
  routines: readonly Routine[],
  tonight: {
    skipped: readonly string[];
    isUpLate: boolean;
    hasGuests: boolean;
  },
  home: Home
): Planned[] {
  const now = hourOf(home.at);
  const planned = routines.flatMap((routine): Planned[] => {
    const hour = hourFor(routine);
    const isHeld =
      !routine.isOn ||
      !routine.steps.length ||
      routine.who === 'away' ||
      tonight.skipped.includes(routine.id) ||
      (routine.unless === 'late' && tonight.isUpLate) ||
      (routine.unless === 'guests' && tonight.hasGuests) ||
      !DAYS[routine.days].days.some(day => day === home.at.getDay());
    if (hour === null || hour <= now || isHeld) return [];
    return [
      {
        id: routine.id,
        at: atHour(home.at, hour),
        title: titleOf(routine),
        routine,
        changes: then => changesOf(routine.steps, then),
      },
    ];
  });
  const washer = home.devices.find(device => device.id === 'washer');
  if (washer?.type === 'machine' && washer.on)
    planned.push({
      id: 'washing',
      at: atHour(home.at, WASH_ENDS),
      title: 'Washing done',
      changes: () => [{ deviceId: 'washer', set: { on: false } }],
    });
  return planned.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Degrees a heated room loses in an hour once its heat is turned down. */
const COOLING = 1.2;

/** The house at a later hour, if nothing but the plan touches it. */
export function houseAhead(
  home: Home,
  plan: readonly Planned[],
  at: Date
): Home {
  let then = home;
  let cooledFrom = home.at;
  for (const one of plan) {
    if (one.at > at) break;
    const next = apply(then, one.changes(then));
    if (
      next.devices.some((device, index) => {
        const was = then.devices[index];
        return (
          device.type === 'climate' &&
          was.type === 'climate' &&
          device.target !== was.target
        );
      })
    )
      cooledFrom = one.at;
    then = next;
  }
  const hours = (at.getTime() - cooledFrom.getTime()) / 3_600_000;
  return {
    ...then,
    at,
    devices: then.devices.map(device =>
      device.type === 'climate' &&
      device.target !== undefined &&
      device.target < device.temperature - 3
        ? {
            ...device,
            temperature: Math.max(
              device.target,
              device.temperature - hours * COOLING
            ),
          }
        : device
    ),
  };
}
