import { useHouse, useReadings } from '../data/house';
import { addDays, midnightOf } from '../stat/time';

/** A room's readings since the midnight some days back: 0 is today's. */
export function useDay(roomId: string, daysBack = 0) {
  const { now } = useHouse();
  return useReadings(roomId, addDays(midnightOf(now), -daysBack), now) ?? [];
}
