import { useColorMode } from './blocks/color-scheme';
import type { Palette } from './scenes/scene-kit';

/**
 * What the purse is painted with, in step with the page's colors in
 * index.css: olive leather and brass. The dark page has the same purse in a
 * dimmer room.
 */
const DAY: Palette = {
  field: ['#f4f2f8', '#eae6f2', '#dedae8'],
  glow: '#d9b04a',
  warm: '#dd5a1e',
  pale: '#fffdf2',
  body: ['#8a9a3a', '#4a551b', '#3a4414'],
  ink: '#23241a',
  dark: false,
};

const NIGHT: Palette = {
  field: ['#15151b', '#1f1f27', '#2a2934'],
  glow: '#e0ba58',
  warm: '#f2763a',
  pale: '#fffdf2',
  body: ['#97a84a', '#4b5620', '#2c340f'],
  ink: '#050507',
  dark: true,
};

export const usePalette = () =>
  useColorMode().scheme === 'dark' ? NIGHT : DAY;
