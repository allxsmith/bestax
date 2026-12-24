// What opening an account asks for, and where a half-filled one waits. No
// field takes a number that opens a real account: there's no Social Security
// number, and no bank to sign in to.
import type { Draft } from '../blocks/step-form';
import type { PlanId } from '../data/plans';
import { INDEX } from '../data/stocks';

export interface Answers {
  firstName: string;
  lastName: string;
  email: string;
  plan: PlanId;
  /** Demo dollars, and none is fine. */
  deposit: string;
  rewardsBuy: string;
}

export const EMPTY: Answers = {
  firstName: '',
  lastName: '',
  email: '',
  plan: 'sapling',
  deposit: '1000',
  rewardsBuy: INDEX.symbol,
};

/** The name to print on the card, once there's one. */
export const holderOf = ({
  firstName,
  lastName,
}: Pick<Answers, 'firstName' | 'lastName'>) =>
  `${firstName.trim()} ${lastName.trim()}`.trim().slice(0, 24) || 'Your name';

/** Kept in this tab only, and cleared by finishing. */
export const APPLICATION_DRAFT: Draft = {
  storage: 'session',
  key: 'oakfurrow-application',
};
