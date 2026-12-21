/**
 * The scene kit: what every scene in the library draws with. A template that
 * uses a scene gets the kit beside it, in `src/scenes/scene-kit/`.
 */
export { mix, shade } from './color';
export {
  MOTION,
  SceneFrame,
  kindOf,
  useSceneIds,
  paletteFor,
  type SceneFrameProps,
  type SceneIds,
  type SceneProps,
} from './frame';
export { clamp, cos, lerp, n, rad, sin } from './numbers';
export { Glow, Linear, Radial, rim, type Rim, type Stop } from './paint';
export { paletteOf, palettes, type Palette, type PaletteName } from './palette';
export { blob, polar, pt, roundRect, smooth, type Point } from './paths';
export {
  between,
  pick,
  random,
  scatter,
  subSeed,
  type Box,
  type ScatterOptions,
  type Speck,
} from './random';
export { SceneButton, TRICK_MS, type SceneButtonProps } from './SceneButton';
export { Field, Sparkle, Stars } from './sky';
