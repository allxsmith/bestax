import { useState } from 'react';
import type { Alert } from '../scanner.ts';

const NONE: ReadonlySet<string> = new Set();

/** The ids a list has gained since it last changed, and none at first. */
export function useArrivals(alerts: Alert[]): ReadonlySet<string> {
  const [seen, setSeen] = useState({ alerts, fresh: NONE });
  if (seen.alerts === alerts) return seen.fresh;
  const before = new Set(seen.alerts.map(({ id }) => id));
  const fresh = new Set(
    alerts.map(({ id }) => id).filter(id => !before.has(id))
  );
  setSeen({ alerts, fresh });
  return fresh;
}
