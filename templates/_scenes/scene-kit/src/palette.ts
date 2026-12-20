/**
 * Palettes: the few colors a scene is painted from, after #2700's "Art
 * style": a deep field, a bright glow accent, a warm second accent and pale
 * highlights. A night palette keeps its own dark sky in both color modes, the
 * way the art sits in its own panel. A day palette does the same on a light
 * field, and its dusk twin is there for a template that wants a darker panel
 * on its dark pages.
 *
 * A template sets bestax's Theme from the same palette (its hue, saturation
 * and lightness), so the art and the components agree.
 */

/** A scene's colors, each written `#rrggbb` or `#rgb`, since scenes mix them. */
export interface Palette {
  /** The field behind everything, top to bottom. */
  field: readonly [string, string, string];
  /** The bright glow: rims, lit edges and the brightest specks. */
  glow: string;
  /** The warm accent: lamps, keys and gold specks. */
  warm: string;
  /** Pale highlights: stars, shine and the whites of eyes. */
  pale: string;
  /** A hero object's body, lit to shaded. */
  body: readonly [string, string, string];
  /** The darkest ink: pupils, smiles and the shadow under things. */
  ink: string;
  /** Whether the field is dark, so a scene picks marks that read on it. */
  dark: boolean;
}

/** The night sky: deep blue, a sea-glass glow and lamplight gold. */
const night: Palette = {
  field: ['#060a1d', '#0b1739', '#15295b'],
  glow: '#6ee7d8',
  warm: '#ffcf6e',
  pale: '#f2f5ff',
  body: ['#4374cf', '#1f3d8f', '#112459'],
  ink: '#090d24',
  dark: true,
};

/** A northern-lights night: green-teal glow over violet. */
const aurora: Palette = {
  field: ['#07081a', '#141139', '#28225e'],
  glow: '#7cf2b4',
  warm: '#ffb86b',
  pale: '#f1f3ff',
  body: ['#6b5fd6', '#3b2f99', '#1d1659'],
  ink: '#0a0820',
  dark: true,
};

/** Evening: plum and rose with a peach glow. */
const dusk: Palette = {
  field: ['#1a1030', '#3a1f4f', '#6b3560'],
  glow: '#ffb3a0',
  warm: '#ffd38a',
  pale: '#fff4ee',
  body: ['#9b5fc9', '#5d3591', '#321c5a'],
  ink: '#140a22',
  dark: true,
};

/**
 * Firelight: a near-black brown warming toward the floor, an amber glow and
 * candle gold, copper for a hero object. Its field starts at #1a0a05, the
 * deep brown a warm template's hero takes, so a scene meets the hero's edge
 * with no seam.
 */
const ember: Palette = {
  field: ['#1a0a05', '#2b130b', '#44210f'],
  glow: '#ffa14a',
  warm: '#ffcf73',
  pale: '#fff0e0',
  body: ['#dd8a52', '#a6552c', '#5e2a14'],
  ink: '#140703',
  dark: true,
};

/**
 * Ink and paper: a calm slate that barely lifts toward the floor, a cool
 * paper-blue glow, lamplight and paper white. Its field starts at #0b1020,
 * an inky slate a sign-in panel can take, so a scene on that panel meets its
 * edge with no seam.
 */
const slate: Palette = {
  field: ['#0b1020', '#10182c', '#18233d'],
  glow: '#8ab8e0',
  warm: '#f3c47a',
  pale: '#f4f1ea',
  body: ['#6c8db3', '#3e5a80', '#22344f'],
  ink: '#060913',
  dark: true,
};

/** Daylight: a soft blue-white field, a deeper teal so the glow reads on it. */
const day: Palette = {
  field: ['#eef6ff', '#f7fbff', '#fff8ef'],
  glow: '#1fb3a4',
  warm: '#f4a23c',
  pale: '#ffffff',
  body: ['#5d8fe0', '#3767c2', '#244a94'],
  ink: '#16213f',
  dark: false,
};

/** A warm room in daylight: cream and apricot, for kitchens and cafes. */
const sunlit: Palette = {
  field: ['#fff3e3', '#fff8ef', '#fde9d6'],
  glow: '#e0824a',
  warm: '#f2b441',
  pale: '#ffffff',
  body: ['#c98a5a', '#9a5f39', '#6b3d22'],
  ink: '#2b1a12',
  dark: false,
};

/**
 * A wedding morning: a pale lavender field that warms to blush at the floor,
 * a rose glow, soft gold and plum ink, for invitations and celebrations.
 */
const blush: Palette = {
  field: ['#f4effc', '#fbf7fd', '#fdeef3'],
  glow: '#e0779f',
  warm: '#e9b75a',
  pale: '#ffffff',
  body: ['#c3aee8', '#9a7fd0', '#6b54a6'],
  ink: '#2e1a3d',
  dark: false,
};

export const palettes = {
  night,
  aurora,
  dusk,
  ember,
  slate,
  day,
  sunlit,
  blush,
} as const;

export type PaletteName = keyof typeof palettes;

/** A palette by name, or the one given. */
export const paletteOf = (palette: PaletteName | Palette): Palette =>
  typeof palette === 'string' ? palettes[palette] : palette;
