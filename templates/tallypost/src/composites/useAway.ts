import { useSyncExternalStore } from 'react';
import { timeAway } from '../away';
import type { PersonId } from '../data/seed';
import { clock, momentName } from '../dates';
import { useMail } from './useMail';

// A window in the background runs its timers late, so coming back to it asks too.
const listen = (onChange: () => void) => {
  const timer = setInterval(onChange, 1000);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
};

/** The demo's own time, which draws the page again as a minute passes. */
export function useNow() {
  const { started } = useMail();
  return useSyncExternalStore(listen, () => clock(started));
}

/** Who's away as of this minute, in a page left open too. */
export function useAway() {
  const mail = useMail();
  const now = useNow();
  const awayOf = (who?: PersonId) => timeAway(mail, who, now);
  return {
    now,
    awayOf,
    /** What to say once `who` is given mail, by hand, away or not. */
    given: (who: PersonId) => {
      const away = awayOf(who);
      const name = `Assigned to ${mail.personName(who)}`;
      return away?.isNow
        ? `${name}, ${who === 'me' ? 'and you’re' : 'who’s'} away until ${momentName(away.to)}`
        : name;
    },
  };
}
