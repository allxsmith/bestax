import { useEffect } from 'react';
import { SITE } from '../content';

/** Names the browser tab after the page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} - ${SITE.name} docs`
      : `${SITE.name} docs - background jobs for Node, Python and Go`;
  }, [title]);
}
