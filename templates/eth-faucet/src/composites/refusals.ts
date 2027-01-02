import type { Part } from '../faucet.tsx';
import type { Account, Claim, Level, Refusal } from '../fittings/types.ts';
import { ago, clock, daysBetween, lasting, when } from '../format.ts';
import { DROP } from '../site.ts';

/** What the page says when a claim can't go on, and the way out of it. */
export interface Notice {
  tone: 'warning' | 'danger';
  icon: string;
  title: string;
  text: string;
  act?: { label: string } & ({ to: string } | { retry: true });
}

const TRY_AGAIN = { label: 'Try again', retry: true } as const;
const DAY = 24 * 60 * 60 * 1000;
/** A claim not in a block by now is a slow one. */
const SLOW = 90_000;

export const isSlow = (claim: Claim, now: Date) =>
  claim.state === 'sending' && now.getTime() - claim.askedAt.getTime() > SLOW;

const dayEmpty = (until: Date | undefined, now: Date): Notice => ({
  tone: 'warning',
  icon: 'droplet',
  title: 'Today’s tank is empty',
  text: until
    ? `Every claim for today is gone. It fills again at ${clock(until)} UTC, in ${lasting(until.getTime() - now.getTime())}.`
    : 'Every claim for today is gone.',
  act: { label: 'When it usually runs out', to: '/#when' },
});

const RESERVOIR_DRY: Notice = {
  tone: 'danger',
  icon: 'triangle-exclamation',
  title: 'The reservoir is dry',
  text: 'There isn’t one claim left to give. It needs coins sent back before it can run again.',
  act: { label: 'Send some back', to: '/#pour-back' },
};

const PAUSED: Notice = {
  tone: 'warning',
  icon: 'circle-pause',
  title: 'The faucet is paused',
  text: 'The people who run it have shut the main valve. Claims open again when they turn it back on.',
};

function claimed(until: Date | undefined, now: Date): Notice {
  const at = until && new Date(until.getTime() - DAY);
  return {
    tone: 'warning',
    icon: 'clock',
    title:
      at && daysBetween(at, now) === 0
        ? `You claimed today, at ${clock(at)}`
        : 'You’ve had today’s claim',
    text:
      'One claim per account every 24 hours.' +
      (until
        ? ` Your next is from ${when(until, now)}, in ${lasting(until.getTime() - now.getTime())}.`
        : ''),
    act: { label: 'See today’s claims', to: '/claims' },
  };
}

const PART_NAMES: Record<Part, string> = {
  signIn: 'Sign-in',
  humanCheck: 'The human check',
  payout: 'The payout',
};

function refusedBy(
  part: Part,
  { reason, until }: Refusal,
  now: Date,
  hasAsked: boolean
): Notice {
  switch (reason) {
    case 'already-claimed':
      return claimed(until, now);
    case 'day-empty':
      return dayEmpty(until, now);
    case 'reservoir-dry':
      return RESERVOIR_DRY;
    case 'paused':
      return PAUSED;
    case 'address-paid':
      return {
        tone: 'warning',
        icon: 'clock',
        title: 'That address has been paid today',
        text:
          'One payout a day for each address, whoever asks. ' +
          (until
            ? `It can have another from ${when(until, now)}, or use a different one.`
            : 'Use a different one.'),
        act: { ...TRY_AGAIN, label: 'Use another address' },
      };
    case 'bad-address':
      return {
        tone: 'danger',
        icon: 'circle-xmark',
        title: 'That isn’t an address we can pay',
        text: 'Nothing was claimed. Copy it again from your wallet, all 42 characters.',
        act: TRY_AGAIN,
      };
    case 'account-too-new':
      return {
        tone: 'warning',
        icon: 'user-clock',
        title: 'That account is too new',
        text:
          'It has to be a week old, which keeps scripts out. ' +
          (until ? `Come back on ${when(until, now)}.` : 'Come back soon.'),
        act: { label: 'Read the rules', to: '/rules' },
      };
    case 'turned-away':
      return {
        tone: 'danger',
        icon: 'ban',
        title: 'We can’t sign that account in',
        text: 'Too many claims have come from its network today. Try again tomorrow, or from another.',
        act: { label: 'Read the rules', to: '/rules' },
      };
    case 'human-check-failed':
      return {
        tone: 'danger',
        icon: 'circle-xmark',
        title: 'That check didn’t pass',
        text: 'Nothing was claimed, and today’s claim is still yours. Try the check again.',
        act: TRY_AGAIN,
      };
    case 'signed-out':
      return {
        tone: 'warning',
        icon: 'user',
        title: 'You’ve been signed out',
        text: 'Nothing was claimed. Sign in again to carry on.',
      };
    default:
      return {
        tone: 'danger',
        icon: 'triangle-exclamation',
        title: `${PART_NAMES[part]} isn’t answering`,
        text:
          // A payout asked for a claim may have sent it and lost the answer.
          part === 'payout' && hasAsked
            ? 'That’s on our side. Wait a minute, then look for your address in Claims before you try again.'
            : 'That’s on our side. Wait a minute, then try again.',
        act: TRY_AGAIN,
      };
  }
}

/** Whether nobody can claim now, whoever they are. */
export const isShut = (level: Level) =>
  level.paused || level.left < DROP || level.reservoir < DROP;

export const hasClaimed = (account: Account, now: Date) =>
  Boolean(account.nextClaimAt && account.nextClaimAt > now);

/** The one thing to tell the visitor now, if there is one. */
export function noticeOf(
  {
    account,
    level,
    claim,
    refused,
  }: {
    account: Account | null;
    level: Level | null;
    claim: Claim | null;
    refused: { part: Part; refusal: Refusal } | null;
  },
  now: Date
): Notice | null {
  const no =
    refused &&
    // Nothing can be asked for until the level has been read.
    refusedBy(refused.part, refused.refusal, now, level !== null);
  if (claim?.state === 'failed' && !no)
    return {
      tone: 'danger',
      icon: 'triangle-exclamation',
      title: 'That payout failed',
      text: 'The network turned it down, so nothing left the tank. Its page has the details.',
      act: { label: 'See the claim', to: `/claims/${claim.id}` },
    };
  if (claim && claim.state !== 'failed')
    // A claim in hand has nothing left to refuse but signing out.
    return refused?.part === 'signIn'
      ? no
      : isSlow(claim, now)
        ? {
            tone: 'warning',
            icon: 'clock',
            title: 'Taking longer than usual',
            text: `It was sent ${ago(claim.askedAt, now)} and isn’t in a block yet. Don’t claim again: this one still counts.`,
            act: { label: 'Follow it', to: `/claims/${claim.id}` },
          }
        : null;
  if (level?.paused) return PAUSED;
  if (level && level.reservoir < DROP) return RESERVOIR_DRY;
  if (level && level.left < DROP) return dayEmpty(level.refillsAt, now);
  if (account && hasClaimed(account, now))
    return claimed(account.nextClaimAt, now);
  return no;
}
