/** Plain questions about a house, answered from its devices. */
import type { Device, DeviceOf, DeviceType, Home } from '../hub';

export const ofType = <T extends DeviceType>(
  home: Home,
  type: T,
  roomId?: string
) =>
  home.devices.filter(
    (device): device is DeviceOf<T> =>
      device.type === type && (!roomId || device.roomId === roomId)
  );

export const deviceOf = (home: Home, id: string): Device | undefined =>
  home.devices.find(device => device.id === id);

export const roomOf = (home: Home, id: string) =>
  home.rooms.find(room => room.id === id);

/** How bright a room's lamps are, 0 to 100: its brightest one. */
export const levelOf = (home: Home, roomId: string) =>
  Math.max(
    0,
    ...ofType(home, 'lamp', roomId).map(lamp => (lamp.on ? lamp.level : 0))
  );

export const temperatureOf = (home: Home, roomId: string) =>
  ofType(home, 'climate', roomId)[0]?.temperature;

/** What the heat is set to. The rooms can differ, so it's what most are. */
export function heatOf(home: Home): number | undefined {
  const counts = new Map<number, number>();
  for (const { target } of ofType(home, 'climate'))
    if (target !== undefined) counts.set(target, (counts.get(target) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export const litRooms = (home: Home) =>
  home.rooms.filter(room => levelOf(home, room.id) > 0);

export const isOpen = (home: Home, type: 'door' | 'garage' | 'window') =>
  ofType(home, type).some(one => one.open);

export const isLocked = (home: Home) =>
  ofType(home, 'lock').every(lock => lock.locked);

export const isOn = (home: Home, id: string) => {
  const device = deviceOf(home, id);
  return Boolean(device && 'on' in device && device.on);
};

export const count = (number: number, one: string, many = `${one}s`) =>
  `${number} ${number === 1 ? one : many}`;

/** "a, b and c". */
export const listed = (words: readonly string[]) =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

/** The one line a house opens with: what's open, or that nothing is. */
export function headline(home: Home): string[] {
  const isGarageOpen = isOpen(home, 'garage');
  const windows = ofType(home, 'window').filter(one => one.open).length;
  if (isOpen(home, 'door')) return ['The front door is open.'];
  if (!isLocked(home))
    return [
      'The front door is unlocked.',
      ...(isGarageOpen ? ['The garage is open too.'] : []),
    ];
  if (isGarageOpen) return ['Doors locked.', 'The garage is still open.'];
  if (windows) return ['Doors locked.', `${count(windows, 'window')} open.`];
  return ['All shut and locked.'];
}

export const lampLine = (home: Home) => {
  const lit = litRooms(home).length;
  return lit ? `${count(lit, 'room')} lit` : 'No lamps on';
};
