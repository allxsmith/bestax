import { createContext, use, useEffect, useState } from 'react';
import {
  thermostat,
  type Change,
  type DayUse,
  type House,
  type Reading,
} from '../stat';

export interface HouseState {
  house: House;
  now: Date;
  /** Each day of the last year, and what it used. */
  days: readonly DayUse[];
  /** Changes the house. It shows at once, and goes back if the house couldn't. Says whether it could. */
  send: (change: Change) => Promise<boolean>;
}

export const HouseContext = createContext<HouseState | null>(null);

/** The house, and the way to change it. */
export function useHouse(): HouseState {
  const state = use(HouseContext);
  if (!state) throw new Error('useHouse needs HouseProvider around it.');
  return state;
}

/** A room's readings between two moments, or undefined until they're here. */
export function useReadings(roomId: string, from: Date, to: Date) {
  const strip = `${roomId} ${from.getTime()}`;
  const key = `${strip} ${to.getTime()}`;
  const [got, setGot] = useState<{ key: string; list: readonly Reading[] }>();
  useEffect(() => {
    let isOver = false;
    const [room, start, end] = key.split(' ');
    const take = (list: readonly Reading[]) => {
      if (!isOver) setGot({ key, list });
    };
    thermostat
      .readings(room, new Date(Number(start)), new Date(Number(end)))
      // Without them a chart is empty, and says so.
      .then(take, () => take([]));
    return () => {
      isOver = true;
    };
  }, [key]);
  // While a later end of the same strip is read, what's here already stays.
  return got?.key.startsWith(`${strip} `) ? got.list : undefined;
}
