import { now, setClock } from '../clock.ts';
import {
  activity,
  addressOf,
  allClaims,
  ALLOWANCE,
  claimsToday,
  DROP,
  RESERVOIR,
} from './mock-records.ts';
import { answerIn, mock, wait } from './mock-state.ts';
import { Refusal, type Claim, type Payout } from './types.ts';

const SECOND = 1000;
const DAY = 24 * 60 * 60 * SECOND;

const midnight = () => {
  const day = new Date(now());
  day.setUTCHours(24, 0, 0, 0);
  return day;
};

/** The latest payout, so one left over from a claim started again stops. */
let latest: Claim | null = null;

/** Changes the visitor's claim and moves the demo's clock on, if it's still theirs. */
function on(claim: Claim, seconds: number, change: Partial<Claim>) {
  if (!mock.claim || latest !== claim) return false;
  mock.claim = { ...mock.claim, ...change };
  setClock(claim.askedAt.getTime() + seconds * SECOND);
  return true;
}

/** Plays a payout through in a few seconds, as the clock counts half a minute. */
async function pay(claim: Claim) {
  const at = (seconds: number) =>
    new Date(claim.askedAt.getTime() + seconds * SECOND);
  await wait(1200);
  if (!on(claim, 2, { sentAt: at(2), reference: addressOf(777, 64) })) return;
  await wait(1800);
  // A slow payout stays on its way: three minutes go by, and no block takes it.
  if (mock.behavior.payout === 'slow') {
    on(claim, 180, {});
    return;
  }
  if (
    !on(claim, 10, { state: 'in-a-block', inBlockAt: at(10), block: 9_418_207 })
  )
    return;
  await wait(2200);
  on(claim, 24, { state: 'settled', settledAt: at(24) });
}

/** A faucet with four weeks behind it. It sends nothing. */
export const mockPayout: Payout = {
  async level() {
    const { payout } = mock.behavior;
    return {
      left: Math.max(0, ALLOWANCE - claimsToday() * DROP),
      allowance: ALLOWANCE,
      refillsAt: midnight(),
      reservoir: payout === 'dry' ? 0.3 : RESERVOIR - (mock.claim ? DROP : 0),
      paused: payout === 'paused',
    };
  },
  async send({ to }) {
    await answerIn(700);
    const { payout } = mock.behavior;
    if (!mock.signedInBy) throw new Refusal('signed-out');
    if (payout === 'address-refused')
      throw new Refusal('address-paid', new Date(now().getTime() + DAY / 2));
    if (payout === 'paused') throw new Refusal('paused');
    if (payout === 'dry') throw new Refusal('reservoir-dry');
    if (payout === 'day-empty') throw new Refusal('day-empty', midnight());
    if (mock.claim || payout === 'claimed')
      throw new Refusal('already-claimed', new Date(now().getTime() + DAY));
    const claim: Claim = {
      id: 'T-18205',
      to,
      amount: DROP,
      askedAt: new Date(now().getTime() + 4 * SECOND),
      state: 'sending',
    };
    mock.claim = claim;
    latest = claim;
    setClock(claim.askedAt.getTime());
    void pay(claim);
    return claim;
  },
  claim: async id =>
    allClaims().find(one => one.id.toLowerCase() === id.toLowerCase()) ?? null,
  async claims({ find = '', days, from, count }) {
    const since = new Date(now());
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));
    const words = find.trim().toLowerCase();
    const found = allClaims().filter(
      ({ id, to, askedAt }) =>
        askedAt >= since &&
        (!words ||
          id.toLowerCase().includes(words) ||
          to.toLowerCase().includes(words))
    );
    return { claims: found.slice(from, from + count), total: found.length };
  },
  activity: async () => activity(),
};
