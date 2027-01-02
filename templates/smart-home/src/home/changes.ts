/** The house after something is done to it, which is all a rewind or a rehearsal is. */
import type { Change, Command, Device, Home } from '../hub';

const changed = (device: Device, set: Command): Device =>
  ({ ...device, ...set }) as Device;

export function apply(home: Home, changes: readonly Change[]): Home {
  if (!changes.length) return home;
  const byId = new Map<string, Command>();
  for (const { deviceId, set } of changes)
    byId.set(deviceId, { ...byId.get(deviceId), ...set });
  return {
    ...home,
    devices: home.devices.map(device => {
      const set = byId.get(device.id);
      return set ? changed(device, set) : device;
    }),
  };
}

/** What would put the house back as it was before `changes`. */
export function inverse(home: Home, changes: readonly Change[]): Change[] {
  return changes.flatMap(({ deviceId, set }) => {
    const device = home.devices.find(one => one.id === deviceId);
    if (!device) return [];
    const was = Object.fromEntries(
      Object.keys(set).map(key => [key, device[key as keyof Device]])
    ) as Command;
    return [{ deviceId, set: was }];
  });
}

/** Only the changes that would do something, so nothing is said to change twice. */
export const needed = (home: Home, changes: readonly Change[]): Change[] =>
  changes.filter(({ deviceId, set }) => {
    const device = home.devices.find(one => one.id === deviceId);
    return (
      device &&
      Object.entries(set).some(
        ([key, value]) => device[key as keyof Device] !== value
      )
    );
  });
