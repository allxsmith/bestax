/**
 * What the app needs from a real house. `demoHub.ts` is the demo's own, and
 * the README works through one over a WebSocket. `index.ts` says which is used,
 * and nothing else in the app knows.
 */
export interface HomeHub {
  /** What time it is there: `new Date()`, for a house of your own. */
  now(): Date;
  /** The house as it is, or as it was at a moment: rooms, devices and what each is doing. */
  read(at?: Date): Promise<Home>;
  /** Calls back each time something changes. Returns a way to stop. */
  watch(onChange: (home: Home) => void): () => void;
  /**
   * Asks devices to do something, all at once, with the words the history keeps.
   * Rejects with an Error whose message can be shown when one can't.
   */
  send(changes: readonly Change[], reason: Reason): Promise<void>;
  /** What happened between two moments, newest first. */
  history(from: Date, to: Date): Promise<Happening[]>;
}

export interface Home {
  /** The moment this is the house at. */
  at: Date;
  rooms: readonly Room[];
  devices: readonly Device[];
}

export interface Room {
  id: string;
  name: string;
  floor: string;
}

export type Device = DeviceBase &
  (
    | { type: 'lamp'; on: boolean; level: number; color: string }
    | { type: 'lock'; locked: boolean }
    | { type: 'door'; open: boolean }
    | { type: 'window'; open: boolean }
    | { type: 'garage'; open: boolean }
    | { type: 'blind'; down: boolean }
    /** `target` is missing from a room nothing heats, such as a garage. */
    | { type: 'climate'; temperature: number; target?: number }
    /** `setting` is what a machine is set to, such as an oven's 380°. */
    | { type: 'plug'; on: boolean; watts: number; setting?: string }
    | { type: 'machine'; on: boolean; watts: number; setting?: string }
    | {
        type: 'sensor';
        reads: 'leak' | 'smoke' | 'parcel' | 'car';
        on: boolean;
      }
    | { type: 'camera'; covered: boolean }
  );

interface DeviceBase {
  id: string;
  name: string;
  roomId: string;
  /** Whether it's answering. */
  online: boolean;
  /** When it last answered, for one that isn't. */
  heard?: Date;
  /** Percent. A wired device has none. */
  battery?: number;
}

export type DeviceType = Device['type'];
export type DeviceOf<T extends DeviceType> = Extract<Device, { type: T }>;

/** What a device can be told, and what a change in the history did to one. */
export interface Command {
  on?: boolean;
  /** 1 to 100. */
  level?: number;
  color?: string;
  locked?: boolean;
  open?: boolean;
  down?: boolean;
  target?: number;
  temperature?: number;
  covered?: boolean;
  watts?: number;
}

export interface Change {
  deviceId: string;
  set: Command;
}

export type HappeningKind =
  'door' | 'lamp' | 'heat' | 'camera' | 'routine' | 'machine' | 'person';

/** Why something was done, in the words the history shows. */
export interface Reason {
  kind: HappeningKind;
  title: string;
  because: string;
}

export interface Happening extends Partial<Reason> {
  /** One without a title is a reading, such as a temperature, which the history leaves out. */
  id: string;
  at: Date;
  roomId?: string;
  /** What it did to the house, which is what lets a day be wound back. */
  changes: readonly Change[];
  /** Whether a camera kept a clip of it. */
  hasClip?: boolean;
  /** A name for taking it back, such as "Put back", and what that would do. */
  undo?: { label: string; changes: readonly Change[] };
}
