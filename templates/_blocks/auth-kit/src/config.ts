// What the auth kit needs to know about the app it sits in. A template sets
// these once, in its main.tsx, with configureAuth before startApp; nothing
// else in the kit names the app.
import type { ReactNode } from 'react';

export interface AuthConfig {
  // Names the mock API's database, so two templates opened on the same
  // address (a dev server's localhost:5173) keep separate accounts.
  appId: string;
  // Shown in the browser's passkey prompts and in the emails the mock sends.
  appName: string;
  // Where a visitor lands after signing in or up, unless ?next= says
  // otherwise.
  signedInPath: string;
  // One line on what the app is, shown beside the signed-out pages' art.
  // Left out, the art says only how a passkey signs in.
  tagline?: string;
  // The picture beside the signed-out pages: the kit's mascot, a button
  // that plays its trick, unless the template gives its own (a scene from
  // src/scenes/, say), or false for none, which centers the pages.
  art?: ReactNode | false;
  // How the art fills its panel. 'contain', the default, sets it in a box in
  // the middle of the panel, as the mascot is. 'cover' fills the whole panel
  // behind the brand and the pitch, for a landscape scene, and hands the
  // art fit="cover", as SceneFrame names it, unless it gives its own fit. On a
  // phone the art is a full-width band either way. Only a template's own art
  // covers: the mascot stays in its box.
  artFit?: 'contain' | 'cover';
  // The app's mark beside its name: the kit's key tile, unless the template
  // gives its own icon for the tile (an <Icon name="leaf" />, say) or a logo
  // that takes the tile's place, with logoOnNight for the dark art panel
  // when the logo is dark itself. The name is always beside it, so the mark
  // is hidden from screen readers, a logo's alt text included.
  brand?: { icon?: ReactNode; logo?: ReactNode; logoOnNight?: ReactNode };
}

export const authConfig: AuthConfig = {
  appId: 'auth-kit',
  appName: 'Auth kit',
  signedInPath: '/app',
};

export function configureAuth(config: Partial<AuthConfig>) {
  Object.assign(authConfig, config);
}
