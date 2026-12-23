import { useState, type ReactNode } from 'react';
import { Toast } from '@allxsmith/bestax-bulma';
import { marketApi } from '../api.ts';
import { useChange } from '../blocks/fintech-kit';
import { useSay } from './useSay.tsx';

const DONE = 'The demo is back as it started.';

/**
 * Puts the demo's account back as it was. Render `notice` where the button
 * that resets doesn't take it away: it says that it's done, or why not.
 */
export function useReset() {
  const { busy, error, run } = useChange();
  const [say, said] = useSay();
  const [done, setDone] = useState(false);
  const reset = async () => {
    setDone(false);
    if (!(await run(() => marketApi.reset()))) return;
    setDone(true);
    say(DONE);
  };
  const notice: ReactNode = (
    <>
      {said}
      {done && (
        <Toast
          // The region above says it: one that comes with its words may not be
          // read.
          role="group"
          aria-live="off"
          type="success"
          position="bottom-center"
          message={DONE}
          onClose={() => setDone(false)}
        />
      )}
      {error && (
        <Toast
          type="danger"
          position="bottom-center"
          duration={6000}
          message={`The demo wasn't reset. ${error}`}
        />
      )}
    </>
  );
  return { busy, reset, notice };
}
