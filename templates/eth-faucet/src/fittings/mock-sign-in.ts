import { addressOf } from './mock-records.ts';
import { answerIn, mock } from './mock-state.ts';
import { Refusal, type Account, type SignIn } from './types.ts';

const DAY = 24 * 60 * 60 * 1000;

const NOTES: Record<string, string> = {
  demo: 'Signed in with the demo account',
  email: 'Signed in by email, which the demo skips',
};

function account(way: string): Account {
  const claimedAt =
    mock.claim?.askedAt ??
    (mock.behavior.payout === 'claimed'
      ? new Date(Date.UTC(2027, 0, 12, 9, 12))
      : undefined);
  return {
    name: 'Casey Miller',
    note: NOTES[way],
    address: addressOf(900),
    nextClaimAt: claimedAt && new Date(claimedAt.getTime() + DAY),
  };
}

/** Signs one demo person in, whichever button is pressed. No email is sent. */
export const mockSignIn: SignIn = {
  ways: [
    { id: 'demo', label: 'Use the demo account', icon: 'key' },
    { id: 'email', label: 'Email me a link', icon: 'envelope' },
  ],
  current: async () => (mock.signedInBy ? account(mock.signedInBy) : null),
  async start(way) {
    await answerIn(500);
    const { signIn } = mock.behavior;
    if (signIn === 'too-new')
      throw new Refusal('account-too-new', new Date(Date.UTC(2027, 0, 15)));
    if (signIn === 'turned-away') throw new Refusal('turned-away');
    if (signIn === 'not-answering') throw new Refusal('not-answering');
    mock.signedInBy = way;
    return account(way);
  },
  async signOut() {
    mock.signedInBy = null;
  },
};
