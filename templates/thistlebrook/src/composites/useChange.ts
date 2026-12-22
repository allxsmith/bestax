// A change made from a page: it runs, the page's figures load again, and
// what went wrong, if anything did, is there to show.
import { useState } from 'react';
import { useRevalidator } from 'react-router';
import { errorMessage } from '../blocks/auth-kit';

export function useChange() {
  const { revalidate } = useRevalidator();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  /** Runs the change, and says whether it went through. */
  const run = async (change: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(undefined);
    try {
      await change();
      await revalidate();
      return true;
    } catch (thrown) {
      setError(errorMessage(thrown));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, clear: () => setError(undefined) };
}
