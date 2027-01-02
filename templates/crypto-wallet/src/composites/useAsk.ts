import { useState } from 'react';
import { usePurse } from '../purse.tsx';

/**
 * The request being looked at. It's held on to, so another site's can't take
 * its place while somebody decides.
 */
export function useAsk() {
  const { asks, isStale } = usePurse();
  const [held, setHeld] = useState<string | undefined>(asks[0]?.id);
  const [answered, setAnswered] = useState('');
  if (!held && asks[0]) setHeld(asks[0].id);
  const next = asks.find(({ id }) => id !== held);
  return {
    /** The one to decide on. Undefined once it's answered or gone. */
    ask: answered ? undefined : asks.find(({ id }) => id === held),
    /** What came of it, in words, when there is nothing to decide. */
    words:
      answered || (held ? 'The site has stopped asking' : 'No site is asking'),
    answered: Boolean(answered),
    /** Answered, and the purse still to be read without it. */
    isReading:
      Boolean(answered) && !isStale && asks.some(({ id }) => id === held),
    setAnswered,
    hasNext: Boolean(next),
    goNext: () => {
      setHeld(next?.id);
      setAnswered('');
    },
  };
}
