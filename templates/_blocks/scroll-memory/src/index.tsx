import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { ScrollRestoration, useLocation, type Location } from 'react-router';
import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';

/**
 * The plain link to a section, such as `<a href="#main">`, the visitor is
 * following: the section, and where the page was when they pressed it.
 */
let following: { hash: string; from: number } | null = null;

/** Whether the address is now the one the pressed link goes to. */
const arrived = () => following?.hash === window.location.hash;

function onClick(event: MouseEvent) {
  following = null;
  const link = event.target instanceof Element && event.target.closest('a');
  // The router's own links have called preventDefault by now.
  if (!link || !link.hash || event.defaultPrevented) return;
  const elsewhere =
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (link.target && link.target !== '_self') ||
    link.href.split('#')[0] !== window.location.href.split('#')[0];
  if (!elsewhere) following = { hash: link.hash, from: window.scrollY };
}

// Firefox and Safari go to the section before the router hears of it, and it
// would keep the section's place as the one the visitor left.
function beforeRouter() {
  if (following && arrived())
    window.scrollTo({ top: following.from, behavior: 'instant' });
}

function goToSection(hash: string) {
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Not an encoded name, so it's the id as it stands.
  }
  const section = document.getElementById(id);
  if (section) section.scrollIntoView();
  else if (id === 'top') window.scrollTo(0, 0);
}

function afterRouter() {
  // The router asks the browser not to restore places itself, but Safari
  // forgets that for an entry a plain link made.
  window.history.scrollRestoration = 'manual';
  // The router does nothing for a second link to the address on show.
  if (following && arrived()) goToSection(following.hash);
  following = null;
}

// Whether the browser is opening the page afresh, not on a reload, Back or
// Forward. The router asks for its place before it's on show.
let opening = performance
  .getEntriesByType('navigation')
  .some(entry => (entry as PerformanceNavigationTiming).type === 'navigate');

let unused = 0;

/** A page's own name. */
function nameOf({ key, pathname, search, hash }: Location) {
  // The router gives the page a tab opened at, and each one a plain link to a
  // section reached, the same key, so those go by their address.
  return key === 'default' ? pathname + search + hash : key;
}

/** The name the place a page opens at is looked up under. */
function placeOf(location: Location) {
  // A name with no place, so the router goes to the section or the top, even
  // of a page the visitor has been to.
  if (opening || (arrived() && location.hash === window.location.hash))
    return `none-${performance.timeOrigin}-${(unused += 1)}`;
  return nameOf(location);
}

/**
 * React Router's ScrollRestoration, for a site with links to sections. Render
 * it once, in the layout every page shares.
 */
export function ScrollMemory() {
  useEffect(() => {
    opening = false;
    window.addEventListener('click', onClick);
    // The router's own listener runs between these two.
    window.addEventListener('popstate', beforeRouter, true);
    window.addEventListener('popstate', afterRouter);
    window.addEventListener('pagehide', keepForReload);
    return () => {
      window.removeEventListener('click', onClick);
      window.removeEventListener('popstate', beforeRouter, true);
      window.removeEventListener('popstate', afterRouter);
      window.removeEventListener('pagehide', keepForReload);
    };
  }, []);
  return <ScrollRestoration getKey={placeOf} />;
}

const STORE = 'scroll-memory';

/** Where each page's own scrolling element was left, by the page's name. */
let panels: Record<string, number> | undefined;

function places() {
  if (!panels) {
    try {
      panels = JSON.parse(sessionStorage.getItem(STORE) ?? '{}');
    } catch {
      // No storage, so the places last until the page is loaded again.
    }
  }
  return (panels ??= {});
}

function keepForReload() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(places()));
  } catch {
    // As above.
  }
}

/** What tells the history entry the browser is on from another. */
const entryOnShow = () =>
  `${window.history.state?.key} ${window.location.href}`;

/** The element that scrolls: the one given, or the ScrollArea in a ChatThread. */
function scrollerIn(root: HTMLElement, viewport: string) {
  if (/auto|scroll/.test(getComputedStyle(root).overflowY)) return root;
  return root.querySelector(`.${CSS.escape(viewport)}`) ?? root;
}

/**
 * Keeps the place of a page that scrolls in an element of its own, not the
 * window, as ScrollMemory keeps the window's. Give the ref to that element, or
 * to a ChatThread, in a component drawn once its messages are there. One to a
 * page, in the page itself or a layout round it, on a site that renders
 * ScrollMemory.
 */
export function useScrollPlace<
  T extends HTMLElement = HTMLDivElement,
>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  const location = useLocation();
  // Its name in this app, which may put a prefix on every class.
  const viewport = usePrefixedClassNames('scroll-area-viewport');
  const shown = useRef<{ element: Element; pathname: string } | null>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const element = scrollerIn(ref.current, viewport);
    const place = places()[placeOf(location)];
    // Before this effect the page is where it opens: at its top, or at a
    // chat's end. An element that stays while the page in it changes keeps
    // the last one's place, so that starts again at the top, unless the link
    // was to a section, where the router has gone or is about to.
    if (place !== undefined)
      element.scrollTo({ top: place, behavior: 'instant' });
    else if (
      shown.current?.element === element &&
      shown.current.pathname !== location.pathname &&
      !location.hash
    )
      element.scrollTo({ top: 0, behavior: 'instant' });
    shown.current = { element, pathname: location.pathname };

    // Kept as it scrolls, since by the time the page goes, its content or the
    // browser going to a section may have moved it.
    const name = nameOf(location);
    const entry = entryOnShow();
    // Where a return to a kept place ended, which is short of it on a page
    // still waiting for its content. That place stays kept until the page is
    // scrolled from there.
    let landed = place === undefined ? undefined : element.scrollTop;
    const keep = () => {
      if (element.scrollTop === landed) return;
      landed = undefined;
      // Once the browser is on another entry, this page may still be up for a
      // moment, already scrolled to a section of the next.
      if (entryOnShow() === entry) places()[name] = element.scrollTop;
    };
    keep();
    element.addEventListener('scroll', keep, { passive: true });
    return () => element.removeEventListener('scroll', keep);
  }, [location, viewport]);
  return ref;
}
