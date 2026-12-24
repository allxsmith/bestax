import { Block } from '@allxsmith/bestax-bulma';
import { CitySkyline } from '../scenes/city-skyline';
import { WildPlaces } from '../scenes/wild-places';
import type { Drawing, Shape } from '../content';

/**
 * A photograph. Every one here is drawn by code, from two scenes. To show
 * your own, return an `Image` of the file from here, and give the viewer its
 * address in PhotoWall.
 */
export function PhotoArt({
  drawing: { place, palette, seed, mirrored },
  label,
}: {
  drawing: Drawing;
  /** What it shows, for a screen reader. Left out, the scene's own words. */
  label?: string;
}) {
  const shared = { palette, seed, label, fit: 'cover', still: true } as const;
  return place === 'city' ? (
    <CitySkyline {...shared} />
  ) : (
    <WildPlaces kind={place} mirrored={mirrored} {...shared} />
  );
}

/** A photograph cropped to a shape. */
export function PhotoBox({
  drawing,
  label,
  shape,
  isSharp,
  isDecorative,
}: {
  drawing: Drawing;
  label?: string;
  shape: Shape | 'strip' | 'filling';
  /** Square corners, for a picture in a frame or against an edge. */
  isSharp?: boolean;
  /** True where the words beside it already name it. */
  isDecorative?: boolean;
}) {
  return (
    <Block
      className={`photo is-${shape}`}
      radius={isSharp ? undefined : 'normal'}
      mb="0"
      aria-hidden={isDecorative || undefined}
    >
      <PhotoArt drawing={drawing} label={label} />
    </Block>
  );
}
