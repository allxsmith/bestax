// What the dashboard is on: an environment, narrowed to a service or a
// region by the page's variables, and the range's moments its panels draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { alertRules, shownOf, type Shown } from './data/health.ts';
import { ENVIRONMENTS, REGIONS, SERVICES } from './data/services.ts';

/** The choice that narrows nothing, for a service or a region. */
export const ALL = 'All';

interface HealthState {
  shown: Shown;
  rules: ReturnType<typeof alertRules>;
  set: ReturnType<typeof useVariables<'env' | 'service' | 'region'>>['set'];
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
}

const HealthContext = createContext<HealthState | null>(null);

export function useHealth(): HealthState {
  const state = useContext(HealthContext);
  if (!state) throw new Error('useHealth needs a HealthProvider around it.');
  return state;
}

export function HealthProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    env: ENVIRONMENTS[0],
    service: ALL,
    region: ALL,
  });
  const moments = useMoments();
  // The address can hold anything, so a choice there isn't counts as none.
  const shown = useMemo(
    () =>
      shownOf(
        ENVIRONMENTS.find(name => name === values.env) ?? ENVIRONMENTS[0],
        SERVICES.find(({ name }) => name === values.service)?.name ?? null,
        REGIONS.find(({ id }) => id === values.region)?.id ?? null
      ),
    [values.env, values.service, values.region]
  );
  const state = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    return { shown, rules: alertRules(shown, at), set, moments, at };
  }, [shown, set, moments]);
  return (
    <HealthContext.Provider value={state}>{children}</HealthContext.Provider>
  );
}
