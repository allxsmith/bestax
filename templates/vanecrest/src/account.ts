// The signed-in person's play-money account, as every page reads it. The
// site's loader fetches it, so a change anywhere shows everywhere.
import { useMemo } from 'react';
import { useLocation, useRouteLoaderData } from 'react-router';
import { marketApi } from './api.ts';
import { useLive } from './blocks/live-data';
import { summary, type Account } from './data/account.ts';
import { chances, moved } from './data/engine.ts';
import type { Market } from './data/markets.ts';

export const SITE = 'site';

export const siteLoader = () => marketApi.account();

/** The account, or null for a visitor who isn't signed in. */
export const useAccount = (): Account | null =>
  useRouteLoaderData<typeof siteLoader>(SITE)?.account ?? null;

/** What the account comes to at the market's prices now. */
export function useSummary() {
  const account = useAccount();
  const { tick } = useLive();
  return useMemo(
    () => (account ? summary(account, tick) : null),
    [account, tick]
  );
}

/** The chance of each of a market's outcomes, now. */
export function useChances(market: Market): number[] {
  const { tick } = useLive();
  return useMemo(() => chances(market, tick), [market, tick]);
}

/** How far each outcome has moved since yesterday, in points. */
export function useMoved(market: Market): number[] {
  const { tick } = useLive();
  return useMemo(() => moved(market, tick), [market, tick]);
}

/** The tick as it stands every few minutes, for an order that shouldn't keep changing. */
export function useSlowTick(): number {
  const { tick } = useLive();
  return Math.floor(tick / 40) * 40;
}

/** The sign-in page, which comes back to where the visitor is. */
export function useSignIn(page: 'sign-in' | 'sign-up' = 'sign-in') {
  const { pathname, search } = useLocation();
  return `/${page}?next=${encodeURIComponent(pathname + search)}`;
}
