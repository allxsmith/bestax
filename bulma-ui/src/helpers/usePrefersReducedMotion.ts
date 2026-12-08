import { useEffect, useState } from 'react';

/**
 * Whether the user has asked for reduced motion (`prefers-reduced-motion: reduce`), for motion that runs in script, where a stylesheet's media query can't reach it: a smooth scroll, a typing effect, an autoplaying carousel.
 *
 * It's `false` on the server and on the first render in the browser, so the
 * markup a server renders and the first render that hydrates it agree, and
 * it reads the preference in an effect straight after. It follows a change
 * the user makes while the page is open. Where the browser has no
 * `matchMedia`, it stays `false`.
 *
 * Motion that CSS draws, a transition or an animation, takes the media query
 * in the stylesheet instead, which applies from the first paint.
 *
 * @function
 * @returns {boolean} Whether the user has asked for reduced motion.
 *
 * @example
 * const reduceMotion = usePrefersReducedMotion();
 * end.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // An effect, so it only ever runs in the browser.
  useEffect(() => {
    if (!window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the live media query on mount
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
}
