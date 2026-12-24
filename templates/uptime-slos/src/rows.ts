// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches. A team has
// only its own objectives, so its rows are worked out from what's on show.
import type { FrameRow } from './blocks/dashboard-frame';
import type { Shown } from './data/uptime.ts';

export type RowId = 'objectives' | 'checks' | 'burn' | 'incidents';

export const rowsOf = ({ objectives }: Shown): (FrameRow & { id: RowId })[] => [
  {
    id: 'objectives',
    title: 'Objectives',
    icon: 'bullseye',
    panels: objectives.map(({ id, name }) => ({ id, title: name })),
  },
  {
    id: 'checks',
    title: 'Checks',
    icon: 'heart-pulse',
    panels: [{ id: 'every-check', title: 'Every check, day by day' }],
  },
  {
    id: 'burn',
    title: 'Burn rate',
    icon: 'fire-flame-curved',
    panels: [{ id: 'fastest', title: 'The budget going fastest' }],
  },
  {
    id: 'incidents',
    title: 'Incidents',
    icon: 'triangle-exclamation',
    panels: [{ id: 'what-happened', title: 'What happened' }],
  },
];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId, shown: Shown) {
  const { title, panels } = rowsOf(shown).find(row => row.id === id) ?? {
    title: '',
    panels: [],
  };
  return { id, title, count: panels.length };
}
