import { effectsOf, isIdle } from '../keys.ts';
import type { Effect, Key, Use } from '../keyStore.ts';

/** How a piece is cut and painted. Its number tells it apart without either. */
export interface Cut {
  n: number;
  /** 0 is red, 1 yellow, 2 blue and 3 black. */
  paint: number;
  shape: number;
  isUnknown: boolean;
  /** An idle piece is only an outline, since nobody would miss it. */
  isIdle: boolean;
}

export interface Part extends Cut {
  use: Use;
  below: (Cut & { effect: Effect })[];
}

const SMALL_PAINTS = [3, 1, 2, 0];

/** Every use of a key and what it does for people, numbered in the order they hang. */
export function partsOf(key: Key): Part[] {
  let n = 0;
  let small = 0;
  return key.uses.map((use, index) => {
    const isUnknown = Boolean(use.isUnknown);
    const paint = index % 3;
    return {
      use,
      n: ++n,
      paint,
      // The id's length only gives keys different shapes from each other.
      shape: (index * 2 + (key.id.length % 3)) % 6,
      isUnknown,
      isIdle: isIdle(use),
      below: effectsOf(key, use).map(effect => {
        const first = SMALL_PAINTS[(index + small) % 4];
        small += 1;
        return {
          effect,
          n: ++n,
          // Never the color of the piece it hangs from.
          paint: first === paint ? 3 : SMALL_PAINTS[(index + small) % 4]!,
          shape: (small * 5 + index + 1) % 6,
          isUnknown,
          isIdle: false,
        };
      }),
    };
  });
}
