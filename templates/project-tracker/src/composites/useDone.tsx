import { useEffect, useRef, useState } from 'react';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import type { Stage, Thing } from '../board';
import { focusIfLost } from '../blocks/lost-focus';
import { useWork } from '../work';

/** Ticks things off, and says so above the list with a way back. */
export function useDone() {
  const { send } = useWork();
  const [last, setLast] = useState<{ thing: Thing; was: Stage }>();
  const undoRef = useRef<HTMLButtonElement>(null);
  // The ticked row has gone, and its focus with it.
  useEffect(() => undoRef.current?.focus({ preventScroll: true }), [last]);
  const tick = async (thing: Thing) => {
    const went = await send(
      to => to.move([thing.n], { stage: 'done' }),
      `${thing.title} is done.`
    );
    if (went) setLast({ thing, was: thing.stage });
  };
  const bar = last ? (
    <p className="done-bar">
      <Icon name="check" />
      <span>“{last.thing.title}” is done</span>
      <Button
        isRounded
        size="small"
        ref={undoRef}
        onClick={async () => {
          const went = await send(
            to => to.move([last.thing.n], { stage: last.was }),
            `${last.thing.title} isn’t done after all.`
          );
          if (!went) return;
          const { n } = last.thing;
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
