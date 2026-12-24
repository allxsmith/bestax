/**
 * A sofa as a visitor built it: its size, fabric and legs, what it costs,
 * how it reads in a line, and the palette its pictures are drawn with.
 */
import { FABRICS, LEGS, SIZES, WEAVES, type Legs, type Size } from './data';
import { paletteOf, shade, type Palette } from './scenes/scene-kit';

export interface Config {
  size: Size;
  fabric: string;
  legs: Legs;
}

export const DEFAULT: Config = { size: 'sofa', fabric: 'oat', legs: 'oak' };

export const sizeOf = (config: Config) =>
  SIZES.find(size => size.id === config.size) ?? SIZES[0];
export const fabricOf = (id: string) =>
  FABRICS.find(fabric => fabric.id === id) ?? FABRICS[0];
export const weaveOf = (fabric: string) =>
  WEAVES.find(weave => weave.id === fabricOf(fabric).weave) ?? WEAVES[0];
export const legsOf = (config: Config) =>
  LEGS.find(legs => legs.id === config.legs) ?? LEGS[0];

export const priceOf = (config: Config) =>
  sizeOf(config).price + weaveOf(config.fabric).extra + legsOf(config).extra;

/** "Boucle, Oat" */
export const fabricName = (id: string) =>
  `${weaveOf(id).label}, ${fabricOf(id).name}`;

/** What was picked, a part each: the size, the fabric and the legs. */
export const partsOf = (config: Config) => [
  sizeOf(config).label,
  fabricName(config.fabric),
  `${legsOf(config).label} legs`,
];

/** The configuration a link or a cart line holds, each part checked. */
export function readConfig(
  read: (key: keyof Config) => string | null | undefined
): Config {
  const size = SIZES.find(each => each.id === read('size'));
  const fabric = FABRICS.find(each => each.id === read('fabric'));
  const legs = LEGS.find(each => each.id === read('legs'));
  return {
    size: size?.id ?? DEFAULT.size,
    fabric: fabric?.id ?? DEFAULT.fabric,
    legs: legs?.id ?? DEFAULT.legs,
  };
}

/** The scenes' palette in a fabric's color and a wood's, on a light page or a dark one. */
export function paletteIn(body: string, wood: string, dark: boolean): Palette {
  return {
    ...paletteOf(dark ? 'dusk' : 'sunlit'),
    body: [shade(body, 0.18), body, shade(body, -0.28)],
    warm: wood,
  };
}
