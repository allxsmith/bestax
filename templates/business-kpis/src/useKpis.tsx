// What the dashboard is on: a store and a channel or all of them, in a
// currency, from the page's variables, with today's sales and the range's
// moments its panels draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import {
  useDashboard,
  useMoments,
  type Moments,
} from './blocks/dashboard-shell';
import {
  alertRules,
  dayStart,
  shownOf,
  dayOf,
  type Sales,
  type Shown,
} from './data/kpis.ts';
import { CHANNELS, CURRENCIES, STORES } from './data/shop.ts';

/** The choice that narrows nothing, for a store or a channel. */
export const ALL = 'All';

const DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

interface KpiState {
  shown: Shown;
  rules: ReturnType<typeof alertRules>;
  set: ReturnType<typeof useVariables<'store' | 'channel' | 'currency'>>['set'];
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
  /** The day they fall in: Today, or its date once the range is in the past. */
  day: string;
  /** That day so far, and the day before up to the same time. */
  today: Sales;
  yesterday: Sales;
  /** The same day's sales, channel by channel. */
  byChannel: ReturnType<typeof dayOf>['byChannel'];
}

const KpiContext = createContext<KpiState | null>(null);

export function useKpis(): KpiState {
  const state = useContext(KpiContext);
  if (!state) throw new Error('useKpis needs a KpiProvider around it.');
  return state;
}

export function KpiProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    store: ALL,
    channel: ALL,
    currency: CURRENCIES[0].id,
  });
  const moments = useMoments();
  const { window } = useDashboard();
  const isLive = window.end === undefined;
  // The address can hold anything, so a choice there isn't counts as none.
  const shown = useMemo(
    () =>
      shownOf(
        STORES.find(({ id }) => id === values.store)?.id ?? null,
        CHANNELS.find(({ id }) => id === values.channel)?.id ?? null,
        CURRENCIES.find(({ id }) => id === values.currency) ?? CURRENCIES[0]
      ),
    [values.store, values.channel, values.currency]
  );
  const state = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    return {
      shown,
      rules: alertRules(shown, at),
      set,
      moments,
      at,
      day: isLive ? 'Today' : DATE.format(dayStart(at)),
      ...dayOf(shown, at),
    };
  }, [shown, set, moments, isLive]);
  return <KpiContext.Provider value={state}>{children}</KpiContext.Provider>;
}
