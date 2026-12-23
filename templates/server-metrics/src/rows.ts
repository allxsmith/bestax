// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'overview',
    title: 'Overview',
    icon: 'gauge-high',
    panels: [
      { id: 'uptime', title: 'Uptime' },
      { id: 'cpu-busy', title: 'CPU busy' },
      { id: 'memory-used', title: 'Memory used' },
      { id: 'root-disk', title: 'Root disk' },
      { id: 'load', title: 'Load' },
      { id: 'network-in', title: 'Network in' },
      { id: 'cpu-memory', title: 'CPU and memory' },
      { id: 'alerts', title: 'Alerts' },
    ],
  },
  {
    id: 'cpu',
    title: 'CPU',
    icon: 'microchip',
    panels: [
      { id: 'cpu-modes', title: 'CPU by mode' },
      { id: 'cpu-cores', title: 'CPU per core' },
      { id: 'load-average', title: 'Load average' },
    ],
  },
  {
    id: 'memory',
    title: 'Memory',
    icon: 'memory',
    panels: [
      { id: 'memory-parts', title: 'Memory by use' },
      { id: 'memory-processes', title: 'Memory by process' },
    ],
  },
  {
    id: 'disk',
    title: 'Disk',
    icon: 'hard-drive',
    panels: [
      { id: 'space', title: 'Space by mount' },
      { id: 'disk-rates', title: 'Disk reads and writes' },
      { id: 'days-left', title: 'Until it is full' },
      { id: 'space-forecast', title: 'Space used, and where it is heading' },
    ],
  },
  {
    id: 'network',
    title: 'Network',
    icon: 'network-wired',
    panels: [
      { id: 'traffic', title: 'Traffic' },
      { id: 'lost-packets', title: 'Lost packets' },
      { id: 'connections', title: 'Connections' },
    ],
  },
  {
    id: 'processes',
    title: 'Processes and logs',
    icon: 'list-check',
    panels: [
      { id: 'busiest', title: 'Busiest processes' },
      { id: 'log', title: 'System log' },
    ],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];
export type PanelId = (typeof ROWS)[number]['panels'][number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
