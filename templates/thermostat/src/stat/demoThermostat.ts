/**
 * The demo's thermostat, in memory: four rooms on a schedule, on one evening in
 * January, which it always is. What you change stays in this browser.
 */
import { z } from 'zod';
import { autoRange } from '../features/Auto';
import { keep } from '../data/kept';
import { NOW, readingsOf, daysOf, SINCE, WEEK } from './demoHistory';
import { apply, targetNow } from './plan';
import type {
  Controls,
  Doing,
  House,
  Reading,
  Room,
  Thermostat,
} from './types';

const CONTROLS: Controls = {
  system: 'heat',
  fan: 'with',
  week: WEEK,
  away: {
    from: new Date(2027, 0, 29, 9),
    until: new Date(2027, 0, 31, 16),
    target: 58,
  },
  low: 55,
  high: 74,
  gap: 4,
  rest: 5,
  isLocked: false,
};

const room = (id: string, name: string, rest: Partial<Room> = {}): Room => ({
  id,
  name,
  temperature: 68,
  offset: 0,
  hold: null,
  battery: 80,
  ...rest,
});
const ROOMS: readonly Room[] = [
  room('living', 'Living room', { battery: 92 }),
  room('kitchen', 'Kitchen', { battery: 71 }),
  room('bedroom', 'Bedroom', {
    hold: { target: 64, until: null },
    battery: 64,
  }),
  room('work', 'Workroom', { offset: -8, battery: 88 }),
];

const last = (list: readonly Reading[]) => list[list.length - 1];
const LIVING = last(readingsOf(ROOMS[0], CONTROLS));

const START: House = {
  at: NOW,
  outside: LIVING.outside,
  doing: LIVING.doing,
  rooms: ROOMS.map(one => ({
    ...one,
    temperature: last(readingsOf(one, CONTROLS)).inside,
  })),
  controls: CONTROLS,
  since: SINCE,
};

const step = z.object({ at: z.number(), target: z.number() });
const saved = z.object({
  controls: z.object({
    system: z.enum(['heat', 'cool', 'auto', 'off']),
    fan: z.enum(['with', 'always', 'some']),
    week: z.array(z.array(step).min(1)).length(7),
    away: z
      .object({
        from: z.coerce.date(),
        until: z.coerce.date(),
        target: z.number(),
      })
      .nullable(),
    low: z.number(),
    high: z.number(),
    gap: z.number(),
    rest: z.number(),
    isLocked: z.boolean(),
  }),
  rooms: z.record(
    z.string(),
    z.object({
      name: z.string(),
      offset: z.number(),
      hold: z
        .object({ target: z.number(), until: z.coerce.date().nullable() })
        .nullable(),
    })
  ),
});
type Saved = z.output<typeof saved>;

const savedOf = ({ controls, rooms }: House): Saved => ({
  controls: {
    ...controls,
    week: controls.week.map(day => day.map(one => ({ ...one }))),
  },
  rooms: Object.fromEntries(
    rooms.map(({ id, name, offset, hold }) => [id, { name, offset, hold }])
  ),
});

/** Whether any room is a half degree from where it's wanted. */
function doingIn(house: House): Doing | null {
  const { controls, rooms } = house;
  const { system, low, gap } = controls;
  const calls = (warmTo: (target: number) => number, coolTo?: number) =>
    rooms.some(one => one.temperature < warmTo(targetNow(house, one)) - 0.5)
      ? 'heat'
      : coolTo !== undefined &&
          rooms.some(
            one => one.temperature > targetNow(house, one) + coolTo + 0.5
          )
        ? 'cool'
        : null;
  if (system === 'off') return calls(() => low);
  if (system === 'heat') return calls(target => target);
  if (system === 'cool') return calls(() => low, 0);
  return calls(
    target => autoRange(target, gap).heatTo,
    autoRange(0, gap).coolOver
  );
}

export function demoThermostat(): Thermostat {
  const kept = keep<Saved>('house', saved, savedOf(START));
  const read = (): House => {
    const { controls, rooms } = kept.get();
    const house = {
      ...START,
      controls,
      rooms: ROOMS.map((one, at) => ({
        ...one,
        ...rooms[one.id],
        temperature: START.rooms[at].temperature,
      })),
    };
    return { ...house, doing: doingIn(house) };
  };
  return {
    now: () => NOW,
    read: async () => read(),
    watch: onChange => kept.subscribe(() => onChange(read())),
    send: async change => kept.set(savedOf(apply(read(), change))),
    readings: async (roomId, from, to) => {
      const found = ROOMS.find(one => one.id === roomId);
      return found
        ? readingsOf(found, CONTROLS).filter(({ at }) => at >= from && at <= to)
        : [];
    },
    days: async (from, to) => daysOf(from, to),
  };
}
