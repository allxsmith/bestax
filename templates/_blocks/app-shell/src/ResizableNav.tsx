import { useState, useSyncExternalStore } from 'react';
import {
  AppFrame,
  useAppFrame,
  type AppFrameNavProps,
} from '@allxsmith/bestax-bulma';

/** The localStorage key a visitor's width for the nav column is kept under. */
export const NAV_WIDTH_KEY = 'app-shell-nav-width';

// In rems: the column starts at AppFrame's own width, and its least is the
// room a list of links and a foot with a button or two take.
const START_WIDTH = 16;
const MIN_WIDTH = 15;
// The most of the window the column can take.
const MAX_SHARE = 0.3;

function savedWidth(): number | undefined {
  try {
    const width = Number(localStorage.getItem(NAV_WIDTH_KEY));
    return Number.isFinite(width) && width > 0 ? width : undefined;
  } catch {
    // Blocked storage: the column starts at its own width.
    return undefined;
  }
}

function saveWidth(width: number) {
  try {
    localStorage.setItem(NAV_WIDTH_KEY, String(width));
  } catch {
    // Blocked storage keeps the width for this visit only.
  }
}

function onWindowResize(listener: () => void) {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
}

const remInPixels = () =>
  parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/**
 * AppFrame's nav column with a handle on its edge, which a drag or the arrow
 * keys move, up to a share of the window. AppFrame measures `maxWidth` only
 * in pixels or rems, so the share is worked out here, again each time the
 * window's size changes. The width the visitor picked is kept as it was, and
 * the column shows as much of it as fits, so it comes back with a wider
 * window.
 */
export function ResizableNav(props: AppFrameNavProps) {
  const frame = useAppFrame();
  const windowWidth = useSyncExternalStore(
    onWindowResize,
    () => window.innerWidth
  );
  const [picked, setPicked] = useState(savedWidth);

  const rem = remInPixels();
  const max = Math.floor(windowWidth * MAX_SHARE);
  const min = Math.min(MIN_WIDTH * rem, max);
  const width = Math.min(Math.max(picked ?? START_WIDTH * rem, min), max);

  return (
    <AppFrame.Nav
      {...props}
      resizable
      minWidth={min}
      maxWidth={max}
      // The drawer on a phone keeps its own width.
      width={frame?.isDrawer ? undefined : width}
      onWidthChange={next => {
        setPicked(next);
        saveWidth(next);
      }}
    />
  );
}
