// What the dashboard is on: a team's checks or every team's, the window its
// objectives are measured over and where the checks run from, all from the
// page's variables, and the range's moments its panels draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { LOCATIONS, TEAMS } from './data/checks.ts';
import { alertRules, shownOf, type Shown } from './data/uptime.ts';

/** The choice that narrows nothing, for a team or a location. */
export const ALL = 'All';

/** The windows an objective can be measured over, in days. */
export const WINDOWS = ['7', '30', '90'];

interface UptimeState {
  shown: Shown;
  rules: ReturnType<typeof alertRules>;
  set: ReturnType<typeof useVariables<'team' | 'days' | 'from'>>['set'];
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
}

const UptimeContext = createContext<UptimeState | null>(null);

export function useUptime(): UptimeState {
  const state = useContext(UptimeContext);
  if (!state) throw new Error('useUptime needs an UptimeProvider around it.');
  return state;
}

export function UptimeProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({ team: ALL, days: '30', from: ALL });
  const moments = useMoments();
  // The address can hold anything, so a choice there isn't counts as none.
  const shown = useMemo(
    () =>
      shownOf(
        TEAMS.find(team => team === values.team) ?? null,
        LOCATIONS.find(location => location === values.from) ?? null,
        Number(WINDOWS.find(days => days === values.days) ?? 30)
      ),
    [values.team, values.from, values.days]
  );
  const state = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    return { shown, rules: alertRules(shown, at), set, moments, at };
  }, [shown, set, moments]);
  return (
    <UptimeContext.Provider value={state}>{children}</UptimeContext.Provider>
  );
}
