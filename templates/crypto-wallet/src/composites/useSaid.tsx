import { useState } from 'react';

/** A line that isn't seen and is read out, for a change a screen reader would miss. */
export function useSaid() {
  const [said, setSaid] = useState('');
  return {
    say: setSaid,
    line: (
      <p role="status" className="is-sr-only">
        {said}
      </p>
    ),
  };
}
