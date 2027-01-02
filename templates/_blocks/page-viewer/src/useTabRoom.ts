import { useEffect, useState, type RefObject } from 'react';

// What the tab shows across, and what it takes a finger's press across where
// it can (page-viewer.css).
const SHOWS = 16;
const REACH = 24;

// The viewer's own parts, which the tab never makes room for.
const OWN = '[data-page-viewer-root], [data-page-viewer]';

// How far in from the screen's right edge the tab stands, in pixels, to keep
// clear of a pane's scrollbar at the height of `place`. The browser keeps the
// page's own scrollbar clear of what's fixed to the edge, but a template that
// scrolls inside a pane, as a chat does, has its scrollbar where the tab sits.
// 0 where there is none, or where the system draws it over the page and it
// takes no room.
function clearOfPanes(place: Element) {
  const { top, bottom } = place.getBoundingClientRect();
  const edge = document.documentElement.getBoundingClientRect().right;
  let clear = 0;
  for (const y of [top + 1, (top + bottom) / 2, bottom - 1]) {
    for (const x of [edge - 1, edge - REACH / 2, edge - REACH]) {
      for (const at of document.elementsFromPoint(x, y)) {
        if (
          !(at instanceof HTMLElement) ||
          at === document.documentElement ||
          at.closest(OWN)
        ) {
          continue;
        }
        const { borderRightWidth, overflowY, position } = getComputedStyle(at);
        const inner =
          at.getBoundingClientRect().right - parseFloat(borderRightWidth);
        // clientLeft counts a scrollbar on the left, where right-to-left text
        // has it, so this is the width of one on the right alone.
        const bar =
          at.offsetWidth -
          at.clientLeft -
          at.clientWidth -
          parseFloat(borderRightWidth);
        if (bar > 0 && /auto|scroll/.test(overflowY) && inner > edge - REACH) {
          clear = Math.max(clear, Math.round(edge - inner + bar));
          break;
        }
        // What's fixed, such as a dialog's backdrop, hides the panes under it.
        if (position === 'fixed') break;
      }
    }
  }
  return clear;
}

// What a finger presses. Not any role or tabindex: a page's main and its
// regions carry those, and they're under the tab all the time.
const ROLES =
  'button checkbox link menuitem menuitemcheckbox menuitemradio option radio slider switch tab treeitem';
const CONTROL = `a[href], button, input, select, textarea, label, summary, ${ROLES.split(
  ' '
)
  .map(role => `[role="${role}"]`)
  .join()}`;

// Whether one of the page's controls ends in the strip a finger's press takes
// beside what the tab shows. The control keeps all of itself there.
function controlBeside(place: Element, clear: number) {
  const { top, bottom } = place.getBoundingClientRect();
  const edge = document.documentElement.getBoundingClientRect().right - clear;
  for (let y = top; y <= bottom; y += 8) {
    for (const x of [edge - REACH + 0.5, edge - SHOWS - 0.5]) {
      const at = document
        .elementsFromPoint(x, y)
        .find(one => !one.closest(OWN));
      if (at?.closest(CONTROL)) return true;
    }
  }
  return false;
}

// How often it looks again while the page moves, in milliseconds.
const PAUSE = 100;

// How near the right edge the pointer has to be for its moves to count, in
// pixels.
const NEAR = 64;

// How far the tab stands off the edge, and how far across it takes a finger's
// press. Both hang on what's beside the tab, so this looks again when the page
// scrolls, changes or finishes moving, and as the pointer nears the edge.
export function useTabRoom(place: RefObject<Element | null>, settled: unknown) {
  const [clear, setClear] = useState(0);
  const [reach, setReach] = useState(SHOWS);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        if (!place.current) return;
        const room = clearOfPanes(place.current);
        setClear(room);
        setReach(controlBeside(place.current, room) ? SHOWS : REACH);
      }, PAUSE);
    };
    const nearing = (event: PointerEvent) => {
      if (event.clientX > window.innerWidth - NEAR) look();
    };
    look();
    window.addEventListener('resize', look);
    window.addEventListener('pointermove', nearing, { passive: true });
    window.addEventListener('scroll', look, { passive: true, capture: true });
    window.addEventListener('transitionend', look);
    const changes = new MutationObserver(look);
    changes.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['class', 'hidden', 'inert', 'open'],
    });
    return () => {
      changes.disconnect();
      clearTimeout(timer);
      window.removeEventListener('resize', look);
      window.removeEventListener('pointermove', nearing);
      window.removeEventListener('scroll', look, { capture: true });
      window.removeEventListener('transitionend', look);
    };
  }, [place, settled]);
  return { clear, reach };
}
