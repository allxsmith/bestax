import { useEffect, useRef, useState } from 'react';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { focusIfLost } from '../blocks/lost-focus';
import { useWork } from '../work';

/** Ticks things off, and says so above the list with a way back. */
export function useDone() {
  const { send } = useWork();
  const [last, setLast] = useState<Thing>();
  const undoRef = useRef<HTMLButtonElement>(null);
  // The ticked row has gone, and its focus with it unless it went elsewhere.
  useEffect(() => focusIfLost(undoRef.current), [last]);
  const tick = async (thing: Thing) => {
    const went = await send(
      to => to.move([thing.n], { stage: 'done' }),
      `${thing.title} is done.`
    );
    if (went) setLast(thing);
  };
  const bar = last ? (
    <p className="done-bar">
      <Icon name="check" />
      <span>“{last.title}” is done</span>
      <Button
        isRounded
        size="small"
        ref={undoRef}
        onClick={async () => {
          const went = await send(
            to => to.move([last.n], { stage: last.stage, did: last.did }),
            `${last.title} isn’t done after all.`
          );
          if (!went) return;
          const { n } = last;
          setLast(undefined);
          // Its row is back, and takes the focus.
          requestAnimationFrame(() =>
            focusIfLost(
              document.querySelector<HTMLElement>(`main [data-thing="${n}"] a`)
            )
          );
        }}
      >
        Undo
      </Button>
    </p>
  ) : null;
  return { tick, bar };
}
