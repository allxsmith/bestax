import { useState } from 'react';
import { StatusRegion, ToggleButton } from '@allxsmith/bestax-bulma';
import type { CallPerson } from './types';

export interface ReadOutProps {
  /** Everyone who can be in it. */
  people: CallPerson[];
  /** What was said so far, each line once it's over. */
  said: { id: string; who: string; text: string }[];
}

/**
 * The words read out for a screen reader that asks for them, from then on.
 * Keep it on the page for as long as the call is, whatever else of it shows:
 * taken away, it stops.
 */
export function ReadOut({ people, said }: ReadOutProps) {
  const [isRead, setIsRead] = useState(false);
  // What was said before they asked, which isn't read again.
  const [before, setBefore] = useState<Set<string>>(new Set());
  const nameOf = (id: string) =>
    people.find(person => person.id === id)?.first ?? id;
  return (
    <>
      <ToggleButton
        size="small"
        className="live-call-read-out"
        pressed={isRead}
        onPressedChange={next => {
          setBefore(new Set(said.map(({ id }) => id)));
          setIsRead(next);
        }}
      >
        Screen reader: read out what is said
      </ToggleButton>
      <StatusRegion
        items={isRead ? said.filter(({ id }) => !before.has(id)) : []}
        describe={({ who, text }) => `${nameOf(who)} said: ${text}`}
      />
    </>
  );
}
