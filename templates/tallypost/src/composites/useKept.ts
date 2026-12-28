import { useLocation } from 'react-router';
import { useNarrow } from './media';

/**
 * Adds the message being written to a link, so it stays open from one page to
 * the next. On a phone it is the page, so a link leaves it, and so does a link
 * to that very draft, `shown`, which opens in the page instead.
 */
export function useKept() {
  const { search } = useLocation();
  const isNarrow = useNarrow();
  const composing = new URLSearchParams(search).get('compose');
  return (to: string, shown?: string) =>
    composing && !isNarrow && composing !== shown
      ? `${to}${to.includes('?') ? '&' : '?'}compose=${composing}`
      : to;
}
