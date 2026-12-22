import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
  type SetStateAction,
} from 'react';

// What a page keeps for the visit: it outlives the page, so leaving a
// settings page and coming back finds it as it was left, and it is gone
// once the tab is loaded again. A real app loads and saves it through its
// API instead.
const VisitContext = createContext<Map<string, unknown> | null>(null);

/** Holds what pages keep for the visit. Key it by who is signed in. */
export function VisitProvider({ children }: { children: ReactNode }) {
  const [kept] = useState(() => new Map<string, unknown>());
  return <VisitContext.Provider value={kept}>{children}</VisitContext.Provider>;
}

/** State that a page gets back when it is opened again in the same visit. */
export function useVisitState<T>(key: string, initial: T) {
  const kept = useContext(VisitContext);
  const [value, setValue] = useState<T>(() =>
    kept?.has(key) ? (kept.get(key) as T) : initial
  );
  const set = useCallback(
    (next: SetStateAction<T>) =>
      setValue(now => {
        const value =
          typeof next === 'function' ? (next as (now: T) => T)(now) : next;
        kept?.set(key, value);
        return value;
      }),
    [kept, key]
  );
  return [value, set] as const;
}
