import { mockHumanCheck } from './mock-human-check.tsx';
import { mockPayout } from './mock-payout.ts';
import { mockSignIn } from './mock-sign-in.ts';
import type { Fittings } from './types.ts';

/** What the site is plugged into. Put your own part in place of a mock here. */
export const fittings: Fittings = {
  signIn: mockSignIn,
  humanCheck: mockHumanCheck,
  payout: mockPayout,
};
