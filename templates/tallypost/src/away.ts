// Who's away, and until when. The rules, the menus that assign, the team list
// and an open conversation all ask here, so they can't disagree.
import type { Mail, PersonId } from './data/seed';
import { momentName } from './dates';

/** To the minute, `2026-03-16T15:00`, like every moment in the mail. */
export interface TimeAway {
  from: string;
  to: string;
}

/** Someone's time away while it's on or still to come. One that's over is none. */
export function timeAway(
  mail: Pick<Mail, 'away'>,
  who: PersonId | undefined,
  now: string
) {
  // Mail kept in the browser from before there was any `away` has none.
  const time = who && mail.away?.[who];
  if (!time || time.to <= now) return undefined;
  const isNow = time.from <= now;
  return {
    ...time,
    isNow,
    words: isNow
      ? `Away until ${momentName(time.to)}`
      : `Away from ${momentName(time.from)}`,
  };
}
