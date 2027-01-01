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
  Group,
  Hero,
  Icon,
  Loader,
  Tag,
} from '@allxsmith/bestax-bulma';
import { ApiError } from '../api/client.ts';
import { AuthLayout } from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';
import { useSession } from '../session.ts';

// The 401, 403 and 404 pages, each a route of its own so the page viewer
// can open it, and the root route's error boundary, which shows the one an
// error calls for.

// The status as a tag beside the page's action. The heading says it in
// words, so the tag is a quiet second label.
function ErrorCode({ code }: { code: number }) {
  return <Tag isRounded>Error {code}</Tag>;
}

export function NotFound() {
  return (
    <AuthLayout
      icon="magnifying-glass"
      title="Page not found"
      intro="There's no page at this address. It may have moved, or the link may be mistyped."
    >
      <Group gap="3" alignItems="center">
        <Button as={Link} to="/" color="primary">
          <Icon name="house" />
          <span>Go to the home page</span>
        </Button>
        <ErrorCode code={404} />
      </Group>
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
    <AuthLayout
      icon="right-to-bracket"
      tone="warning"
      title="Sign in to continue"
      intro="This page is for signed-in members. Your session may have ended, so sign in again and you'll come straight back."
    >
      <Group gap="3" alignItems="center">
        <Button as={Link} to={`/sign-in${next}`} color="primary">
          <Icon name="right-to-bracket" />
          <span>Sign in</span>
        </Button>
        <ErrorCode code={401} />
      </Group>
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
    <AuthLayout
      icon="shield-halved"
      tone="warning"
      title="You don't have access to this page"
      intro={
        email
          ? authConfig.personalAccounts
            ? `You're signed in as ${email}, and this page isn't open to that account.`
            : `You're signed in as ${email}, whose role doesn't open this page. Ask an owner of the workspace for access.`
          : 'Your account does not open this page.'
      }
    >
      <Group gap="3" alignItems="center">
        <Button as={Link} to={authConfig.signedInPath} color="primary">
          <Icon name="arrow-left" />
          <span>Back to the app</span>
        </Button>
        <ErrorCode code={403} />
      </Group>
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
    <AuthLayout
      icon="triangle-exclamation"
      tone="danger"
      title="Something went wrong"
      intro={
        error instanceof Error ? error.message : 'The page could not be shown.'
      }
    >
      <Buttons>
        <Button color="primary" onClick={() => location.reload()}>
          <Icon name="rotate-right" />
          <span>Try again</span>
        </Button>
        <Button as={Link} to="/">
          <Icon name="house" />
          <span>Go to the home page</span>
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
        <Center flexGrow="1">
          <Loader aria-label="Loading" />
        </Center>
      </Hero.Body>
    </Hero>
  );
}
