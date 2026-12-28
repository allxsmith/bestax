// The boxes mail is looked at through, and where each one is.
import type { Conversation, Label, Status } from './data/seed';
import { newestAt } from './composites/useMail';

export interface Box {
  name: string;
  icon: string;
  path: string;
  holds: (one: Conversation) => boolean;
}

export const BOXES: Record<'inbox' | 'mine' | 'unassigned', Box> = {
  inbox: {
    name: 'Inbox',
    icon: 'inbox',
    path: '/app/inbox',
    holds: () => true,
  },
  mine: {
    name: 'Mine',
    icon: 'user',
    path: '/app/mine',
    holds: one => one.who === 'me',
  },
  unassigned: {
    name: 'Unassigned',
    icon: 'user-plus',
    path: '/app/unassigned',
    holds: one => !one.who,
  },
};

export const labelBox = (label: Label): Box => ({
  name: label.name,
  icon: 'tag',
  path: `/app/labels/${encodeURIComponent(label.id)}`,
  holds: one => one.labels.includes(label.id),
});

/** A box's mail at one status, newest first unless asked for the oldest. */
export const inBox = (
  mail: Conversation[],
  box: Box,
  status: Status,
  oldest = false
) =>
  mail
    .filter(one => one.status === status && box.holds(one))
    .sort((a, b) => newestAt(b).localeCompare(newestAt(a)) * (oldest ? -1 : 1));
