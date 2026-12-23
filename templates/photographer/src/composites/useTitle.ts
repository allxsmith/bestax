import { useEffect } from 'react';
import { SITE } from '../content';

/** Names the browser tab after the page, or after the site alone on the home page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} - ${SITE.name}`
      : `${SITE.name}, landscape and night-sky photographs`;
  }, [title]);
}
