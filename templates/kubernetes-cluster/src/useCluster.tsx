// The cluster on show, narrowed to a namespace or a node by the page's
// variables, and the range's moments its panels draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { alertRules, shownOf, type Shown } from './data/cluster.ts';
import { CLUSTERS, NAMESPACES } from './data/clusters.ts';

/** The choice that narrows nothing, for a namespace or a node. */
export const ALL = 'All';

interface ClusterState {
  shown: Shown;
  rules: ReturnType<typeof alertRules>;
  set: ReturnType<typeof useVariables<'cluster' | 'namespace' | 'node'>>['set'];
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
}

const ClusterContext = createContext<ClusterState | null>(null);

export function useCluster(): ClusterState {
  const state = useContext(ClusterContext);
  if (!state) throw new Error('useCluster needs a ClusterProvider around it.');
  return state;
}

export function ClusterProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    cluster: CLUSTERS[0].id,
    namespace: ALL,
    node: ALL,
  });
  const moments = useMoments();
  // The address can hold anything, so a choice there isn't counts as none.
  const shown = useMemo(() => {
    const cluster =
      CLUSTERS.find(other => other.id === values.cluster) ?? CLUSTERS[0];
    return shownOf(
      cluster,
      NAMESPACES.find(name => name === values.namespace) ?? null,
      cluster.nodes.find(({ name }) => name === values.node)?.name ?? null
    );
  }, [values.cluster, values.namespace, values.node]);
  const state = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    return { shown, rules: alertRules(shown, at), set, moments, at };
  }, [shown, set, moments]);
  return (
    <ClusterContext.Provider value={state}>{children}</ClusterContext.Provider>
  );
}
