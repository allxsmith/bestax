import { Suspense, useEffect, useRef, useState } from 'react';
import ErrorBoundary from '@docusaurus/ErrorBoundary';
import styles from './styles.module.css';

/**
 * Holds a homepage showcase's place until it comes within `rootMargin` of the
 * viewport, then renders `children`: a `React.lazy` component, whose chunk
 * only starts loading then. So a heavy showcase, such as the charts with
 * Recharts, costs the first paint nothing. Give the slot a `className` with a
 * `min-height` near the showcase's own, so the page doesn't jump as it fills.
 *
 * It renders nothing on the server or in the first render in the browser, so
 * hydration matches, and it stays mounted once it has mounted. A chunk that
 * fails to load, such as one a newer deploy has replaced, leaves a line in the
 * slot that says so, rather than the page's error screen.
 */
export default function MountWhenNear({
  className,
  rootMargin = '400px',
  children,
}) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near) return undefined;
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {near && (
        <ErrorBoundary
          fallback={() => (
            <p className={styles.failed}>
              This demo didn&rsquo;t load. Reload the page to try again.
            </p>
          )}
        >
          <Suspense fallback={null}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
