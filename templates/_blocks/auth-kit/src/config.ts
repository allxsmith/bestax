// What the auth kit needs to know about the app it sits in. A template sets
// these once, in its main.tsx, with configureAuth before startApp; nothing
// else in the kit names the app.
import type { ReactNode } from 'react';
import type { Role } from './api/auth.ts';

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
  // the middle of the panel, as the mascot is, and in a half-width box in
  // the phone's band. 'cover' fills the whole panel behind the brand and the
  // pitch, and the band's full width, for a scene: the kit hands it
  // fit="cover", as SceneFrame names it, unless it gives its own fit. The
  // covering art is a backdrop under the panel's text, so it's a scene and
  // not a control (a SceneButton stays 'contain'), and it keeps its top and
  // bottom dark, as the night palettes do, so the text reads. Only a
  // template's own art covers: the mascot stays in its box.
  artFit?: 'contain' | 'cover';
  // The app's mark beside its name: the kit's key tile, unless the template
  // gives its own icon for the tile (an <Icon name="leaf" />, say) or a logo
  // that takes the tile's place, with logoOnNight for the dark art panel
  // when the logo is dark itself. The name is always beside it, so the mark
  // is hidden from screen readers, a logo's alt text included.
  brand?: { icon?: ReactNode; logo?: ReactNode; logoOnNight?: ReactNode };
  // How long the mock API keeps a session with no activity, in minutes, or
  // false for no limit. The pages warn a minute before it ends. A real
  // backend keeps its own limit and tells the pages, so this sets only the
  // mock's.
  idleTimeoutMinutes: number | false;
  // Where the app's team page is, for the team's only owner to make someone
  // else an owner before deleting their account. Left out, the security
  // center says only that a team always keeps an owner.
  teamPath?: string;
  // Where the app mounted the security center (`accountRoutes`), for the
  // page a new member lands on to link there: '/app/account/security'.
  // Left out, the page has no such link.
  securityPath?: string;
  // What the team is called, in an invitation's email and on the pages that
  // accept one: "Harbor Team". Left out, they say "the team".
  teamName?: string;
  // Invitations the demo's owner has out from the start, so the team page
  // has some to show. Only the mock reads it, as it fills an empty database.
  demoInvitations?: { email: string; role: Role }[];
  // Whether each account is its own, as at a bank or a shop, with no team
  // around it. Set, anyone may delete their account after the fresh check,
  // and nothing speaks of a team or a role. Left out, the accounts make up
  // one team, which always keeps an owner.
  personalAccounts?: boolean;
}

export const authConfig: AuthConfig = {
  appId: 'auth-kit',
  appName: 'Auth kit',
  signedInPath: '/app',
  idleTimeoutMinutes: 15,
};

// The team's name in a sentence, and to start one.
export const teamName = () => authConfig.teamName ?? 'the team';
export const TeamName = () => authConfig.teamName ?? 'The team';

export function configureAuth(config: Partial<AuthConfig>) {
  Object.assign(authConfig, config);
}
