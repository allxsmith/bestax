// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'signals',
    title: 'Signals',
    icon: 'heart-pulse',
    panels: [
      { id: 'requests', title: 'Requests' },
      { id: 'errors', title: 'Errors' },
      { id: 'latency', title: 'p95 latency' },
      { id: 'availability', title: 'Availability' },
    ],
  },
  {
    id: 'services',
    title: 'Services',
    icon: 'layer-group',
    panels: [
      { id: 'every-service', title: 'Every service, worst first' },
      { id: 'latency-map', title: 'Latency, every request' },
    ],
  },
  {
    id: 'failures',
    title: 'Failures',
    icon: 'bug',
    panels: [
      { id: 'error-rate', title: 'Error rate by service' },
      { id: 'statuses', title: 'Failed requests by status' },
    ],
  },
  {
    id: 'calls',
    title: 'Dependencies',
    icon: 'diagram-project',
    panels: [{ id: 'what-calls', title: 'What calls what' }],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
