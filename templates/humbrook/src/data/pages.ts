// The app's own pages beside its channels: where each is, and what it's called
// in the list, in the tabs and in the command menu.
export interface AppPage {
  id: string;
  name: string;
  icon: string;
  to: string;
  /** What else the command menu finds it by. */
  keywords: string[];
}

export const PAGES: AppPage[] = [
  {
    id: 'needs-you',
    name: 'Needs you',
    icon: 'hand',
    to: '/app/needs-you',
    keywords: ['questions', 'decisions', 'waiting', 'catch up', 'missed'],
  },
  {
    id: 'agenda',
    name: 'Agenda',
    icon: 'calendar',
    to: '/app/agenda',
    keywords: ['calls', 'calendar', 'week', 'meetings', 'plan'],
  },
  {
    id: 'noticeboard',
    name: 'Noticeboard',
    icon: 'thumbtack',
    to: '/app/noticeboard',
    keywords: ['news', 'photo', 'picture', 'announce'],
  },
  {
    id: 'files',
    name: 'Files',
    icon: 'folder-open',
    to: '/app/files',
    keywords: ['documents', 'pictures', 'attachments'],
  },
  {
    id: 'people',
    name: 'People',
    icon: 'users',
    to: '/app/people',
    keywords: ['team', 'who', 'around', 'time'],
  },
  {
    id: 'you',
    name: 'You',
    icon: 'user',
    to: '/app/you',
    keywords: ['settings', 'account', 'profile'],
  },
];

/** The page the app opens on, at any width. */
export const HOME = '/app/needs-you';

/** The address of a search of everything. */
export const searchFor = (query: string) =>
  `/app/search?q=${encodeURIComponent(query)}`;
