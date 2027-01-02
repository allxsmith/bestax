/** What's worth a look, under the bell, the worst first. */
import type { Change, Happening, Home, Reason } from '../hub';
import { byCasey } from '../home/commands';
import { ofType, roomOf } from '../home/read';
import { clock } from '../home/time';
import type { Settings } from './settings';

export interface Alert {
  id: string;
  icon: string;
  title: string;
  text: string;
  /** The page that shows it. */
  to: string;
  /** Worth the wall too, where a low battery can wait. */
  isUrgent?: boolean;
  fix?: { label: string; changes: Change[]; reason: Reason };
}

/** When a device last came to be as it is, from the history. */
export const since = (
  today: readonly Happening[],
  deviceId: string,
  isIt: (set: Change['set']) => boolean
) =>
  today.find(one =>
    one.changes.some(change => change.deviceId === deviceId && isIt(change.set))
  )?.at;

export const closeGarage = {
  label: 'Close it',
  changes: [{ deviceId: 'garage-door', set: { open: false } }],
  reason: byCasey('door', 'Garage door closed'),
};

export function alertsOf(
  home: Home,
  today: readonly Happening[],
  settings: Settings
): Alert[] {
  const where = (roomId: string) => roomOf(home, roomId)?.name ?? '';
  const alerts: Alert[] = [];
  for (const sensor of ofType(home, 'sensor'))
    if (sensor.on && (sensor.reads === 'leak' || sensor.reads === 'smoke'))
      alerts.push({
        id: sensor.id,
        icon: sensor.reads === 'leak' ? 'droplet' : 'fire',
        title: `${where(sensor.roomId)}: ${sensor.reads === 'leak' ? 'water' : 'smoke'}`,
        text:
          sensor.reads === 'leak'
            ? 'Shut the water off under the sink, then look.'
            : 'Get everyone out, then call for help.',
        to: `/rooms/${sensor.roomId}`,
        isUrgent: true,
      });
  // One that's only just been opened is somebody coming or going.
  const isLong = (at?: Date) =>
    !at || home.at.getTime() - at.getTime() >= 5 * 60_000;
  const opened = since(today, 'garage-door', set => set.open === true);
  if (
    settings.tellsOpenDoors &&
    isLong(opened) &&
    ofType(home, 'garage').some(one => one.open)
  )
    alerts.push({
      id: 'garage',
      icon: 'warehouse',
      title: 'Garage still open',
      text: `${opened ? `Since ${clock(opened)}. ` : ''}Nobody’s in there.`,
      to: '/rooms/garage',
      isUrgent: true,
      fix: closeGarage,
    });
  if (settings.tellsOpenDoors) {
    for (const door of ofType(home, 'door')) {
      const at = since(today, door.id, set => set.open === true);
      if (door.open && isLong(at))
        alerts.push({
          id: door.id,
          icon: 'door-open',
          title: `${door.name} still open`,
          text: at ? `Since ${clock(at)}.` : 'Nobody said when.',
          to: `/rooms/${door.roomId}`,
          isUrgent: true,
        });
    }
    const isAjar = ofType(home, 'door').some(door => door.open);
    for (const lock of isAjar ? [] : ofType(home, 'lock')) {
      const at = since(today, lock.id, set => set.locked === false);
      if (!lock.locked && isLong(at))
        alerts.push({
          id: lock.id,
          icon: 'lock-open',
          title: 'Front door unlocked',
          text: at ? `Since ${clock(at)}.` : 'It’s shut, but not locked.',
          to: `/rooms/${lock.roomId}`,
          isUrgent: true,
          fix: {
            label: 'Lock it',
            changes: [{ deviceId: lock.id, set: { locked: true } }],
            reason: byCasey('door', 'Front door locked'),
          },
        });
    }
  }
  // Its own ids, since a device with one of these may have an alert above too.
  for (const device of home.devices) {
    if (!device.online)
      alerts.push({
        id: `${device.id} silent`,
        icon: 'signal',
        title: `${device.name} isn’t answering`,
        text: `${device.heard ? `Last heard from at ${clock(device.heard)}. ` : ''}Move it closer to the hub, or change its battery.`,
        to: '/settings',
      });
    else if (
      settings.tellsBatteries &&
      device.battery !== undefined &&
      device.battery < 15
    )
      alerts.push({
        id: `${device.id} battery`,
        icon: 'battery-quarter',
        title: `${where(device.roomId)} ${device.name.toLowerCase()} is at ${device.battery}%`,
        text: 'It takes a CR2032, the flat round kind.',
        to: '/settings',
      });
  }
  return alerts;
}
