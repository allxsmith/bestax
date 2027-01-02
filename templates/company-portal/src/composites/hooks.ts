import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigationType } from 'react-router';

export const COMPANY = 'Glazewick';

const NARROW = '(max-width: 1215px)';
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Whether the window is too narrow for the chart of who leads whom, which is a list then. */
export const useIsNarrow = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches);

/** The browser tab takes the page's name. */
export function useTitle(name?: string) {
  useEffect(() => {
    document.title = name ? `${name} - ${COMPANY}` : COMPANY;
  }, [name]);
}

/** A line for a StatusRegion. Its id is new each time, so it's read again. */
export interface Said {
  id: string;
  text: string;
}
export const sayIt = (line: Said) => line.text;

/** What the page last said out loud, and the way to say the next thing. */
export function useSay(): [Said[], (text: string) => void] {
  const [said, setSaid] = useState<Said[]>([]);
  const countRef = useRef(0);
  return [said, text => setSaid([{ id: String(++countRef.current), text }])];
}

/**
 * Goes to the part of the page a pick has changed, when it's out of sight:
 * in one column it's under the list it was picked from. Going back leaves the
 * page where it was.
 */
export function useBringUp(id: string, picked: string | null, isOn = true) {
  const how = useNavigationType();
  const lastRef = useRef(picked);
  useEffect(() => {
    if (lastRef.current === picked) return;
    lastRef.current = picked;
    const part = document.getElementById(id);
    if (!part || !isOn || how === 'POP') return;
    const { top } = part.getBoundingClientRect();
    if (top >= 0 && top < window.innerHeight * 0.6) return;
    part.focus({ preventScroll: true });
    part.scrollIntoView({ block: 'start' });
  }, [id, picked, isOn, how]);
}
