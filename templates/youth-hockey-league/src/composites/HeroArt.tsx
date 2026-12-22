import type { ComponentProps } from 'react';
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
