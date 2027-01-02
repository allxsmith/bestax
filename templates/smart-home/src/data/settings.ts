import { useCallback } from 'react';
import { z } from 'zod';
import { useHome } from '../home/context';
import { keep, useKept } from '../home/kept';
import type { Device } from '../hub/types';

const schema = z.object({
  /** How long a camera's clips stay. */
  clipDays: z.enum(['7', '14', '30']),
  isIndoorCovered: z.boolean(),
  tellsOpenDoors: z.boolean(),
  tellsBatteries: z.boolean(),
  quiet: z.enum(['none', '21-6', '22-6', '23-7']),
  unit: z.enum(['f', 'c']),
  /** Dollars for a kWh. */
  price: z.number().min(0).max(5),
  /** Names and rooms given to devices here. */
  devices: z.record(
    z.string(),
    z.object({ name: z.string(), roomId: z.string(), isGone: z.boolean() })
  ),
});
export type Settings = z.output<typeof schema>;

export const QUIET: Record<Settings['quiet'], string> = {
  none: 'Never',
  '21-6': '9 PM to 6 AM',
  '22-6': '10 PM to 6 AM',
  '23-7': '11 PM to 7 AM',
};

const settings = keep<Settings>('settings', schema, {
  clipDays: '14',
  isIndoorCovered: true,
  tellsOpenDoors: true,
  tellsBatteries: true,
  quiet: '22-6',
  unit: 'f',
  price: 0.24,
  devices: {},
});

export function useSettings() {
  const [value, set] = useKept(settings);
  return {
    settings: value,
    change: (next: Partial<Settings>) => set(was => ({ ...was, ...next })),
    /** Names, moves or removes one device. Nothing puts it back as the hub has it. */
    changeDevice: (id: string, next?: Settings['devices'][string]) =>
      set(was => {
        const { [id]: _, ...rest } = was.devices;
        return { ...was, devices: next ? { ...rest, [id]: next } : rest };
      }),
  };
}

/** Writes a temperature in the unit picked. The house always speaks °F. */
export function useDegrees() {
  const {
    settings: { unit },
  } = useSettings();
  return useCallback(
    (fahrenheit: number) =>
      `${Math.round(unit === 'f' ? fahrenheit : ((fahrenheit - 32) * 5) / 9)}°`,
    [unit]
  );
}

/**
 * Words that hold a temperature, such as "to 69°", in the unit picked. Three
 * figures are an oven's, and stay as its dial has them.
 */
export function useDegreeWords() {
  const degrees = useDegrees();
  return useCallback(
    (words: string) =>
      words.replace(/\b(\d{2})°/g, (_, number: string) =>
        degrees(Number(number))
      ),
    [degrees]
  );
}

/** The house's devices by the names and rooms they were given, less any removed. */
export function useDevices(): readonly Device[] {
  const { home } = useHome();
  const { settings } = useSettings();
  return home.devices
    .filter(({ id }) => !settings.devices[id]?.isGone)
    .map(device => {
      const given = settings.devices[device.id];
      return given
        ? { ...device, name: given.name, roomId: given.roomId }
        : device;
    });
}
