// The heading of each analytics page: the period-bar block, with the period
// and the territory kept in the page's address, so a link, a reload or the
// back button keeps what every panel shows.
import type { ReactNode } from 'react';
import {
  useLocation,
  useNavigation,
  useSearchParams,
  useHref,
} from 'react-router';
import { PeriodBar } from '../blocks/period-bar';
import { TERRITORIES } from '../data/seed';
import { scopeOf, type Range } from '../api';

const PERIODS = [
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'year', label: 'Year' },
];

/** The period and territory the address picks. */
export function useScope() {
  const [params] = useSearchParams();
  return scopeOf(`?${params}`);
}

/** A rep's page, for the period this page shows, so its figures agree. */
export function useRepHref() {
  const { period } = useScope();
  return (id: string) =>
    `/app/reps/${id}${period === 'quarter' ? '' : `?period=${period}`}`;
}

/** Whether a page at `path` is loading figures for a new scope. */
export function useReloading(path: string) {
  const navigation = useNavigation();
  // Where a navigation goes is the whole address, its folder included.
  const href = useHref(path);
  return (
    navigation.state === 'loading' && navigation.location.pathname === href
  );
}

export function ScopeBar({
  title,
  description,
  range,
  actions,
  hasPeriod = true,
  hasTerritory = true,
}: {
  title: ReactNode;
  description?: ReactNode;
  range: Range;
  actions?: ReactNode;
  /** Whether a visitor picks the period, which a page held to one leaves off. */
  hasPeriod?: boolean;
  /** Whether a visitor picks a territory, which a page showing every one leaves off. */
  hasTerritory?: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigation = useNavigation();
  const here = useHref(location.pathname);
  const scope = scopeOf(`?${params}`);
  // Each change starts from where the page is going, if it's still loading
  // an earlier change, so two in a row both land; a value at its default
  // leaves the address.
  const set = (key: string, value: string, fallback: string) => {
    const going =
      navigation.location?.pathname === here
        ? navigation.location.search
        : location.search;
    const next = new URLSearchParams(going);
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { preventScrollReset: true });
  };
  return (
    <PeriodBar
      range={range.label}
      rangeTag={range.tag}
      title={title}
      description={description}
      periods={hasPeriod ? PERIODS : undefined}
      periodLabel="Period"
      period={scope.period}
      onPeriodChange={value => set('period', value, 'quarter')}
      filters={
        hasTerritory
          ? [
              {
                id: 'territory',
                label: 'Territory',
                icon: 'map-location-dot',
                value: scope.territory,
                defaultValue: 'all',
                options: [
                  { value: 'all', label: 'All territories' },
                  ...TERRITORIES.map(t => ({ value: t.id, label: t.name })),
                ],
                onChange: value => set('territory', value, 'all'),
              },
            ]
          : []
      }
      onReset={() => set('territory', 'all', 'all')}
      actions={actions}
    />
  );
}
