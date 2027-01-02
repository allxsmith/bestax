/** What the meter counted. A house's own comes from wherever its meter keeps it. */
import type { Device, Home } from '../hub';

/** The groups of the charts, in the order they stack, each with its color. */
export const GROUPS = [
  { id: 'heat', label: 'Heat and hot water', color: 'var(--chart-1)' },
  { id: 'cook', label: 'Kitchen', color: 'var(--chart-2)' },
  { id: 'wash', label: 'Laundry', color: 'var(--chart-3)' },
  { id: 'lamps', label: 'Lamps', color: 'var(--chart-4)' },
  { id: 'base', label: 'Always on', color: 'var(--chart-5)' },
] as const;
export type GroupId = (typeof GROUPS)[number]['id'];
export type Use = Record<GroupId, number>;

const HEAT = [
  0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 1.4, 1.2, 0.7, 0.4, 0.3, 0.3, 0.3, 0.3, 0.4,
  0.6, 0.8, 0.9, 0.5,
];
const COOK = [
  0, 0, 0, 0, 0, 0, 0.3, 0.6, 0.1, 0, 0, 0, 0.4, 0.1, 0, 0.1, 0.2, 0.9, 1.1,
];
const LAMPS = [
  0, 0, 0, 0, 0, 0, 0.04, 0.06, 0.02, 0.02, 0.02, 0.02, 0, 0.02, 0.02, 0.05,
  0.06, 0.08, 0.06,
];

/** Each hour since midnight, in kWh. The last isn't over. */
export const HOURS: readonly (Use & { label: string })[] = HEAT.map(
  (heat, hour) => ({
    label: `${hour % 12 || 12}${hour < 12 ? 'a' : 'p'}`,
    heat,
    cook: COOK[hour],
    wash: hour === 17 ? 0.3 : hour === 18 ? 0.5 : 0,
    lamps: LAMPS[hour],
    base: hour === 18 ? 0.08 : 0.12,
  })
);

export const sumOf = (rows: readonly Use[], group: GroupId) =>
  rows.reduce((sum, row) => sum + row[group], 0);
export const allOf = (rows: readonly Use[]) =>
  GROUPS.reduce((sum, { id }) => sum + sumOf(rows, id), 0);

/** By this time on a Thursday, as a rule. */
export const USUAL = 14.9;
/** The kWh a day the house aims for. */
export const AIM = 16;

/** How a day's power splits between the groups, before the day of it bends it. */
const SPLIT: Use = {
  heat: 0.55,
  cook: 0.21,
  wash: 0.07,
  lamps: 0.03,
  base: 0.14,
};

/** The last 30 days, today last and not finished. */
export const daysBefore = (
  today: Date
): (Use & { date: Date; kwh: number })[] =>
  Array.from({ length: 30 }, (_, at) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 29 + at
    );
    if (at === 29) {
      const use = Object.fromEntries(
        GROUPS.map(({ id }) => [id, sumOf(HOURS, id)])
      ) as Use;
      return { date, kwh: allOf(HOURS), ...use };
    }
    const kwh =
      15 +
      3.2 * Math.sin(at / 2.1) +
      2 * Math.cos(at * 1.7) +
      ((at + 3) % 7 > 4 ? 3.4 : 0) +
      at * 0.08;
    const use = { ...SPLIT };
    // Washing day takes its share from the heat.
    const more = at % 3 === 0 ? 0.06 : -0.03;
    use.wash += more;
    use.heat -= more;
    return {
      date,
      kwh,
      ...(Object.fromEntries(
        GROUPS.map(({ id }) => [id, use[id] * kwh])
      ) as Use),
    };
  });

/** What a lamp draws at its level, in watts. */
const lampWatts = (device: Device) =>
  device.type === 'lamp' && device.on ? (device.level * 40) / 300 : 0;

/** The router, the hub and the chargers. */
const STANDBY = 31;
const GROUP_OF: Record<string, GroupId> = {
  oven: 'cook',
  washer: 'wash',
  'heat-pump': 'heat',
  'towel-rail': 'heat',
  fridge: 'base',
};

export interface Running {
  name: string;
  where: string;
  watts: number;
  group: GroupId;
}

/** What's drawing power this minute, most first, with the small things together. */
export function runningNow(home: Home): Running[] {
  const roomOf = (device: Device) =>
    device.id === 'heat-pump'
      ? 'Outside'
      : (home.rooms.find(room => room.id === device.roomId)?.name ?? '');
  const lamps = home.devices.filter(device => lampWatts(device));
  const rooms = new Set(lamps.map(lamp => lamp.roomId)).size;
  const on = home.devices.flatMap(device =>
    (device.type === 'machine' || device.type === 'plug') && device.on
      ? [device]
      : []
  );
  const named = on.filter(device => GROUP_OF[device.id]);
  const rest = on.filter(device => !GROUP_OF[device.id]);
  const rows: Running[] = named.map(device => ({
    name: device.name,
    where: roomOf(device),
    watts: device.watts,
    group: GROUP_OF[device.id],
  }));
  if (lamps.length)
    rows.push({
      name: lamps.length === 1 ? 'One lamp' : `Lamps, ${lamps.length} of them`,
      where: rooms === 1 ? '1 room' : `${rooms} rooms`,
      watts: Math.round(lamps.reduce((sum, lamp) => sum + lampWatts(lamp), 0)),
      group: 'lamps',
    });
  rows.sort((a, b) => b.watts - a.watts);
  rows.push({
    name: 'Everything else',
    where: 'Whole house',
    watts: rest.reduce((sum, device) => sum + device.watts, STANDBY),
    group: 'base',
  });
  return rows;
}

export const wattsOf = (rows: readonly Running[]) =>
  rows.reduce((sum, { watts }) => sum + watts, 0);

/** "The oven is half of what’s running", from what is. */
export function loudest(rows: readonly Running[]): string {
  const [first] = rows;
  const part = first.watts / wattsOf(rows);
  const name = first.name.startsWith('Lamps')
    ? 'The lamps are'
    : first.name.startsWith('One') || first.name.startsWith('Everything')
      ? `${first.name} is`
      : `The ${first.name.toLowerCase()} is`;
  const share =
    part > 0.6
      ? 'most'
      : part > 0.45
        ? 'half'
        : part > 0.3
          ? 'a third'
          : part > 0.2
            ? 'a quarter'
            : 'the biggest part';
  return `${name} ${share}`;
}
