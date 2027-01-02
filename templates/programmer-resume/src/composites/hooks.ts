import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useOutletContext } from 'react-router';
import { RESUME } from '../data/resume';
import type { Pick } from '../data/pick';

/** What the layout hands to the view inside it. */
export interface Desk {
  pick: Pick;
  go: (change: Partial<Pick>) => void;
  say: (text: string) => void;
}
export const useDesk = () => useOutletContext<Desk>();

/** The word being looked for, which `Hit` marks wherever it turns up. */
export const FindContext = createContext('');
export const useFind = () => useContext(FindContext);

/** The browser tab takes the page's name, and so does a saved PDF. */
export function useTitle(name?: string) {
  useEffect(() => {
    document.title = name ? `${RESUME.name}, ${name}` : RESUME.name;
  }, [name]);
}

const NARROW = '(max-width: 768px)';
const subscribeNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
export const useIsNarrow = () =>
  useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches
  );

/** Whether one key is enough, kept between visits. */
const KEY = 'resume-single-keys';
const listeners = new Set<() => void>();
let hasKeys = true;
try {
  hasKeys = localStorage.getItem(KEY) !== 'off';
} catch {
  // Storage is blocked, so the choice lasts until the page reloads.
}
export function setHasKeys(next: boolean) {
  hasKeys = next;
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    // As above.
  }
  for (const listener of listeners) listener();
}
export const useHasKeys = () =>
  useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => hasKeys
  );

/** A line for a StatusRegion. Its id is new each time, so it's read again. */
export interface Announced {
  id: string;
  text: string;
}
export const announce = (line: Announced) => line.text;

/** What the page last said, and the way to say the next thing. */
export function useSay(): [Announced | undefined, (text: string) => void] {
  const [said, setSaid] = useState<Announced>();
  const countRef = useRef(0);
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(undefined), 4000);
    return () => clearTimeout(timer);
  }, [said]);
  return [said, text => setSaid({ id: String(++countRef.current), text })];
}
