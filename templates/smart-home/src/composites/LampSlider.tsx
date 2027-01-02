import { useState } from 'react';
import { Slider } from '@allxsmith/bestax-bulma';
import { lampsName, lampsReason, lampsTo, levelOf, useHome } from '../home';

/** A room's lamps on one wide slider, filled with their light. */
export function LampSlider({ roomId }: { roomId: string }) {
  const { home, run } = useHome();
  const level = levelOf(home, roomId);
  // Where the thumb is, while the lamps catch up with it.
  const [held, setHeld] = useState(level);
  const [seen, setSeen] = useState(level);
  if (seen !== level) {
    setSeen(level);
    setHeld(level);
  }
  return (
    <Slider
      className="lamp-slider"
      ariaLabel={lampsName(home, roomId)}
      getAriaValueText={value => (value ? `${value}%` : 'Off')}
      value={held}
      min={0}
      max={100}
      step={5}
      onChange={value => {
        setHeld(value);
        void run(
          lampsTo(home, roomId, value),
          lampsReason(home, roomId, value),
          { isQuiet: true }
        ).then(isDone => {
          if (!isDone) setHeld(level);
        });
      }}
    />
  );
}
