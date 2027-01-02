import { setClock } from '../clock.ts';
import { Refusal, type Claim } from './types.ts';

/**
 * How each mock part behaves, which the "Try every state" panel sets, and what
 * the visitor has done so far. A reload starts it all over.
 */
export const BEHAVIORS = {
  signIn: ['works', 'too-new', 'turned-away', 'not-answering'],
  humanCheck: ['works', 'fails', 'not-answering'],
  payout: [
    'works',
    'slow',
    'claimed',
    'day-empty',
    'dry',
    'paused',
    'address-refused',
  ],
} as const;

export type Part = keyof typeof BEHAVIORS;
export type Behavior<P extends Part> = (typeof BEHAVIORS)[P][number];

interface MockState {
  behavior: { [P in Part]: Behavior<P> };
  /** The visitor's sign-in, by the way they took. */
  signedInBy: string | null;
  /** The claim they made here. */
  claim: Claim | null;
  /** Goes up at each new start, so an answer from before it is dropped. */
  round: number;
}

const WORKING: MockState['behavior'] = {
  signIn: 'works',
  humanCheck: 'works',
  payout: 'works',
};

export const mock: MockState = {
  behavior: { ...WORKING },
  signedInBy: null,
  claim: null,
  round: 0,
};

/** Changes how a part behaves, and starts a new claim to show it. */
export function behave(part: Part, value: string) {
  mock.behavior = { ...mock.behavior, [part]: value };
  // The sign-in's answer shows in step 1, so it's signed out first.
  if (part === 'signIn') mock.signedInBy = null;
  mock.claim = null;
  mock.round += 1;
  setClock();
}

/** Forgets the claim and the sign-in, and puts the clock back. */
export function startAgain() {
  mock.signedInBy = null;
  mock.claim = null;
  mock.round += 1;
  setClock();
}

export function allWorking() {
  mock.behavior = { ...WORKING };
}

export const wait = (milliseconds: number) =>
  new Promise<void>(resolve => setTimeout(resolve, milliseconds));

/** Takes a while to answer, and doesn't when the demo was started again meanwhile. */
export async function answerIn(milliseconds: number) {
  const { round } = mock;
  await wait(milliseconds);
  if (round !== mock.round) throw new Refusal('not-answering');
}
