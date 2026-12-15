// What the auth kit needs to know about the app it sits in. A template sets
// these once, in its main.tsx, with configureAuth before startApp; nothing
// else in the kit names the app.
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
}

export const authConfig: AuthConfig = {
  appId: 'auth-kit',
  appName: 'Auth kit',
  signedInPath: '/app',
};

export function configureAuth(config: Partial<AuthConfig>) {
  Object.assign(authConfig, config);
}
