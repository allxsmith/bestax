import { useRef, useState } from 'react';
import { isAddress, type DraftFields } from '../api';
import { errorMessage } from '../blocks/auth-kit';
import type { Status } from '../data/seed';

/** What's wrong with a message, and with which part of it. */
export interface Problem {
  part: 'to' | 'cc' | 'text' | 'send';
  words: string;
}

export function checkMessage({ to, cc, text }: DraftFields): Problem | null {
  for (const [part, addresses] of [
    ['to', to],
    ['cc', cc],
  ] as const) {
    const bad = addresses.find(address => !isAddress(address));
    if (bad) return { part, words: `“${bad}” isn’t a whole address.` };
  }
  if (!to.length) return { part: 'to', words: 'Say who it goes to.' };
  if (!text.trim()) return { part: 'text', words: 'Write a few words first.' };
  return null;
}

/** Checks a message and sends it once, however often the button is pressed. */
export function useSender(send: (then?: Status) => Promise<string>) {
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isBusy, setBusy] = useState(false);
  // Known at once, where the state is only known once it's drawn.
  const isBusyRef = useRef(false);
  /** Returns the conversation it's in, or nothing when it didn't go. */
  const trySend = async (fields: DraftFields, then?: Status) => {
    if (isBusyRef.current) return undefined;
    const found = checkMessage(fields);
    setProblem(found);
    if (found) return undefined;
    isBusyRef.current = true;
    setBusy(true);
    try {
      return await send(then);
    } catch (error) {
      setProblem({ part: 'send', words: errorMessage(error) });
      return undefined;
    } finally {
      isBusyRef.current = false;
      setBusy(false);
    }
  };
  return { problem, setProblem, isBusy, trySend };
}
