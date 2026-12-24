import { useEffect } from 'react';
import { SHOW } from '../content';

/** Names the browser tab after one episode, or a page that isn't there. */
export function useTitle(title: string | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} - ${SHOW.name}`;
  }, [title]);
}
