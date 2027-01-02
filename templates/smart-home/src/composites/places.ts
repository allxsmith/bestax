export interface Place {
  to: string;
  name: string;
  icon: string;
  /** Kept out of the bar across the top. */
  isMore?: boolean;
}

/** Every page, in the order the bar shows them. */
export const PLACES: readonly Place[] = [
  { to: '/', name: 'House', icon: 'house' },
  { to: '/rooms/kitchen', name: 'Rooms', icon: 'door-open' },
  { to: '/routines', name: 'Routines', icon: 'wand-magic-sparkles' },
  { to: '/cameras', name: 'Cameras', icon: 'video' },
  { to: '/energy', name: 'Energy', icon: 'bolt' },
  { to: '/history', name: 'History', icon: 'clock-rotate-left' },
  { to: '/people', name: 'People', icon: 'key' },
  {
    to: '/wall',
    name: 'Wall tablet',
    icon: 'tablet-screen-button',
    isMore: true,
  },
  { to: '/settings', name: 'Settings', icon: 'gear', isMore: true },
];

/** The four a phone keeps at its foot. The rest are under More. */
export const TABS = ['/', '/rooms/kitchen', '/routines', '/energy'];

/** Whether a page is in a place, so its tab stays lit for every room. */
export const isIn = (to: string, pathname: string) =>
  to === '/' ? pathname === '/' : pathname.startsWith(`/${to.split('/')[1]}`);
