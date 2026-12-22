/*
 * The page's four looks. Each one is a primary color for bestax's Theme and
 * the palette its scene is painted with, picked together. The visitor's pick
 * is kept on their device.
 */
import { useSyncExternalStore } from 'react';
import type { ThemeProps } from '@allxsmith/bestax-bulma';
import type { PaletteName } from './scenes/scene-kit';

interface Look {
  label: string;
  palette: PaletteName;
  /** What its swatch shows. */
  swatch: string;
  /** The primary color, or none for bestax's own blue. */
  theme: Pick<ThemeProps, 'primaryH' | 'primaryS' | 'primaryL'>;
  /**
   * How light the color is as text, in each scheme, so it can be read on the
   * page and on the soft tiles. Left out, it's the one worked out for bestax's
   * blue, which another hue needs its own of.
   */
  asText?: { light: string; dark: string };
}

export const LOOKS = {
  midnight: {
    label: 'Midnight',
    palette: 'night',
    swatch: '#1e6c99',
    theme: {},
  },
  ember: {
    label: 'Ember',
    palette: 'ember',
    swatch: 'hsl(19 73% 42%)',
    theme: { primaryH: '19', primaryS: '73%', primaryL: '42%' },
    asText: { light: '38%', dark: '62%' },
  },
  aurora: {
    label: 'Aurora',
    palette: 'aurora',
    swatch: 'hsl(159 70% 29%)',
    theme: { primaryH: '159', primaryS: '70%', primaryL: '29%' },
    asText: { light: '28%', dark: '50%' },
  },
  dusk: {
    label: 'Dusk',
    palette: 'dusk',
    swatch: 'hsl(338 49% 46%)',
    theme: { primaryH: '338', primaryS: '49%', primaryL: '46%' },
    asText: { light: '44%', dark: '64%' },
  },
} as const satisfies Record<string, Look>;

export type LookName = keyof typeof LOOKS;
export const LOOK_NAMES = Object.keys(LOOKS) as LookName[];

const KEY = 'link-page-look';
const listeners = new Set<() => void>();
let picked: LookName | undefined;

const isLook = (value: unknown): value is LookName =>
  typeof value === 'string' && value in LOOKS;

function read(): LookName {
  if (picked) return picked;
  try {
    const kept = localStorage.getItem(KEY);
    if (isLook(kept)) return kept;
  } catch {
    // Storage can be off; the page then starts in its first look.
  }
  return 'midnight';
}

export function setLook(name: LookName) {
  picked = name;
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // The pick still holds until the page is left.
  }
  for (const listener of listeners) listener();
}

/** The look on screen, and what it sets. */
export function useLook() {
  const name = useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => 'midnight' as const
  );
  const look: Look = LOOKS[name];
  return { name, ...look };
}
