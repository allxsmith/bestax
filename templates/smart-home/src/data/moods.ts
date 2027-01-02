import type { Change, Home, Reason } from '../hub';
import { lampsTo } from '../home/commands';
import { changesOf } from './steps';

export interface Mood {
  id: string;
  name: string;
  icon: string;
  about: string;
  /** What it says once it's done. */
  said: string;
  /** `isShy` is the setting that keeps the indoor camera shut while anyone's in. */
  changes: (home: Home, isShy: boolean) => Change[];
}

const blinds = (home: Home, rooms: readonly string[]): Change[] =>
  home.devices
    .filter(device => device.type === 'blind' && rooms.includes(device.roomId))
    .map(({ id }) => ({ deviceId: id, set: { down: true } }));

const camera = (covered: boolean): Change => ({
  deviceId: 'living-camera',
  set: { covered },
});

const indoors = (home: Home) =>
  home.rooms.filter(room => room.floor !== 'Outside').map(room => room.id);

/** One press each, over the house and on the wall. */
export const MOODS: readonly Mood[] = [
  {
    id: 'dinner',
    name: 'Dinner',
    icon: 'utensils',
    about: 'Kitchen bright, the rest low',
    said: 'Dinner: kitchen up, the rest low',
    changes: (home, isShy) => [
      ...lampsTo(home, 'kitchen', 100),
      ...['living', 'hall'].flatMap(room => lampsTo(home, room, 25)),
      ...(isShy ? [camera(true)] : []),
    ],
  },
  {
    id: 'film-night',
    name: 'Film night',
    icon: 'clapperboard',
    about: 'Living room 10%, blinds down',
    said: 'Film night: living room to 10%, blinds down',
    changes: (home, isShy) => [
      ...lampsTo(home, 'living', 10),
      ...lampsTo(home, 'hall', 10),
      ...lampsTo(home, 'kitchen', 0),
      ...blinds(home, ['living', 'kitchen']),
      ...(isShy ? [camera(true)] : []),
    ],
  },
  {
    id: 'going-out',
    name: 'Going out',
    icon: 'arrow-right-from-bracket',
    about: 'Lamps off, lock, heat down',
    said: 'Going out: lamps off, doors locked, heat to 62°',
    changes: home => [
      ...[...indoors(home), 'garage'].flatMap(room => lampsTo(home, room, 0)),
      ...changesOf(
        ['oven-off', 'front-lock', 'garage-close', 'heat-down'],
        home
      ),
      // The indoor camera opens once nobody's in, and the other moods shut it.
      camera(false),
    ],
  },
  {
    id: 'goodnight',
    name: 'Goodnight',
    icon: 'moon',
    about: 'Lock up now, not at 10:30',
    said: 'Goodnight: locked up early',
    // Its own steps, so a change to the Lock up routine never leaves a door out.
    changes: (home, isShy) => [
      ...changesOf(
        ['garage-close', 'front-lock', 'lamps-down', 'blinds-down'],
        home
      ),
      ...(isShy ? [camera(true)] : []),
    ],
  },
];

export const moodReason = (mood: Mood): Reason => ({
  kind: 'routine',
  title: mood.said,
  because: 'Casey, with one press.',
});
