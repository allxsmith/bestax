// The family's data, which the layout loaded, and the child a page is about.
import { useEffect } from 'react';
import {
  useRevalidator,
  useRouteLoaderData,
  useSearchParams,
} from 'react-router';
import { useSession } from '../blocks/auth-kit';
import { KIDS, type Kid, type Portal } from '../data/seed';

export const PORTAL_ROUTE = 'portal';

export function usePortal() {
  const portal = useRouteLoaderData<Portal>(PORTAL_ROUTE);
  const { revalidate } = useRevalidator();
  const parent = useSession()?.user.name ?? 'You';
  if (!portal) throw new Error('usePortal belongs under the app’s layout.');
  return { ...portal, parent, refresh: revalidate };
}

const KEPT = 'thimbleberry-families:child';

const kidOf = (text: string | null): Kid | undefined =>
  text && Object.hasOwn(KIDS, text) ? (text as Kid) : undefined;

/** The child this tab showed last. A browser may refuse the storage. */
function lastKid() {
  try {
    return kidOf(sessionStorage.getItem(KEPT));
  } catch {
    return undefined;
  }
}

/**
 * Which child a page shows. Its address says, and one that doesn't shows the
 * child picked last, so the choice holds from page to page: Ollie to start.
 */
export function useKid(): [kid: Kid, setKid: (kid: Kid) => void] {
  const [params, setParams] = useSearchParams();
  const asked = kidOf(params.get('child'));
  const kid = asked ?? lastKid() ?? 'ollie';
  useEffect(() => {
    if (!asked) return;
    try {
      sessionStorage.setItem(KEPT, asked);
    } catch {
      // Without it, a page whose address names no child shows Ollie.
    }
  }, [asked]);
  return [
    kid,
    next =>
      setParams(
        now => {
          now.set('child', next);
          return now;
        },
        { replace: true, preventScrollReset: true }
      ),
  ];
}
