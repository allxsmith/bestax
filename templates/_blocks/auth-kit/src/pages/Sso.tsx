import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Hero,
  Icon,
  Input,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import {
  AccountRow,
  AuthLayout,
  BackLink,
  Callout,
  FormError,
} from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';
import { errorMessage } from '../errors.ts';
import { syncPasskeys } from '../passkeys.ts';
import { safeNext } from '../session.ts';

// Single sign-on: a work email finds the organization's identity provider,
// which sends the visitor back to /sso/callback with a code.

export async function ssoStartAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const next = new URL(request.url).searchParams.get('next');
  try {
    const { redirect: to } = await authApi.startSso(
      String(form.get('email') ?? ''),
      next
    );
    // A real provider is another site; the demo's is a page of this app.
    if (/^https?:/.test(to)) {
      location.assign(to);
      return null;
    }
    return redirect(to);
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function SsoStart() {
  const result = useActionData<typeof ssoStartAction>();
  const busy = useNavigation().state === 'submitting';
  return (
    <AuthLayout
      icon="building"
      title="Continue with single sign-on"
      intro="Enter your work email and we'll send you to your organization to sign in."
      footer={<BackLink to="/sign-in">Back to sign in</BackLink>}
    >
      <FormError error={result?.error} />
      <Form method="post">
        <Input
          label="Work email"
          name="email"
          type="email"
          iconLeftName="building"
          autoComplete="email"
          required
          message="In the demo, try sam.ortega@ashgrove.example."
        />
        <Button type="submit" color="primary" isFullwidth isLoading={busy}>
          <span>Continue</span>
          <Icon name="arrow-right" />
        </Button>
      </Form>
    </AuthLayout>
  );
}

// The demo's identity provider. A real app never shows this page: the
// provider is the organization's own site.
export async function ssoAuthorizeLoader({ request }: LoaderFunctionArgs) {
  const state = new URL(request.url).searchParams.get('state') ?? '';
  try {
    return { state, request: await demoApi.ssoRequest(state) };
  } catch (error) {
    return { state, error: errorMessage(error) };
  }
}

export async function ssoAuthorizeAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    const { redirect: to } = await demoApi.approveSso(
      String(form.get('state') ?? '')
    );
    return redirect(to);
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function SsoAuthorize() {
  const data = useLoaderData<typeof ssoAuthorizeLoader>();
  const result = useActionData<typeof ssoAuthorizeAction>();
  const busy = useNavigation().state === 'submitting';
  const sso = 'request' in data ? data.request : null;
  // A page of its own, not the app's frame: it stands in for another site.
  return (
    <Hero size="fullheight" bgColor="scheme-main-bis">
      <Hero.Body>
        <Container>
          <Columns isCentered>
            <Column sizeTablet="7" sizeDesktop="5" sizeWidescreen="4">
              <Box p="5">
                <Callout
                  icon="triangle-exclamation"
                  tone="warning"
                  title="Demo identity provider"
                  mb="5"
                >
                  This page stands in for an organization's sign-in, as part of
                  the demo. A real app sends you to theirs.
                </Callout>
                {sso && (
                  <Flex justifyContent="center" mb="3">
                    <Avatar
                      name={sso.organization}
                      shape="rounded"
                      size="64x64"
                      color="success"
                      aria-hidden
                    />
                  </Flex>
                )}
                <Title as="h1" textSize="5" textAlign="centered" mb="2">
                  {sso ? `Sign in to ${sso.organization}` : 'Single sign-on'}
                </Title>
                <FormError
                  error={'error' in data ? data.error : result?.error}
                />
                {sso ? (
                  <Form method="post">
                    <Paragraph textAlign="centered" textColor="grey" mb="4">
                      Continue to <Strong>{authConfig.appName}</Strong> as
                    </Paragraph>
                    <AccountRow
                      name={sso.name ?? undefined}
                      email={sso.email}
                    />
                    <input type="hidden" name="state" value={data.state} />
                    <Button
                      type="submit"
                      color="primary"
                      isFullwidth
                      isLoading={busy}
                    >
                      <span>Continue</span>
                      <Icon name="arrow-right" />
                    </Button>
                  </Form>
                ) : (
                  !('error' in data) && (
                    <Paragraph textAlign="centered">
                      Single sign-on goes to your organization's identity
                      provider.
                    </Paragraph>
                  )
                )}
                <Button
                  as={Link}
                  to="/sign-in"
                  color="ghost"
                  isFullwidth
                  mt="2"
                >
                  Cancel
                </Button>
              </Box>
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

// Back from the provider: the code signs the visitor in, and they land
// where they started.
export async function ssoCallbackLoader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams;
  try {
    const result = await authApi.finishSso(
      params.get('code') ?? '',
      params.get('state') ?? ''
    );
    syncPasskeys(result.passkeys);
    return redirect(safeNext(result.next));
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function SsoCallback() {
  const { error } = useLoaderData<typeof ssoCallbackLoader>();
  return (
    <AuthLayout
      icon="building-circle-xmark"
      tone="danger"
      title="Single sign-on didn't finish"
      footer={<Link to="/sign-in/sso">Try again</Link>}
    >
      <FormError error={error} />
    </AuthLayout>
  );
}
