import { useEffect } from 'react';
import { SITE } from '../content';

/** Names the browser tab after the page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} - ${SITE.name} Help`
      : `${SITE.name} Help - bags, bookings, refunds and flying with us`;
  }, [title]);
}
