import { useEffect } from 'react';

/** The tab's title: what the page is on, then the app. */
export function PageTitle({ children }: { children: string }) {
  useEffect(() => {
    document.title = `${children} · Signalmere`;
  }, [children]);
  return null;
}
