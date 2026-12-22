import type { ComponentProps } from 'react';
import { Stargazer } from '../scenes/stargazer';

/**
 * The night scene behind the home page's hero and beside the sign-in pages.
 * It is the one place the template names its scene, so drawing another is a
 * change to this file alone.
 */
export function HeroArt(props: ComponentProps<typeof Stargazer>) {
  return <Stargazer palette="night" still {...props} />;
}
