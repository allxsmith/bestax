/**
 * What the app needs from a real thermostat. `demoThermostat.ts` is the
 * demo's own, and the README works through one over HTTP. `index.ts` says
 * which is used, and nothing else in the app knows.
 *
 * Every temperature is in °F, and is written in the unit a person picked only
 * when it's drawn.
 */
export interface Thermostat {
  /** What time it is there: `new Date()`, for a house of your own. */
  now(): Date;
  /** The house as it is. */
  read(): Promise<House>;
  /** Calls back each time something changes. Returns a way to stop. */
  watch(onChange: (house: House) => void): () => void;
  /**
   * Changes a control of the house, or something of one room's. Rejects with
   * an Error whose message can be shown when it can't.
   */
  send(change: Change): Promise<void>;
  /** What one room's sensor wrote down between two moments, oldest first. */
  readings(roomId: string, from: Date, to: Date): Promise<readonly Reading[]>;
  /** What each day used between two days, both included, oldest first. */
  days(from: Date, to: Date): Promise<readonly DayUse[]>;
}

export interface House {
  /** The moment this is the house at. */
  at: Date;
  outside: number;
  /** What the system is doing. Null is resting. */
  doing: Doing | null;
  /** The thermostat's own room comes first. */
  rooms: readonly Room[];
  controls: Controls;
  /** The first day it has readings for. */
  since: Date;
}

export type Doing = 'heat' | 'cool';
export type System = Doing | 'auto' | 'off';
/** With the heat, always, or 20 minutes of each hour. */
export type Fan = 'with' | 'always' | 'some';

export interface Room {
  id: string;
  name: string;
  temperature: number;
  /** How far over the schedule it's kept. -8 is 8° under it. */
  offset: number;
  hold: Hold | null;
  /** Percent left in its sensor. */
  battery: number;
}

/** A target set by hand, over the schedule. */
export interface Hold {
  target: number;
  /** When it lets go. Null is when someone ends it. */
  until: Date | null;
}

export interface Controls {
  system: System;
  fan: Fan;
  week: Week;
  away: Away | null;
  /** Nobody can set a room past these. */
  low: number;
  high: number;
  /** In Auto, how far over the target it's let go before it cools. */
  gap: number;
  /** Minutes the heat pump rests between starts. */
  rest: number;
  /** Whether the buttons on the wall are locked. */
  isLocked: boolean;
}

/** Seven days, Monday first. */
export type Week = readonly Day[];
/** Where the target changes through a day. The first is always at midnight. */
export type Day = readonly Step[];
export interface Step {
  /** Minutes after midnight. */
  at: number;
  target: number;
}

export interface Away {
  from: Date;
  until: Date;
  target: number;
}

export type Change =
  | { controls: Partial<Controls> }
  | { roomId: string; set: Partial<Pick<Room, 'name' | 'offset' | 'hold'>> };

export interface Reading {
  at: Date;
  inside: number;
  outside: number;
  target: number;
  /** Percent. */
  damp: number;
  doing: Doing | null;
  /** What had set the target. */
  by: 'schedule' | 'hold' | 'away';
}

export interface DayUse {
  date: Date;
  /** The day's average outside. */
  outside: number;
  /** The target's average over the day, nights and all. */
  target: number;
  /** kWh in each hour, of 24. An hour still to come has 0. */
  heat: readonly number[];
  cool: readonly number[];
}
