import { useEffect } from 'react';
import { SITE } from '../content';

/** Names the browser tab after one story, section or writer. */
export function useTitle(title: string | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} - ${SITE.name}`;
  }, [title]);
}
