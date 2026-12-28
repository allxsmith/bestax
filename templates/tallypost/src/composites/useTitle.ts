import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { authConfig } from '../blocks/auth-kit';

/**
 * Names the browser's tab for what's on the page, such as a conversation's
 * subject, in place of the route's own title.
 */
export function useTitle(title: string | undefined) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (title) document.title = `${title} - ${authConfig.appName}`;
  }, [title, pathname]);
}
