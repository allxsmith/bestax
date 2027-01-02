import type { Finding, Key, Page, Room, Scan } from './scanner.ts';

/** Whether a scan with these keys reads a page. */
export const canRead = ({ needs }: Page, keys: string[]) =>
  needs.every(key => keys.includes(key));

const pagesOf = (rooms: Room[]) => rooms.flatMap(({ pages }) => pages);

export const total = (rooms: Room[]) => pagesOf(rooms).length;

/** How many pages a scan with these keys reads. */
export const reached = (rooms: Room[], keys: string[]) =>
  pagesOf(rooms).filter(page => canRead(page, keys)).length;

/** The pages that need this key, room by room, without the rooms that have none. */
export const behind = (rooms: Room[], key: Key): Room[] =>
  rooms.flatMap(room => {
    const pages = room.pages.filter(({ needs }) => needs.includes(key.id));
    return pages.length ? [{ ...room, pages }] : [];
  });

/** The keys a scan went without that kept it from a page, with how many. */
export const stops = (rooms: Room[], keys: Key[], had: string[]) =>
  keys.flatMap(key => {
    const count = total(behind(rooms, key));
    return count && !had.includes(key.id) ? [{ key, count }] : [];
  });

/** How many more pages a scan with these keys would read if it had this one too. */
export const gain = (rooms: Room[], key: Key, had: string[]) =>
  reached(rooms, [...had, key.id]) - reached(rooms, had);

/** The page a finding is on. */
export const pageOf = (rooms: Room[], { room, page }: Finding) =>
  rooms
    .find(({ id }) => id === room)
    ?.pages.find(({ address }) => address === page);

/** What one scan has to say of a finding. */
export type Look = 'seen' | 'not seen' | 'not reached';

export function lookAt(rooms: Room[], finding: Finding, scan: Scan): Look {
  if (scan.saw.includes(finding.id)) return 'seen';
  const page = pageOf(rooms, finding);
  return page && canRead(page, scan.keys) ? 'not seen' : 'not reached';
}

/** The newest scan that got to a finding's page. One that didn't can't call it fixed. */
export const lastLook = (rooms: Room[], finding: Finding, scans: Scan[]) =>
  scans.find(scan => lookAt(rooms, finding, scan) !== 'not reached');
