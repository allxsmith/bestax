import {
  Link,
  isRouteErrorResponse,
  useLocation,
  useRouteError,
} from 'react-router';
import {
  Button,
  Buttons,
  Center,
  Hero,
  Loader,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ApiError } from '../api/client.ts';
import { AuthLayout } from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';
import { useSession } from '../session.ts';

// The 401, 403 and 404 pages, each a route of its own so the page viewer
// can open it, and the root route's error boundary, which shows the one an
// error calls for.

// The status, large and quiet, above what it means. The heading says it in
// words, so a screen reader skips the number.
function ErrorCode({ code }: { code: number }) {
  return (
    <Title as="p" size="1" textColor="grey" mb="4" aria-hidden>
      {code}
    </Title>
  );
}

export function NotFound() {
  return (
    <AuthLayout title="Page not found">
      <ErrorCode code={404} />
      <Paragraph mb="4">
        There's no page at this address. It may have moved, or the link may be
        mistyped.
      </Paragraph>
      <Button as={Link} to="/" color="primary">
        Go to the home page
      </Button>
    </AuthLayout>
  );
}

export function Unauthorized() {
  const { pathname, search } = useLocation();
  // On the 401 page's own route there's nowhere to come back to.
  const next = pathname.startsWith('/errors/')
    ? ''
    : `?next=${encodeURIComponent(pathname + search)}`;
  return (
    <AuthLayout title="Sign in to continue">
      <ErrorCode code={401} />
      <Paragraph mb="4">
        This page is for signed-in members. Your session may have ended, so sign
        in again and you'll come straight back.
      </Paragraph>
      <Button as={Link} to={`/sign-in${next}`} color="primary">
        Sign in
      </Button>
    </AuthLayout>
  );
}

export function Forbidden() {
  const session = useSession();
  // requireRole's error names who is signed in; the 403 page's own route
  // has the session.
  const error = useRouteError();
  const email =
    (isRouteErrorResponse(error) &&
    typeof (error.data as { email?: unknown })?.email === 'string'
      ? (error.data as { email: string }).email
      : undefined) ?? session?.user.email;
  return (
    <AuthLayout title="You don't have access to this page">
      <ErrorCode code={403} />
      <Paragraph mb="4">
        {email
          ? `You're signed in as ${email}, whose role doesn't open this page. Ask an owner of the workspace for access.`
          : 'Your account does not open this page.'}
      </Paragraph>
      <Button as={Link} to={authConfig.signedInPath} color="primary">
        Back to the app
      </Button>
    </AuthLayout>
  );
}

function statusOf(error: unknown) {
  if (isRouteErrorResponse(error)) return error.status;
  if (error instanceof ApiError) return error.status;
  return 500;
}

export function RouteError() {
  const error = useRouteError();
  const status = statusOf(error);
  if (status === 404) return <NotFound />;
  if (status === 401) return <Unauthorized />;
  if (status === 403) return <Forbidden />;
  return (
    <AuthLayout title="Something went wrong">
      <Paragraph mb="4">
        {error instanceof Error
          ? error.message
          : 'The page could not be shown.'}
      </Paragraph>
      <Buttons>
        <Button color="primary" onClick={() => location.reload()}>
          Try again
        </Button>
        <Button as={Link} to="/">
          Go to the home page
        </Button>
      </Buttons>
    </AuthLayout>
  );
}

// Shown while the first navigation's middleware and loaders run.
export function Loading() {
  return (
    <Hero size="fullheight">
      <Hero.Body>
        <Center>
          <Loader aria-label="Loading" />
        </Center>
      </Hero.Body>
    </Hero>
  );
}
