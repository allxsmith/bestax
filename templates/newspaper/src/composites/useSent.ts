import { useEffect, useRef } from 'react';

/**
 * Where the focus goes once a form is sent: the list of what to fix, or the
 * thanks that took the form's place. A frame later, since Safari doesn't
 * scroll to what was only just added.
 */
export function useSent(submitCount: number, isSent: boolean) {
  const problemsRef = useRef<HTMLDivElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (submitCount === 0) return;
    const frame = requestAnimationFrame(() =>
      (isSent ? thanksRef : problemsRef).current?.focus()
    );
    return () => cancelAnimationFrame(frame);
  }, [submitCount, isSent]);
  return { problemsRef, thanksRef };
}
