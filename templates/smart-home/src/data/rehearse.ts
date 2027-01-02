/** What a routine would change if it ran now, and what it would leave. */
import type { Home } from '../hub';
import { apply, needed } from '../home/changes';
import {
  deviceOf,
  isLocked,
  isOn,
  isOpen,
  levelOf,
  listed,
  ofType,
} from '../home/read';
import { changesOf } from './steps';

export interface Rehearsal {
  after: Home;
  /** Rooms that would look different, by id. */
  places: string[];
  /** Whether anything would. */
  isChanging: boolean;
  /** What changes, in a sentence, or nothing. */
  words: string;
  /** What it would leave open or on, with the step that sees to it. */
  missed?: { words: string; step: string };
}

const inWords = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
];
const SHUTS = ['front-lock', 'lamps-down', 'lamps-off', 'heat-down'];

export function rehearse(
  home: Home,
  steps: readonly string[],
  degrees: (fahrenheit: number) => string
): Rehearsal {
  const wanted = needed(home, changesOf(steps, home));
  const after = apply(home, wanted);
  const name = (id: string) =>
    (home.rooms.find(room => room.id === id)?.name ?? id)
      .toLowerCase()
      .replace(/^otto/, 'Otto');
  const the = (id: string) =>
    id === 'otto' ? 'Otto’s room' : `the ${name(id)}`;
  const levels = home.rooms.map(({ id }) => ({
    id,
    was: levelOf(home, id),
    is: levelOf(after, id),
  }));
  const isGarageShut = isOpen(home, 'garage') && !isOpen(after, 'garage');
  const isLockedNow = !isLocked(home) && isLocked(after);
  const dark = levels.filter(({ was, is }) => was && !is).map(({ id }) => id);
  const garageToo = isGarageShut && dark.includes('garage');
  const rooms = dark.filter(id => !(garageToo && id === 'garage'));
  const moved = levels.filter(({ was, is }) => is && was !== is);
  const blinds = [home, after].map(
    one => ofType(one, 'blind').filter(blind => blind.down).length
  );
  const offs = after.devices.filter(
    device =>
      (device.type === 'machine' || device.type === 'plug') &&
      !device.on &&
      isOn(home, device.id)
  );
  const heated = ofType(after, 'climate').filter(
    ({ target }) => target !== undefined
  );
  const warmed = heated.filter(({ id, target }) => {
    const was = deviceOf(home, id);
    return was?.type === 'climate' && was.target !== target;
  });
  const parts = [
    ...(isGarageShut ? ['the garage shuts'] : []),
    ...(isLockedNow ? ['the front door locks'] : []),
    ...(rooms.length
      ? [
          `${garageToo ? 'its lamp and ' : ''}${
            rooms.length < 3
              ? listed(rooms.map(the))
              : `${inWords[rooms.length]} rooms`
          } go${rooms.length === 1 && !garageToo ? 'es' : ''} dark`,
        ]
      : garageToo
        ? ['its lamp goes off']
        : []),
    ...(moved.length > 2
      ? [`lamps come on in ${inWords[moved.length]} rooms`]
      : moved.map(
          ({ id, was, is }) =>
            `${the(id)} ${is < was ? 'dims' : 'comes up'} to ${is}%`
        )),
    ...(blinds[1] > blinds[0] ? ['the blinds come down'] : []),
    ...(blinds[1] < blinds[0] ? ['the blinds go up'] : []),
    ...(offs.length
      ? [
          `${listed(offs.map(device => `the ${device.name.toLowerCase()}`))} ${offs.length > 1 ? 'go' : 'goes'} off`,
        ]
      : []),
    ...(warmed.length
      ? [
          `the heat goes to ${degrees(warmed[0].target ?? 0)}${
            warmed.length === heated.length
              ? ''
              : ` in ${
                  warmed.length < 3
                    ? listed(warmed.map(({ roomId }) => the(roomId)))
                    : `${inWords[warmed.length]} rooms`
                }`
          }`,
        ]
      : []),
  ];
  const sentence =
    parts.length > 1
      ? `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}`
      : (parts[0] ??
        // Too small for the sums above, such as one lamp of two.
        listed(
          wanted.map(
            ({ deviceId }) =>
              `the ${deviceOf(home, deviceId)?.name.toLowerCase()}`
          )
        ).replace(/.$/, '$& would change'));
  const places = [
    ...new Set([
      ...(isGarageShut ? ['garage'] : []),
      ...(isLockedNow ? ['hall'] : []),
      ...levels.filter(({ was, is }) => was !== is).map(({ id }) => id),
      ...offs.map(device => device.roomId).filter(id => id !== 'porch'),
    ]),
  ];
  // Only a routine that shuts things can miss one.
  const isShutting = steps.some(step => SHUTS.includes(step));
  const oven = deviceOf(after, 'oven');
  const missed = !isShutting
    ? undefined
    : oven && isOn(after, 'oven')
      ? {
          words: 'The oven is on and no step turns it off.',
          step: 'oven-off',
        }
      : isOpen(after, 'garage')
        ? {
            words: 'The garage is open and no step shuts it.',
            step: 'garage-close',
          }
        : undefined;
  return {
    after,
    isChanging: wanted.length > 0,
    places,
    words: sentence && `${sentence[0].toUpperCase()}${sentence.slice(1)}.`,
    missed,
  };
}
