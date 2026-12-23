import { useEffect } from 'react';
import { SITE } from '../content';

/** Names the browser tab after the page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} - ${SITE.name}`
      : `${SITE.name} changelog - what’s new, improved and fixed`;
  }, [title]);
}
