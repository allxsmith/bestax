import { useColorMode } from './blocks/color-scheme';
import type { Palette } from './scenes/scene-kit';

/**
 * What the art is painted with, in step with the page's colors in index.css:
 * copper for the pipes and what you press, blue for the water, brass for an
 * open valve. The dark page has the same scene at night.
 */
const DAY: Palette = {
  field: ['#bfe3ea', '#d7edec', '#eef6ee'],
  glow: '#dba832',
  warm: '#c26a38',
  pale: '#fffdf6',
  body: ['#3fb0cf', '#1b8fb0', '#0f6f8e'],
  ink: '#1c3139',
  dark: false,
};

const NIGHT: Palette = {
  field: ['#0c2733', '#153843', '#1d4a53'],
  glow: '#e0b244',
  warm: '#cc7743',
  pale: '#d9e6e3',
  body: ['#5cc9e4', '#37b3d4', '#1c86a6'],
  ink: '#13262c',
  dark: true,
};

export const usePalette = () =>
  useColorMode().scheme === 'dark' ? NIGHT : DAY;
