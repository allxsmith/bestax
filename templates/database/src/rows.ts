// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'overview',
    title: 'Overview',
    icon: 'gauge-high',
    panels: [
      { id: 'queries-now', title: 'Queries' },
      { id: 'transactions', title: 'Transactions' },
      { id: 'connections', title: 'Connections' },
      { id: 'cache-hits', title: 'Cache hits' },
      { id: 'replica-lag', title: 'Replica lag' },
      { id: 'deadlocks', title: 'Deadlocks, 1 h' },
      { id: 'by-kind', title: 'Queries by kind' },
      { id: 'largest-tables', title: 'Largest tables' },
    ],
  },
  {
    id: 'queries',
    title: 'Queries',
    icon: 'magnifying-glass-chart',
    panels: [
      { id: 'slowest', title: 'Slowest statements' },
      { id: 'waits', title: 'Queries running at once' },
    ],
  },
  {
    id: 'replication',
    title: 'Replication',
    icon: 'clone',
    panels: [
      { id: 'lag', title: 'Lag by replica' },
      { id: 'instances', title: 'Every instance' },
    ],
  },
  {
    id: 'storage',
    title: 'Storage',
    icon: 'hard-drive',
    panels: [
      { id: 'dead-rows', title: 'Dead rows by table' },
      { id: 'tables', title: 'Every table' },
    ],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
