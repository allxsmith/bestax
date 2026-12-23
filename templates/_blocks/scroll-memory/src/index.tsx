import { useEffect } from 'react';
import { ScrollRestoration, type Location } from 'react-router';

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

/** The name a page's place is kept under. */
function placeOf({ key, pathname, search, hash }: Location) {
  // A name with no place, so the router goes to the section or the top, even
  // of a page the visitor has been to.
  if (opening || (arrived() && hash === window.location.hash))
    return `none-${performance.timeOrigin}-${(unused += 1)}`;
  // The router gives the page a tab opened at, and each one a plain link to a
  // section reached, the same key, so those go by their address.
  return key === 'default' ? pathname + search + hash : key;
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
    return () => {
      window.removeEventListener('click', onClick);
      window.removeEventListener('popstate', beforeRouter, true);
      window.removeEventListener('popstate', afterRouter);
    };
  }, []);
  return <ScrollRestoration getKey={placeOf} />;
}
