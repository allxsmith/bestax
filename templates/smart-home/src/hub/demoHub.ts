/**
 * The demo's house, in memory: what it holds, and everything that happened in
 * it on Thursday, October 7, 2027, up to 6:38 PM, which it always is. A reload
 * puts it back.
 */
import { apply, inverse, merged } from '../home/changes';
import { atHour, hourOf } from '../home/time';
import type {
  Change,
  Command,
  Device,
  Happening,
  Home,
  HomeHub,
  Reason,
  Room,
} from './types';

const NOW = new Date(2027, 9, 7, 18, 38);

const ROOMS: readonly Room[] = [
  { id: 'study', name: 'Study', floor: 'Attic' },
  { id: 'bedroom', name: 'Bedroom', floor: 'Upstairs' },
  { id: 'bath', name: 'Bathroom', floor: 'Upstairs' },
  { id: 'otto', name: 'Otto’s room', floor: 'Upstairs' },
  { id: 'living', name: 'Living room', floor: 'Downstairs' },
  { id: 'kitchen', name: 'Kitchen', floor: 'Downstairs' },
  { id: 'hall', name: 'Hall', floor: 'Downstairs' },
  { id: 'garage', name: 'Garage', floor: 'Outside' },
  { id: 'porch', name: 'Porch', floor: 'Outside' },
];

/** What a room settles at, in °F. */
const WARMTH: Record<string, number> = {
  study: 67,
  bedroom: 66,
  bath: 69,
  otto: 68,
  living: 69,
  kitchen: 70,
  hall: 68,
  garage: 58,
  porch: 54,
};
const HEATED = Object.keys(WARMTH).filter(
  room => room !== 'garage' && room !== 'porch'
);

const LAMPS: Record<string, readonly string[]> = {
  study: ['Desk'],
  bedroom: ['Casey’s side', 'Juniper’s side'],
  bath: ['Ceiling'],
  otto: ['Bunk', 'Desk'],
  living: ['By the sofa', 'Shelves', 'Fireplace'],
  kitchen: ['Over the island', 'Under the cabinet'],
  hall: ['Stairs'],
  garage: ['Ceiling'],
  porch: ['By the door'],
};

const lampsTo = (room: string, level: number): Change[] =>
  LAMPS[room].map((_, at) => ({
    deviceId: `${room}-lamp-${at + 1}`,
    set: level ? { on: true, level } : { on: false },
  }));
const set = (deviceId: string, command: Command): Change => ({
  deviceId,
  set: command,
});
const heatTo = (target: number) =>
  HEATED.map(room => set(`${room}-heat`, { target }));
const blinds = (down: boolean) =>
  ['bedroom', 'otto', 'living', 'kitchen', 'study'].map(room =>
    set(`${room}-blind`, { down })
  );
const frontOpens = [
  set('front-lock', { locked: false }),
  set('front-door', { open: true }),
];
const frontShuts = [
  set('front-door', { open: false }),
  set('front-lock', { locked: true }),
];

/** How far the day swings where nothing heats: coldest at 3 AM, warmest at 3 PM. */
const SWING: Record<string, number> = { porch: 9, garage: 3 };
const swing = (hour: number) => Math.sin(((hour - 9) / 12) * Math.PI);

/** How warm a room is for the heat's hours: cool overnight, and up from 6:30. */
const warmthAt = (room: string, hour: number) => {
  if (SWING[room])
    return (
      Math.round(
        (WARMTH[room] + SWING[room] * (swing(hour) - swing(18.5))) * 10
      ) / 10
    );
  const away =
    hour < 6.5
      ? -4 + Math.max(0, 1 - hour)
      : hour < 8
        ? -4 + ((hour - 6.5) / 1.5) * 4
        : 0;
  // Lids, doors and sunshine move it a little through a day.
  const sway = 0.35 * Math.sin(hour * 1.1 + room.length);
  const settled = hour >= hourOf(NOW) - 0.5 ? 0 : sway;
  return Math.round((WARMTH[room] + away + settled) * 10) / 10;
};

/** The house at midnight: everybody in bed, nothing on. */
const MIDNIGHT: Home = {
  at: atHour(NOW, 0),
  rooms: ROOMS,
  devices: ROOMS.flatMap(({ id: roomId }): Device[] => {
    const on = { roomId, online: true };
    return [
      ...LAMPS[roomId].map((name, at): Device => ({
        ...on,
        id: `${roomId}-lamp-${at + 1}`,
        name,
        type: 'lamp',
        on: false,
        level: 60,
        color: '#ffd9a0',
      })),
      {
        ...on,
        id: `${roomId}-heat`,
        name: HEATED.includes(roomId) ? 'Heat' : 'Thermometer',
        type: 'climate',
        temperature: warmthAt(roomId, 0),
        ...(HEATED.includes(roomId) && { target: 62 }),
      },
    ];
  }).concat([
    {
      id: 'front-door',
      name: 'Front door',
      roomId: 'hall',
      online: true,
      type: 'door',
      open: false,
    },
    {
      id: 'front-lock',
      name: 'Front door lock',
      roomId: 'hall',
      online: true,
      battery: 71,
      type: 'lock',
      locked: true,
    },
    {
      id: 'garage-door',
      name: 'Garage door',
      roomId: 'garage',
      online: true,
      type: 'garage',
      open: false,
    },
    {
      id: 'car',
      name: 'Parking sensor',
      roomId: 'garage',
      online: true,
      battery: 90,
      type: 'sensor',
      reads: 'car',
      on: true,
    },
    {
      id: 'washer',
      name: 'Washing machine',
      roomId: 'garage',
      online: true,
      type: 'machine',
      on: false,
      watts: 620,
      setting: 'Warm',
    },
    {
      id: 'heat-pump',
      name: 'Heat pump',
      roomId: 'porch',
      online: true,
      type: 'machine',
      on: true,
      watts: 540,
    },
    {
      id: 'oven',
      name: 'Oven',
      roomId: 'kitchen',
      online: true,
      type: 'machine',
      on: false,
      watts: 1480,
      setting: '380°',
    },
    {
      id: 'fridge',
      name: 'Fridge',
      roomId: 'kitchen',
      online: true,
      type: 'machine',
      on: true,
      watts: 41,
    },
    {
      id: 'kitchen-leak',
      name: 'Leak sensor',
      roomId: 'kitchen',
      online: true,
      battery: 84,
      type: 'sensor',
      reads: 'leak',
      on: false,
    },
    {
      id: 'towel-rail',
      name: 'Towel rail',
      roomId: 'bath',
      online: true,
      type: 'plug',
      on: false,
      watts: 90,
    },
    {
      id: 'bath-fan',
      name: 'Bathroom fan',
      roomId: 'bath',
      online: true,
      type: 'plug',
      on: false,
      watts: 18,
    },
    {
      id: 'bath-leak',
      name: 'Leak sensor',
      roomId: 'bath',
      online: true,
      battery: 66,
      type: 'sensor',
      reads: 'leak',
      on: false,
    },
    {
      id: 'study-screen',
      name: 'Study screen',
      roomId: 'study',
      online: true,
      type: 'plug',
      on: false,
      watts: 28,
    },
    {
      id: 'hall-smoke',
      name: 'Smoke alarm',
      roomId: 'hall',
      online: true,
      battery: 58,
      type: 'sensor',
      reads: 'smoke',
      on: false,
    },
    {
      id: 'hall-sensor',
      name: 'Hall sensor',
      roomId: 'hall',
      online: false,
      heard: atHour(NOW, 14 + 10 / 60),
      battery: 38,
      type: 'sensor',
      reads: 'leak',
      on: false,
    },
    {
      id: 'garden-tap',
      name: 'Garden tap',
      roomId: 'porch',
      online: true,
      battery: 77,
      type: 'plug',
      on: false,
      watts: 2,
    },
    {
      id: 'porch-camera',
      name: 'Front door camera',
      roomId: 'porch',
      online: true,
      type: 'camera',
      covered: false,
    },
    {
      id: 'drive-camera',
      name: 'Drive camera',
      roomId: 'porch',
      online: true,
      type: 'camera',
      covered: false,
    },
    {
      id: 'garden-camera',
      name: 'Garden camera',
      roomId: 'porch',
      online: true,
      type: 'camera',
      covered: false,
    },
    {
      id: 'living-camera',
      name: 'Living room camera',
      roomId: 'living',
      online: true,
      type: 'camera',
      covered: true,
    },
    {
      id: 'parcel',
      name: 'Parcel watch',
      roomId: 'porch',
      online: true,
      type: 'sensor',
      reads: 'parcel',
      on: false,
    },
    ...['study', 'bedroom', 'otto', 'living', 'kitchen'].map(
      (roomId): Device => ({
        id: `${roomId}-blind`,
        name: 'Blind',
        roomId,
        online: true,
        battery: roomId === 'kitchen' ? 62 : 74,
        type: 'blind',
        down: true,
      })
    ),
    ...(
      [
        ['study', 1],
        ['bedroom', 2],
        ['bath', 1],
        ['otto', 1],
        ['living', 2],
        ['kitchen', 1],
        ['hall', 1],
      ] as const
    ).flatMap(([roomId, windows]) =>
      Array.from({ length: windows }, (_, at): Device => ({
        id: `${roomId}-window-${at + 1}`,
        name: 'Window sensor',
        roomId,
        online: true,
        battery: roomId === 'bedroom' && at === 0 ? 9 : 80 - at * 7,
        type: 'window',
        open: false,
      }))
    ),
  ]),
};

const h = (hour: number, minute = 0) => hour + minute / 60;
type Entry = [
  hour: number,
  changes: Change[],
  reason?: Reason & { roomId?: string },
];
const said = (
  kind: Reason['kind'],
  title: string,
  because: string,
  roomId?: string
) => ({ kind, title, because, roomId });

const DAY: Entry[] = [
  [
    h(2, 14),
    [...frontOpens, ...lampsTo('hall', 40)],
    said(
      'door',
      'Front door open for 3 minutes',
      'Juniper, from inside. The hall lamp came on with it.',
      'hall'
    ),
  ],
  [h(2, 17), frontShuts],
  [h(2, 19), lampsTo('hall', 0)],
  [
    h(6, 30),
    [...heatTo(69), ...lampsTo('bedroom', 50), set('towel-rail', { on: true })],
    said('heat', 'Heat up to 69°', 'The Morning routine, weekdays at 6:30.'),
  ],
  [h(6, 36), lampsTo('bath', 80)],
  [h(6, 42), lampsTo('hall', 50)],
  [
    h(6, 45),
    [...blinds(false), ...lampsTo('kitchen', 60)],
    said(
      'routine',
      'Blinds up, kitchen lamps to 60%',
      'The Morning routine.',
      'kitchen'
    ),
  ],
  [h(6, 54), lampsTo('otto', 60)],
  [h(7, 20), [set('bath-fan', { on: true })]],
  [h(7, 36), lampsTo('bath', 0)],
  [h(8), lampsTo('otto', 0)],
  [
    h(8, 6),
    [...lampsTo('kitchen', 0), ...lampsTo('bedroom', 0)],
    said('lamp', 'Kitchen lamps off', 'The Morning routine ended.', 'kitchen'),
  ],
  [h(8, 8), frontOpens],
  [
    h(8, 10),
    frontShuts,
    said(
      'door',
      'Front door locked',
      'Casey, with the button by the door.',
      'hall'
    ),
  ],
  [h(8, 12), lampsTo('hall', 0)],
  [h(8, 14), [set('garage-door', { open: true })]],
  [
    h(8, 16),
    [set('garage-door', { open: false }), set('car', { on: false })],
    said(
      'door',
      'Casey drove off',
      'The garage shut itself behind the car.',
      'garage'
    ),
  ],
  [h(8, 36), [...lampsTo('study', 50), set('study-screen', { on: true })]],
  [
    h(9, 2),
    frontOpens,
    said(
      'person',
      'Marnie Tull came in',
      'Her dog walking pass, good from 9 to 11 on weekdays.',
      'hall'
    ),
  ],
  [h(9, 5), frontShuts],
  [
    h(10, 58),
    frontOpens,
    said(
      'person',
      'Marnie Tull left',
      'The door locked itself a minute later.',
      'hall'
    ),
  ],
  [h(10, 59), frontShuts],
  [h(12), lampsTo('study', 0)],
  [h(13), lampsTo('study', 60)],
  [
    h(13, 40),
    [set('parcel', { on: true })],
    said(
      'camera',
      'A parcel on the step',
      'The porch camera saw something left there.',
      'porch'
    ),
  ],
  [
    h(15, 35),
    [...frontOpens, set('parcel', { on: false })],
    said('person', 'Otto came home', 'His own code on the front door.', 'hall'),
  ],
  [h(15, 38), frontShuts],
  [h(15, 42), [...lampsTo('otto', 75), ...lampsTo('living', 70)]],
  [h(17, 12), lampsTo('study', 0)],
  [
    h(17, 32),
    [set('washer', { on: true })],
    said(
      'machine',
      'Washing started',
      'Juniper, a warm wash, done at 7:02.',
      'garage'
    ),
  ],
  [
    h(17, 52),
    [
      set('garage-door', { open: true }),
      set('car', { on: true }),
      ...lampsTo('garage', 60),
    ],
    said('door', 'Garage door opened', 'Casey, from the car.', 'garage'),
  ],
  [
    h(17, 54),
    [...lampsTo('kitchen', 80), ...lampsTo('hall', 50)],
    said(
      'lamp',
      'Kitchen lamps to 80%',
      'The switch by the fridge.',
      'kitchen'
    ),
  ],
  [
    h(17, 58),
    [set('oven', { on: true })],
    said('machine', 'Oven on, 380°', 'Casey, from the dial.', 'kitchen'),
  ],
];

/** Each room's thermometer, twice an hour. */
const READINGS: Entry[] = Array.from({ length: 37 }, (_, at) => [
  (at + 1) / 2,
  ROOMS.map(({ id }) =>
    set(`${id}-heat`, { temperature: warmthAt(id, (at + 1) / 2) })
  ),
]);

let home: Home = { ...MIDNIGHT, at: NOW };
/** Oldest first. */
let happenings: Happening[] = [...DAY, ...READINGS]
  .sort(([a], [b]) => a - b)
  .map(([hour, changes, reason], at) => {
    const before = home;
    home = apply(home, changes);
    return {
      id: `day-${at}`,
      at: atHour(NOW, hour),
      changes,
      hasClip: Boolean(reason),
      ...reason,
      ...(reason?.title === 'Garage door opened' && {
        undo: {
          label: 'Close it',
          changes: [set('garage-door', { open: false })],
        },
      }),
      ...(reason?.title === 'Kitchen lamps to 80%' && {
        undo: {
          label: 'Put back',
          changes: inverse(before, lampsTo('kitchen', 80)),
        },
      }),
    };
  });

const watchers = new Set<(home: Home) => void>();

/** The front door locks itself a minute after it's unlocked, unless it's open. */
let relock: ReturnType<typeof setTimeout> | undefined;
const lockLater = () => {
  clearTimeout(relock);
  relock = setTimeout(() => {
    const isOn = (id: string, test: (device: Device) => boolean) =>
      home.devices.some(device => device.id === id && test(device));
    if (isOn('front-door', one => one.type === 'door' && one.open)) lockLater();
    else if (isOn('front-lock', one => one.type === 'lock' && !one.locked))
      void demoHub.send(
        [set('front-lock', { locked: true })],
        said('door', 'Front door locked', 'It locked itself after a minute.')
      );
  }, 60_000);
};

export const demoHub: HomeHub = {
  // The demo's clock stands at one evening.
  now: () => NOW,
  read: async at =>
    at
      ? {
          ...apply(
            MIDNIGHT,
            happenings.flatMap(one => (one.at <= at ? one.changes : []))
          ),
          at,
        }
      : home,
  watch: onChange => {
    watchers.add(onChange);
    return () => watchers.delete(onChange);
  },
  send: async (changes, reason) => {
    const ids = changes.map(change => change.deviceId).join();
    const silent = home.devices.find(
      device =>
        !device.online && changes.some(change => change.deviceId === device.id)
    );
    if (silent) throw new Error(`${silent.name} isn’t answering.`);
    const before = home;
    home = apply(home, changes);
    const last = happenings.at(-1);
    // A lamp's slider sends as it moves, and the history keeps where it stopped.
    // A door's lines stay apart: unlocked, then locked.
    const same =
      reason.kind !== 'door' &&
      last?.id.startsWith('app-') &&
      last.kind === reason.kind &&
      last.changes.map(change => change.deviceId).join() === ids &&
      last.because === reason.because
        ? last
        : undefined;
    happenings = [
      ...(same ? happenings.slice(0, -1) : happenings),
      {
        ...reason,
        id: same ? same.id : `app-${happenings.length}`,
        at: NOW,
        roomId: before.devices.find(one => one.id === changes[0]?.deviceId)
          ?.roomId,
        changes: same
          ? changes.map((change, at) => ({
              ...change,
              set: { ...same.changes[at].set, ...change.set },
            }))
          : changes,
        // All the way back: to where it was before the first of them.
        undo: {
          label: 'Put back',
          changes: merged([
            ...inverse(before, changes),
            ...(same?.undo?.changes ?? []),
          ]),
        },
      },
    ];
    watchers.forEach(tell => tell(home));
    if (changes.some(one => one.set.locked === false)) lockLater();
  },
  history: async (from, to) =>
    happenings.filter(({ at }) => at >= from && at <= to).reverse(),
};
