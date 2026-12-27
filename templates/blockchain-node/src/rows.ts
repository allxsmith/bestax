// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'sync',
    title: 'Sync',
    icon: 'rotate',
    panels: [
      { id: 'height', title: 'Block height' },
      { id: 'behind', title: 'Blocks behind' },
      { id: 'peers-now', title: 'Peers' },
      { id: 'unconfirmed', title: 'Unconfirmed' },
      { id: 'pace', title: 'Between blocks' },
      { id: 'chain-data', title: 'Chain data' },
      { id: 'pace-peers', title: 'Seconds between blocks, and peers' },
      { id: 'regions', title: 'Peers by region' },
    ],
  },
  {
    id: 'blocks',
    title: 'Blocks',
    icon: 'cubes-stacked',
    panels: [
      { id: 'latest', title: 'Latest blocks' },
      { id: 'filled', title: 'Transactions by block' },
    ],
  },
  {
    id: 'peers',
    title: 'Peers',
    icon: 'circle-nodes',
    panels: [
      { id: 'peer-count', title: 'Who called whom' },
      { id: 'nearest', title: 'Nearest peers' },
    ],
  },
  {
    id: 'machine',
    title: 'Machine',
    icon: 'server',
    panels: [
      { id: 'cpu', title: 'CPU' },
      { id: 'memory', title: 'Memory' },
      { id: 'disk', title: 'Disk writes' },
      { id: 'traffic', title: 'Network' },
    ],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
