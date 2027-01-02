import type { ComponentType } from 'react';
import { useColorMode } from '../blocks/color-scheme';
import { BridgeGears } from '../scenes/bridge-gears';
import { BuildingSite } from '../scenes/building-site';
import { CafeCounter } from '../scenes/cafe-counter';
import { CouncilChamber } from '../scenes/council-chamber';
import { CreekGrove } from '../scenes/creek-grove';
import { FairTent } from '../scenes/fair-tent';
import { FerryCrossing } from '../scenes/ferry-crossing';
import { FrontDesk } from '../scenes/front-desk';
import { HomeStreet } from '../scenes/home-street';
import { ReadingRoom } from '../scenes/reading-room';
import type { SceneProps } from '../scenes/scene-kit';
import { SchoolStory, type SchoolStoryKind } from '../scenes/school-story';
import { SwingBridge, type SwingBridgeKind } from '../scenes/swing-bridge';
import { TownMap } from '../scenes/town-map';
import { TrainingFloor } from '../scenes/training-floor';
import { Weathervane } from '../scenes/weathervane';
import { WildPlaces, type WildPlace } from '../scenes/wild-places';

/** The scenes that keep their own light, whatever the page's. */
const OWN_LIGHT = {
  'bridge-gears': BridgeGears,
  'reading-room': ReadingRoom,
  'training-floor': TrainingFloor,
  weathervane: Weathervane,
};

/** The ones drawn by day, which a dark page shows after dark. */
const BY_DAY = {
  'building-site': BuildingSite,
  'cafe-counter': CafeCounter,
  'council-chamber': CouncilChamber,
  'creek-grove': CreekGrove,
  'fair-tent': FairTent,
  'ferry-crossing': FerryCrossing,
  'front-desk': FrontDesk,
  'home-street': HomeStreet,
  'school-story': SchoolStory,
  'swing-bridge': SwingBridge,
  'town-map': TownMap,
  'wild-places': WildPlaces,
};

/** A scene by name, with the kind after a colon where it has more than one. */
export type ArtName =
  | keyof typeof OWN_LIGHT
  | keyof typeof BY_DAY
  | `school-story:${SchoolStoryKind}`
  | `swing-bridge:${SwingBridgeKind}`
  | `wild-places:${WildPlace}`;

const SCENES: Record<string, ComponentType<SceneProps>> = {
  ...OWN_LIGHT,
  // Each narrows its kinds to its own, which ArtName has checked by now.
  ...(BY_DAY as Record<string, ComponentType<SceneProps>>),
};

/** The two whose own light isn't the day's. */
const DAYLIT = new Set(['ferry-crossing', 'wild-places']);

/**
 * A story's picture, from the scene library, cropped to fill its box. It says
 * nothing to a screen reader beside a headline, and what it shows where
 * `isDescribed`.
 */
export function Art({
  art,
  isDescribed,
  className,
}: {
  art: ArtName;
  isDescribed?: boolean;
  /** The box's shape: `is-wide`, `is-plain` or `is-square`. */
  className: string;
}) {
  const { scheme } = useColorMode();
  const [name = '', kind] = art.split(':');
  const Scene = SCENES[name];
  const palette =
    name in OWN_LIGHT
      ? undefined
      : scheme === 'dark'
        ? name === 'swing-bridge'
          ? 'dusk'
          : 'night'
        : DAYLIT.has(name)
          ? 'day'
          : undefined;
  return (
    <div className={`art ${className}`}>
      {Scene && (
        <Scene
          kind={kind}
          still
          fit="cover"
          palette={palette}
          label={isDescribed ? undefined : ''}
        />
      )}
    </div>
  );
}
