import {
  createContext as createRouterContext,
  data,
  redirect,
  useRouteLoaderData,
  type MiddlewareFunction,
} from 'react-router';
import { authApi, type Role, type SessionInfo } from './api/auth.ts';
import { authConfig } from './config.ts';

// Who is signed in, asked once per navigation by the root route's middleware
// and read by every guard and loader below it. Middleware runs on the first
// load as well as on client navigations, so the guards hold on a reload.
export const sessionContext = createRouterContext<SessionInfo | null>(null);

export const loadSession: MiddlewareFunction = async ({ context }) => {
  context.set(sessionContext, await authApi.session());
};

// The root route's loader hands the session to the pages, which read it
// with useSession.
export const ROOT_ROUTE_ID = 'root';

export function useSession() {
  return (useRouteLoaderData(ROOT_ROUTE_ID) as SessionInfo | null) ?? null;
}

// Only a path inside this app, so ?next= can't send anyone elsewhere. The
// value is read the way a browser reads an address, which drops tabs and
// line breaks, takes a backslash for a slash and folds "." and ".."
// segments, so a tab or a backslash can't disguise another site as a path.
// What comes back is a path on this origin that doesn't start with two
// slashes, which a router reads as another site's address, and which a
// "." segment followed by two slashes folds to.
export function safeNext(value: string | null | undefined) {
  if (!value?.startsWith('/')) return authConfig.signedInPath;
  const url = new URL(value, location.origin);
  const path = url.pathname + url.search + url.hash;
  return url.origin === location.origin && !path.startsWith('//')
    ? path
    : authConfig.signedInPath;
}

// Where a sign-out goes: the sign-in page, which comes back to `next`
// afterwards when there is one, and says the session went idle when it did.
export function signedOutUrl(next: string, timedOut: boolean) {
  const query = new URLSearchParams();
  if (timedOut) query.set('timedout', '1');
  if (next) query.set('next', next);
  const search = String(query);
  return search ? `/sign-in?${search}` : '/sign-in';
}

// The sign-in address that comes back to `url` afterwards.
export function signInUrl(url: URL) {
  const next = encodeURIComponent(url.pathname + url.search);
  return `/sign-in?next=${next}`;
}

// Guards the signed-in routes. Middleware runs before any loader below it,
// so no protected loader starts for a visitor who is signed out.
export const requireSignedIn: MiddlewareFunction = async ({ url, context }) => {
  if (!context.get(sessionContext)) throw redirect(signInUrl(url));
};

// The sign-in and sign-up pages send a visitor who is already signed in on
// to the app.
export const requireSignedOut: MiddlewareFunction = async ({ context }) => {
  if (context.get(sessionContext)) throw redirect(authConfig.signedInPath);
};

// Pages for some roles only. Anyone else gets the 403 page; a signed-out
// visitor is sent to sign in first.
export function requireRole(...roles: Role[]): MiddlewareFunction {
  return async ({ url, context }) => {
    const session = context.get(sessionContext);
    if (!session) throw redirect(signInUrl(url));
    // The error carries who is signed in: a failed middleware runs no
    // loader, so the 403 page has no session to read otherwise.
    if (!roles.includes(session.user.role)) {
      throw data({ email: session.user.email }, { status: 403 });
    }
  };
}
