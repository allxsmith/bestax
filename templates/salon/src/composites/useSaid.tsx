import { useState } from 'react';
import { StatusRegion, Toast } from '@allxsmith/bestax-bulma';

type Said = { id: string; text: string; failed: boolean };
const textOf = (said: Said) => said.text;

/**
 * How a press went, on a page long enough that a line on it could be out of
 * sight: a toast, which is in view wherever the page is scrolled. The next
 * click puts it away, and one saying a thing didn't happen stays until then.
 * Render `said` from the start, so a screen reader knows its region before
 * there's anything in it.
 */
export function useSaid() {
  const [last, setLast] = useState<Said>();
  const say = (text: string, { failed = false } = {}) =>
    setLast(was => ({ id: String(Number(was?.id ?? 0) + 1), text, failed }));
  const said = (
    <>
      <StatusRegion items={last ? [last] : []} describe={textOf} />
      {last && (
        <Toast
          key={last.id}
          // The region above says it, and once is enough.
          role="group"
          aria-live="off"
          position="bottom-center"
          type={last.failed ? 'warning' : 'success'}
          message={last.text}
          duration={6000}
          indefinite={last.failed}
          pauseOnHover
        />
      )}
    </>
  );
  return { said, say };
}
