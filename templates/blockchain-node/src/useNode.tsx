// The node on show, picked by its network and its name in the page's
// variables, and the range's moments its panels draw.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { alertRules, nodesOf } from './data/chain.ts';
import { NETWORKS, type Network, type NodeSpec } from './data/nodes.ts';

interface NodeState {
  network: Network;
  node: NodeSpec;
  rules: ReturnType<typeof alertRules>;
  set: ReturnType<typeof useVariables<'network' | 'node'>>['set'];
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
}

const NodeContext = createContext<NodeState | null>(null);

export function useNode(): NodeState {
  const state = useContext(NodeContext);
  if (!state) throw new Error('useNode needs a NodeProvider around it.');
  return state;
}

export function NodeProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    network: NETWORKS[0].id,
    node: nodesOf(NETWORKS[0])[0].id,
  });
  const moments = useMoments();
  const state = useMemo(() => {
    // The address can hold anything, so a choice there isn't falls back to
    // the first there is.
    const network =
      NETWORKS.find(({ id }) => id === values.network) ?? NETWORKS[0];
    const nodes = nodesOf(network);
    const node = nodes.find(({ id }) => id === values.node) ?? nodes[0];
    const at = moments.times[moments.times.length - 1];
    return { network, node, rules: alertRules(node, at), set, moments, at };
  }, [values.network, values.node, set, moments]);
  return <NodeContext.Provider value={state}>{children}</NodeContext.Provider>;
}
