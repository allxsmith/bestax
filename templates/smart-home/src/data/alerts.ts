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
      });
  if (settings.tellsOpenDoors && ofType(home, 'garage').some(one => one.open)) {
    const opened = since(today, 'garage-door', set => set.open === true);
    alerts.push({
      id: 'garage',
      icon: 'warehouse',
      title: 'Garage still open',
      text: `${opened ? `Since ${clock(opened)}. ` : ''}Nobody’s in there.`,
      to: '/rooms/garage',
      fix: closeGarage,
    });
  }
  for (const device of home.devices) {
    if (!device.online)
      alerts.push({
        id: device.id,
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
        id: device.id,
        icon: 'battery-quarter',
        title: `${where(device.roomId)} ${device.name.toLowerCase()} is at ${device.battery}%`,
        text: 'It takes a CR2032, the flat round kind.',
        to: '/settings',
      });
  }
  return alerts;
}
