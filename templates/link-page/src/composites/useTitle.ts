import { useEffect } from 'react';
import { BAND } from '../content';

/** Names the browser tab after the page, or after the band on the home page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} - ${BAND.name}` : BAND.name;
  }, [title]);
}
