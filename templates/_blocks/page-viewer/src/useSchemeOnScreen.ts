import { useSyncExternalStore } from 'react';

const DARK = '(prefers-color-scheme: dark)';

function subscribe(listener: () => void) {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', listener);
  const watch = new MutationObserver(listener);
  watch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => {
    query.removeEventListener('change', listener);
    watch.disconnect();
  };
}

function onScreen() {
  const set = document.documentElement.getAttribute('data-theme');
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia(DARK).matches ? 'dark' : 'light';
}

// The scheme on screen, read from the page itself: Bulma's `data-theme` on
// <html>, or the system's without one. For a template that sets its scheme
// its own way, which the viewer only reads.
export function useSchemeOnScreen() {
  return useSyncExternalStore(subscribe, onScreen);
}
