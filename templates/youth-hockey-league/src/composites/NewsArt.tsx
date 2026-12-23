import type { ComponentType } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import type { NewsScene } from '../data/content.ts';
import { CafeCounter } from '../scenes/cafe-counter';
import { Medal } from '../scenes/medal';
import { NightRink } from '../scenes/night-rink';
import { PaperDesk } from '../scenes/paper-desk';
import type { SceneProps } from '../scenes/scene-kit';
import { NightPanel } from './NightPanel.tsx';

/** What each article's drawing is: a scene, in a palette and a seed of its own. */
const SCENES: Record<
  Exclude<NewsScene, 'medal'>,
  [ComponentType<SceneProps>, SceneProps]
> = {
  rink: [NightRink, { palette: 'dusk', seed: 7 }],
  'cup-rink': [NightRink, { palette: 'aurora', seed: 21 }],
  'clinic-rink': [NightRink, { palette: 'slate', seed: 34 }],
  desk: [PaperDesk, { palette: 'dusk', seed: 5 }],
  'snack-bar': [CafeCounter, { palette: 'ember', seed: 3 }],
};

/**
 * An article's drawing, twice as wide as it is tall: `isTall` lets it grow
 * to the height of the words beside it. It only decorates, as the title says
 * what the article is about.
 */
export function NewsArt({
  scene,
  still,
  isTall,
}: {
  scene: NewsScene;
  still?: boolean;
  isTall?: boolean;
}) {
  const box = {
    'aria-hidden': true,
    mb: '0',
    overflow: 'clipped',
    style: { aspectRatio: '2 / 1', minHeight: isTall ? '100%' : undefined },
  } as const;
  // The medal has no field of its own, so it hangs on the night panel.
  if (scene === 'medal') {
    return (
      <Block {...box}>
        <NightPanel p="0" fullHeight>
          <Medal still={still} style={{ height: '100%' }} />
        </NightPanel>
      </Block>
    );
  }
  const [Scene, look] = SCENES[scene];
  return (
    <Block {...box}>
      <Scene {...look} still={still} fit="cover" />
    </Block>
  );
}
