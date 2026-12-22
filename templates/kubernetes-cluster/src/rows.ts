// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'cluster',
    title: 'Cluster',
    icon: 'circle-nodes',
    panels: [
      { id: 'nodes-ready', title: 'Nodes ready' },
      { id: 'pods-running', title: 'Pods running' },
      { id: 'pods-waiting', title: 'Pods waiting' },
      { id: 'restarts', title: 'Restarts, 1 h' },
      { id: 'cpu-asked', title: 'CPU requested' },
      { id: 'memory-asked', title: 'Memory requested' },
      { id: 'cpu-namespaces', title: 'CPU used by namespace' },
      { id: 'pods-nodes', title: 'Pods by node' },
    ],
  },
  {
    id: 'nodes',
    title: 'Nodes',
    icon: 'server',
    panels: [
      { id: 'nodes-cpu', title: 'CPU by node' },
      { id: 'nodes-memory', title: 'Memory by node' },
      { id: 'asked-used', title: 'Cores requested and used' },
    ],
  },
  {
    id: 'workloads',
    title: 'Workloads',
    icon: 'cubes',
    panels: [
      { id: 'deployments', title: 'Deployments' },
      { id: 'alerts', title: 'Alerts' },
    ],
  },
  {
    id: 'storage',
    title: 'Storage',
    icon: 'database',
    panels: [
      { id: 'volumes', title: 'Space by volume' },
      { id: 'volume-rates', title: 'Volume reads and writes' },
    ],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
