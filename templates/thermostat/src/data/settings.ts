import { z } from 'zod';
import { keep, useKept } from './kept';

const schema = z.object({
  unit: z.enum(['f', 'c']),
  clock: z.enum(['12', '24']),
  /** Dollars for a kWh. */
  price: z.number().min(0).max(5),
  filterChanged: z.coerce.date(),
  /** Days between one filter and the next. */
  filterEvery: z.number(),
  serviced: z.coerce.date(),
  help: z.object({ name: z.string(), phone: z.string() }),
});
export type Settings = z.output<typeof schema>;

const settings = keep<Settings>('settings', schema, {
  unit: 'f',
  clock: '12',
  price: 0.2,
  filterChanged: new Date(2026, 10, 20),
  filterEvery: 90,
  serviced: new Date(2026, 4, 6),
  help: { name: 'Coppice Heating', phone: '555 0142' },
});

export function useSettings() {
  const [value, set] = useKept(settings);
  return {
    settings: value,
    change: (next: Partial<Settings>) => set(was => ({ ...was, ...next })),
  };
}
