import type { Flow } from './Waterline.tsx';
import { Valve } from './Valve.tsx';

/** One step's length of the pipe on a narrow page, where it runs down the side. */
export function Riser({ step, open, isWet }: Flow & { step: number }) {
  const isOpen = step < open;
  const fill =
    !isWet || step > open ? 'is-dry' : isOpen ? 'is-full' : 'is-held';
  return (
    <div className="riser" aria-hidden="true">
      <div className="riser-pipe">
        <div className={`riser-water ${fill}`} />
      </div>
      <svg viewBox="-24 -24 48 48">
        <Valve isOpen={isOpen} />
      </svg>
    </div>
  );
}
