import { useEffect, useRef, useState } from 'react';
import { Button, Dialog } from '@allxsmith/bestax-bulma';
import { byCasey, isLocked, useHome } from '../home';

const HOLD = 900;

/**
 * Unlocks the front door once it's been held down. A short press, or the
 * keyboard, asks first instead, since not everybody can hold one.
 */
export function HoldToUnlock() {
  const { home, run } = useHome();
  const [isHeld, setIsHeld] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const timerRef = useRef(0);
  const wasLongRef = useRef(false);
  const isShut = isLocked(home);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const turn = (locked: boolean) =>
    void run(
      [{ deviceId: 'front-lock', set: { locked } }],
      byCasey('door', `Front door ${locked ? 'locked' : 'unlocked'}`)
    );
  const letGo = () => {
    clearTimeout(timerRef.current);
    setIsHeld(false);
  };

  return (
    <>
      <Button
        isFullwidth
        className={`hold${isHeld ? ' is-held' : ''}`}
        onPointerDown={event => {
          wasLongRef.current = false;
          if (!isShut || event.button) return;
          setIsHeld(true);
          timerRef.current = window.setTimeout(() => {
            wasLongRef.current = true;
            letGo();
            turn(false);
          }, HOLD);
        }}
        onPointerUp={letGo}
        onPointerLeave={letGo}
        onPointerCancel={letGo}
        // A long press is a phone's way to a menu too.
        onContextMenu={event => event.preventDefault()}
        onClick={event => {
          // Letting go after a hold is a click too, unless it's off the button.
          // A key's click has no detail, so it's always a press of its own.
          const isHoldsEnd = wasLongRef.current && event.detail > 0;
          wasLongRef.current = false;
          if (isHoldsEnd) return;
          if (isShut) setIsAsking(true);
          else turn(true);
        }}
      >
        {isShut ? 'Hold to unlock' : 'Lock it'}
      </Button>
      <Dialog
        portal
        isOpen={isAsking}
        title="Unlock the front door?"
        message="It locks itself again once it’s been shut for a minute."
        confirmText="Unlock"
        cancelText="Leave it locked"
        focusCancel
        onConfirm={() => {
          setIsAsking(false);
          turn(false);
        }}
        onCancel={() => setIsAsking(false)}
      />
    </>
  );
}
