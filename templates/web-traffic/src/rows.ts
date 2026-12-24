// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'traffic',
    title: 'Traffic',
    icon: 'globe',
    panels: [
      { id: 'requests', title: 'Requests' },
      { id: 'bandwidth', title: 'Bandwidth' },
      { id: 'from-cache', title: 'From cache' },
      { id: 'visitors', title: 'Visitors now' },
      { id: 'first-byte', title: 'First byte' },
      { id: 'origin-errors', title: 'Origin errors' },
      { id: 'statuses', title: 'Requests by status' },
      { id: 'regions', title: 'Traffic by edge region' },
    ],
  },
  {
    id: 'cache',
    title: 'Cache',
    icon: 'bolt',
    panels: [
      { id: 'cache-share', title: 'Answered from cache' },
      { id: 'cache-answers', title: 'What the cache did' },
    ],
  },
  {
    id: 'paths',
    title: 'Top paths',
    icon: 'route',
    panels: [{ id: 'most-requested', title: 'Most requested' }],
  },
  {
    id: 'origin',
    title: 'Origin',
    icon: 'server',
    panels: [
      { id: 'origin-requests', title: 'Requests that reach the origin' },
      { id: 'origin-time', title: 'How long it takes' },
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
