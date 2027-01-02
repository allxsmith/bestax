import type { ComponentType } from 'react';
import { useColorMode } from '../blocks/color-scheme';
import type { NewsArt } from '../data/news';
import { BuildingSite } from '../scenes/building-site';
import { CreekGrove } from '../scenes/creek-grove';
import { FairTent } from '../scenes/fair-tent';
import type { SceneProps } from '../scenes/scene-kit';

const SCENES: Record<NewsArt, ComponentType<SceneProps>> = {
  'building-site': BuildingSite,
  'fair-tent': FairTent,
  'creek-grove': CreekGrove,
};

/** A post's picture, by day on a light page and at dusk on a dark one. */
export function Art({
  art,
  className,
  isDescribed,
}: {
  art: NewsArt;
  className: string;
  isDescribed?: boolean;
}) {
  const { scheme } = useColorMode();
  const Scene = SCENES[art];
  return (
    <div className={`art ${className}`}>
      <Scene
        still
        fit="cover"
        palette={scheme === 'dark' ? 'dusk' : undefined}
        label={isDescribed ? undefined : ''}
      />
    </div>
  );
}

/** What shows up on each of the eight glazes, whose colors are in index.css. */
const INKS = [
  'dark',
  'light',
  'light',
  'dark',
  'light',
  'light',
  'dark',
  'light',
] as const;
export const glazeClass = (index: number) =>
  `glaze-${index} is-ink-${INKS[index]!}`;

/** A wall of quarter-circle tiles, each course's laid its own way. */
export function TileWall({ glaze }: { glaze: number }) {
  return (
    <svg
      viewBox="0 0 160 90"
      className={`tile-wall ${glazeClass(glaze)}`}
      aria-hidden="true"
    >
      {Array.from({ length: 28 }, (_, index) => {
        const x = (index % 7) * 24 - 4;
        const y = Math.floor(index / 7) * 24 - 3;
        const isTurned =
          (index * index * 5 + index * glaze * 3 + glaze * 7) % 7;
        return (
          <path
            key={index}
            transform={`translate(${x} ${y}) rotate(${isTurned < 3 ? 0 : 90} 12 12)`}
            d="M12 0A12 12 0 0 1 0 12M24 12A12 12 0 0 0 12 24"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="2.2"
          />
        );
      })}
    </svg>
  );
}
