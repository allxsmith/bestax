// The mock store: what the forms save, kept in the browser's localStorage so
// it lasts a reload, and nowhere else. Swap it for calls to your own API.
import { useSyncExternalStore } from 'react';
import { team$ } from './league';
import { playGame, type Frame } from './season';

function createStore<T>(key: string, initial: () => T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const read = () => {
    if (value !== undefined) return value;
    try {
      const saved = localStorage.getItem(key);
      value = saved ? (JSON.parse(saved) as T) : initial();
    } catch {
      // Storage is blocked or what it holds is broken, so start fresh.
      value = initial();
    }
    return value;
  };
  const write = (next: T) => {
    value = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage is blocked: the page keeps the value until it's closed.
    }
    listeners.forEach(listener => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    get: read,
    set: write,
    reset: () => write(initial()),
    use: () => useSyncExternalStore(subscribe, read, read),
  };
}

export type Night = 'thursday' | 'sunday';

/** A team's sign-up for next season, as the form saves it. */
export interface SignUp {
  team: string;
  night: Night;
  played: 'new' | 'some' | 'lots';
  captain: string;
  captainEmail: string;
  partner: string;
  partnerEmail: string;
  phone: string;
  sub: string;
  captainShirt: string;
  partnerShirt: string;
  rules: boolean;
  results: boolean;
}

export const signUps = createStore<SignUp[]>('clovermead-sign-ups', () => []);

/** How many teams had signed up before this browser added any, by night. */
export const SPOTS = {
  thursday: { taken: 7, of: 16 },
  sunday: { taken: 3, of: 8 },
};

/**
 * The practice run the admin's score entry opens on: the first semifinal,
 * with its first game played and seven frames of the second saved.
 */
export interface PracticeRun {
  /** Each game's frames, the one being entered last. */
  games: Frame[][];
  /** Whether both captains have checked the game being entered. */
  checked: [boolean, boolean];
  /** Set once the match has a winner. */
  done: boolean;
}

export const PRACTICE = {
  red: team$('bag-dads'),
  blue: team$('woodchucks'),
};

const firstGame = () => {
  for (let seed = 77; ; seed++) {
    const frames = playGame(seed, PRACTICE.red.players, PRACTICE.blue.players);
    const end = frames[frames.length - 1];
    if (end.redTotal >= 21 && end.redTotal > end.blueTotal) return frames;
  }
};

const secondGame = () =>
  playGame(41, PRACTICE.red.players, PRACTICE.blue.players)
    .filter(frame => frame.redTotal < 17 && frame.blueTotal < 17)
    .slice(0, 7);

export const practiceRun = createStore<PracticeRun>(
  'clovermead-practice-run',
  () => ({
    games: [firstGame(), secondGame()],
    checked: [false, false],
    done: false,
  })
);
