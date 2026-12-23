// The family's data, which the layout loaded, and the child a page is about.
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

/** Which child a page shows, kept in its address: Ollie, unless it says. */
export function useKid(): [kid: Kid, setKid: (kid: Kid) => void] {
  const [params, setParams] = useSearchParams();
  const asked = params.get('child');
  const kid = asked && Object.hasOwn(KIDS, asked) ? (asked as Kid) : 'ollie';
  return [
    kid,
    next =>
      setParams(
        now => {
          if (next === 'ollie') now.delete('child');
          else now.set('child', next);
          return now;
        },
        { replace: true, preventScrollReset: true }
      ),
  ];
}
