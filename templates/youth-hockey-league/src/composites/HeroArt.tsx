import type { ComponentProps } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import { NightRink } from '../scenes/night-rink';
import { SceneButton } from '../scenes/scene-kit';

/**
 * The night scene behind the home page's hero and beside the sign-in pages.
 * It is the one place the template names its scene, so drawing another is a
 * change to this file alone.
 */
export function HeroArt(props: ComponentProps<typeof NightRink>) {
  return <NightRink palette="night" {...props} />;
}

/**
 * The scene under the hero's words on a phone, whole, so its net and the
 * puck's path stay in frame. A click takes the shot.
 */
export function HeroShot() {
  return (
    <SceneButton
      label="Take the shot"
      says="The puck hits the mesh and the goal lamp lights"
    >
      <HeroArt />
    </SceneButton>
  );
}

/**
 * The scene behind the hero's words from a tablet up, dimmed on their side:
 * the rink's pale boards run behind them.
 */
export function HeroBackdrop() {
  return (
    <>
      <HeroArt fit="cover" />
      <Block
        overlay
        mb="0"
        style={{
          backgroundImage:
            'linear-gradient(90deg, hsla(var(--bulma-primary-h), var(--bulma-primary-s), 5%, 0.8) 35%, transparent 70%)',
        }}
      />
    </>
  );
}
