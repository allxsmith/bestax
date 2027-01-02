import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createBrowserStore } from '../blocks/saved-items/store';
import { PAPER } from '../data/paper';
import { BRIDGE } from '../data/stories';

const PHONE = '(max-width: 768px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Whether the window is a phone's, where a chart writes fewer names. */
export const useIsPhone = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);

/** The browser tab takes the page's name. */
export function useTitle(name?: string) {
  useEffect(() => {
    document.title = name ? `${name} - ${PAPER}` : PAPER;
  }, [name]);
}

/** A line for a StatusRegion. Its id is new each time, so it's read again. */
export interface Said {
  id: string;
  text: string;
}

export const sayIt = (line: Said) => line.text;

/** Hands a StatusRegion `text` each time it changes, and nothing at first. */
export function useSaid(text: string): Said[] {
  const [said, setSaid] = useState<Said[]>([]);
  const lastRef = useRef(text);
  useEffect(() => {
    if (lastRef.current === text) return;
    lastRef.current = text;
    setSaid(before => [{ id: String(Number(before[0]?.id ?? 0) + 1), text }]);
  }, [text]);
  return said;
}

/** The stories this reader saved, by slug. The demo starts with three. */
export const savedStories = createBrowserStore('bell-saved', [
  'ropewalk-lane-limes',
  'the-ferryman-ties-up',
  BRIDGE,
]);

/** What this reader is told about: `breaking`, `harbor` or a writer's id. */
export const alerts = createBrowserStore('bell-alerts', [
  'breaking',
  'live',
  'nerys-ablewhite',
]);
