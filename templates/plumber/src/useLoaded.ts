import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * What `load` gives, read when the page opens and again on `reload`, whose
 * promise gives what it read, or nothing when that
 * failed. `load` has to keep its identity
 * between renders. A reading that a later one has overtaken is dropped.
 */
export function useLoaded<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{
    value?: T;
    hasFailed: boolean;
    /** How many readings have failed so far, so each can be told. */
    failures: number;
  }>({ hasFailed: false, failures: 0 });
  const latestRef = useRef(0);
  const reload = useCallback(() => {
    const mine = ++latestRef.current;
    return load().then(
      value => {
        if (mine === latestRef.current)
          setState(({ failures }) => ({ value, hasFailed: false, failures }));
        return value;
      },
      () => {
        if (mine === latestRef.current)
          setState(before => ({
            ...before,
            hasFailed: true,
            failures: before.failures + 1,
          }));
      }
    );
  }, [load]);
  /** Shows a value the page has been given some other way. */
  const put = useCallback((value: T) => {
    latestRef.current += 1;
    setState(({ failures }) => ({ value, hasFailed: false, failures }));
  }, []);
  useEffect(() => {
    void reload();
    return () => {
      latestRef.current += 1;
    };
  }, [reload]);
  return { ...state, reload, put };
}
