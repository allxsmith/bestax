import { demoHandlers } from './demo.ts';
import { emailHandlers } from './email.ts';
import { invitationHandlers } from './invitations.ts';
import { linkHandlers } from './links.ts';
import { mfaHandlers } from './mfa.ts';
import { recoveryHandlers } from './recovery.ts';
import { securityHandlers } from './security.ts';
import { sessionHandlers } from './session.ts';
import { signInHandlers } from './signIn.ts';
import { signUpHandlers } from './signUp.ts';
import { ssoHandlers } from './sso.ts';
import { teamHandlers } from './team.ts';
import { unlockHandlers } from './unlock.ts';

// The mock API. Each handler plays the server: it reads the request, checks
// it against IndexedDB, and answers the way a real backend would, with a
// session cookie the app never reads. A template adds its own data handlers
// beside these with startApp's `mockHandlers`.
export const authHandlers = [
  ...sessionHandlers,
  ...signUpHandlers,
  ...signInHandlers,
  ...linkHandlers,
  ...unlockHandlers,
  ...ssoHandlers,
  ...mfaHandlers,
  ...recoveryHandlers,
  ...securityHandlers,
  ...emailHandlers,
  ...teamHandlers,
  ...invitationHandlers,
  ...demoHandlers,
];
