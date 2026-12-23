import type { CSSProperties } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import { CitySkyline } from '../scenes/city-skyline';

/**
 * The city across the water in a panel of its own, which keeps its night
 * sky in light and dark. The page sets the panel's height.
 */
export function ScenePanel({
  height,
  palette = 'night',
  seed,
  label,
}: {
  /** A CSS length, `25rem`. */
  height: string;
  palette?: 'night' | 'dusk';
  seed: number;
  label?: string;
}) {
  return (
    <Block
      className="glasspier-scene"
      mb="0"
      style={{ '--glasspier-scene-height': height } as CSSProperties}
    >
      <CitySkyline fit="cover" palette={palette} seed={seed} label={label} />
    </Block>
  );
}
