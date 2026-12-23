import { useEffect } from 'react';
import { useLive } from '../blocks/live-data';

const KEY = 'vanecrest-paused';

/** Whether the visitor left the live numbers paused. */
export function wasPaused(): boolean {
  try {
    return localStorage.getItem(KEY) === 'yes';
  } catch {
    // Storage is blocked, so each load starts live.
    return false;
  }
}

/** Keeps the pause for the next load. */
export function KeepPaused() {
  const { paused } = useLive();
  useEffect(() => {
    try {
      if (paused) localStorage.setItem(KEY, 'yes');
      else localStorage.removeItem(KEY);
    } catch {
      // Storage is blocked, so the pause lasts until the page reloads.
    }
  }, [paused]);
  return null;
}
