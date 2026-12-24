// What the dashboard is on: a cluster, one of its instances and one of its
// databases, from the page's variables, and the range's moments its panels
// draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { alertRules, shownOf, type Shown } from './data/database.ts';
import { CLUSTERS } from './data/clusters.ts';

interface DatabaseState {
  shown: Shown;
  rules: ReturnType<typeof alertRules>;
  /** Shows another cluster, on its primary and its first database. */
  setCluster: (name: string) => void;
  setInstance: (name: string) => void;
  setDatabase: (name: string) => void;
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
}

const DatabaseContext = createContext<DatabaseState | null>(null);

export function useDatabase(): DatabaseState {
  const state = useContext(DatabaseContext);
  if (!state)
    throw new Error('useDatabase needs a DatabaseProvider around it.');
  return state;
}

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    cluster: CLUSTERS[0].name,
    instance: CLUSTERS[0].instances[0].name,
    database: CLUSTERS[0].databases[0].name,
  });
  const moments = useMoments();
  // The address can hold anything, so shownOf settles what isn't there.
  const shown = useMemo(
    () => shownOf(values.cluster, values.instance, values.database),
    [values.cluster, values.instance, values.database]
  );
  const state = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    return {
      shown,
      rules: alertRules(shown, at),
      setCluster: (name: string) => {
        const next = shownOf(name, '', '');
        set({
          cluster: next.cluster.name,
          instance: next.instance.name,
          database: next.database.name,
        });
      },
      setInstance: (instance: string) => set({ instance }),
      setDatabase: (database: string) => set({ database }),
      moments,
      at,
    };
  }, [shown, set, moments]);
  return (
    <DatabaseContext.Provider value={state}>
      {children}
    </DatabaseContext.Provider>
  );
}
