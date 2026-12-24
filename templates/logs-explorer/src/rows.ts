// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'volume',
    title: 'Volume',
    icon: 'chart-column',
    panels: [{ id: 'levels', title: 'Lines by level' }],
  },
  {
    id: 'lines',
    title: 'Lines',
    icon: 'file-lines',
    panels: [
      { id: 'fields', title: 'Fields' },
      { id: 'matches', title: 'Matching lines' },
    ],
  },
  {
    id: 'patterns',
    title: 'Patterns',
    icon: 'layer-group',
    panels: [
      { id: 'repeats', title: 'Lines that repeat' },
      { id: 'alerts', title: 'Alerts' },
    ],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
