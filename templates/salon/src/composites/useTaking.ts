import { useCallback, useEffect, useRef, useState } from 'react';
import { seeded, useLive } from '../blocks/live-data';
import { relativeDay, time } from '../data/dates';
import type { Person, Service } from '../data/salon';
import { book, salon, slotsOn } from '../data/store';

export interface Taken {
  id: string;
  text: string;
}

/** Other clients, whose bookings the demo makes up while a page is open. */
const OTHERS = [
  'linnea-croft',
  'wren-calloway',
  'bram-oduya',
  'tilda-hargreave',
];
/** How many the demo makes in one visit to the page. */
const MOST = 3;

/**
 * Other people booking while someone looks at a day: every few ticks of the
 * live-data clock a time on it goes, never the one the visitor has picked.
 * With a real backend this is a subscription to the book, and only `latest`,
 * the line the page says, is left of it.
 */
export function useTaking(
  service: Service,
  people: Person[],
  day: string,
  picked: { who: string; at: number } | null
) {
  const { tick } = useLive();
  const [latest, setLatest] = useState<Taken | null>(null);
  const countRef = useRef(0);
  // The clock runs on every page, so this one counts from when it opened.
  const [from] = useState(tick);
  const nowRef = useRef({ service, people, day, picked });
  useEffect(() => {
    nowRef.current = { service, people, day, picked };
  });
  const take = useCallback((n: number) => {
    const { service, people, day, picked } = nowRef.current;
    const next = seeded(40 + n);
    const open = people.flatMap(person =>
      slotsOn(salon(), person.id, day, service.slots)
        .filter(slot => slot.open)
        // Not a time that touches the picked one, so nobody loses theirs.
        .filter(
          slot =>
            !picked ||
            person.id !== picked.who ||
            slot.at + service.slots <= picked.at ||
            picked.at + service.slots <= slot.at
        )
        .map(slot => ({ person, at: slot.at }))
    );
    // The last few of a day stay, and a long visit may cover all of them, so
    // it's one that leaves another time to pick.
    const spare = open.filter(one =>
      open.some(
        other =>
          other.person.id !== one.person.id ||
          Math.abs(other.at - one.at) >= service.slots
      )
    );
    if (open.length < 6 || !spare.length) return;
    const { person, at } = spare[Math.floor(next() * spare.length)];
    const added = book(
      { who: person.id, day, at, service },
      OTHERS[countRef.current % OTHERS.length]
    );
    if (!added) return;
    countRef.current += 1;
    setLatest({
      id: added.id,
      text: `Someone just took ${time(at)} ${relativeDay(day)} with ${person.first}.`,
    });
  }, []);
  useEffect(() => {
    if (tick > from && (tick - from) % 3 === 0 && countRef.current < MOST)
      take(tick);
  }, [tick, from, take]);
  return latest;
}
