import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Code,
  Container,
  CopyButton,
  Group,
  Input,
  OrderedList,
  Paragraph,
  PinInput,
  Section,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { accountApi } from '../api/account.ts';
import { FormError, FormNotice } from '../components/AuthLayout.tsx';
import { DemoAuthenticator } from '../components/DemoAuthenticator.tsx';
import { RecoveryCodes } from '../components/RecoveryCodes.tsx';
import { errorMessage } from '../errors.ts';

// Two-factor for the signed-in account: set up an authenticator app, with a
// backup phone, and keep the recovery codes; later, new codes or turning it
// off, each with a current code.

export async function twoFactorSetupLoader() {
  return accountApi.twoFactor();
}

type SetupResult =
  | { setup: { secret: string; uri: string } }
  | { recoveryCodes: string[]; notice: string }
  | { notice: string }
  | { error: string; setup?: { secret: string; uri: string } };

export async function twoFactorSetupAction({
  request,
}: ActionFunctionArgs): Promise<SetupResult> {
  const form = await request.formData();
  const code = String(form.get('code') ?? '');
  const setup = form.get('secret')
    ? { secret: String(form.get('secret')), uri: String(form.get('uri')) }
    : undefined;
  try {
    switch (form.get('intent')) {
      case 'start':
        return { setup: await accountApi.startTwoFactor() };
      case 'confirm': {
        const { recoveryCodes } = await accountApi.confirmTwoFactor(
          code,
          String(form.get('phone') ?? '')
        );
        return { recoveryCodes, notice: 'Two-factor is on.' };
      }
      case 'codes': {
        const { recoveryCodes } = await accountApi.newRecoveryCodes(code);
        return {
          recoveryCodes,
          notice:
            'Here are your new recovery codes. The old ones no longer work.',
        };
      }
      case 'disable':
        await accountApi.disableTwoFactor(code);
        return { notice: 'Two-factor is off.' };
      default:
        return { error: 'Unknown request.' };
    }
  } catch (error) {
    return { error: errorMessage(error), setup };
  }
}

// The secret in groups of four, easier to read and type.
const grouped = (secret: string) => secret.match(/.{1,4}/g)?.join(' ') ?? '';

export function TwoFactorSetup() {
  const state = useLoaderData<typeof twoFactorSetupLoader>();
  const result = useActionData<typeof twoFactorSetupAction>();
  const intent = useNavigation().formData?.get('intent');
  const setup = result && 'setup' in result ? result.setup : undefined;
  const codes =
    result && 'recoveryCodes' in result ? result.recoveryCodes : undefined;

  return (
    <Section>
      <Container>
        <Title as="h1">
          Two-factor sign-in{' '}
          <Tag
            color={state.enabled ? 'success' : 'light'}
            data-testid="mfa-state"
          >
            {state.enabled ? 'On' : 'Off'}
          </Tag>
        </Title>
        <Box>
          <FormError
            error={result && 'error' in result ? result.error : undefined}
          />
          <FormNotice
            notice={result && 'notice' in result ? result.notice : undefined}
          />
          {codes ? (
            <>
              <RecoveryCodes codes={codes} />
              <Paragraph mt="4">
                <Link to=".">I've saved them</Link>
              </Paragraph>
            </>
          ) : setup ? (
            <Form method="post">
              <input type="hidden" name="secret" value={setup.secret} />
              <input type="hidden" name="uri" value={setup.uri} />
              <OrderedList mb="4">
                <li>
                  In your authenticator app, add an account with this key:
                  <Group gap="2" mt="2">
                    <Code data-testid="totp-secret">
                      {grouped(setup.secret)}
                    </Code>
                    <CopyButton value={setup.secret} size="small" />
                  </Group>
                  <Paragraph mt="2">
                    On the phone with the app,{' '}
                    <a href={setup.uri}>open this link</a> to add it in one
                    step.
                  </Paragraph>
                </li>
                <li>Enter the six-digit code the app shows.</li>
              </OrderedList>
              <PinInput
                label="Code from the app"
                name="code"
                length={6}
                required
              />
              <Input
                label="Backup phone (optional)"
                name="phone"
                type="tel"
                autoComplete="tel"
                message="We can text a code here if you don't have the app to hand."
              />
              <Button
                type="submit"
                name="intent"
                value="confirm"
                color="primary"
                isLoading={intent === 'confirm'}
              >
                Turn on two-factor
              </Button>
              <DemoAuthenticator />
            </Form>
          ) : state.enabled ? (
            <Form method="post">
              <Paragraph mb="4">
                Signing in with a password or an emailed link asks for a code
                from your authenticator app
                {state.phoneHint ? `, or one texted to ${state.phoneHint}` : ''}
                . You have {state.recoveryCodesLeft} unused recovery codes.
              </Paragraph>
              <Input
                label="Current code from your app, or a recovery code"
                name="code"
                autoComplete="one-time-code"
                required
              />
              <Buttons>
                <Button
                  type="submit"
                  name="intent"
                  value="codes"
                  isLoading={intent === 'codes'}
                >
                  Get new recovery codes
                </Button>
                <Button
                  type="submit"
                  name="intent"
                  value="disable"
                  color="danger"
                  isOutlined
                  isLoading={intent === 'disable'}
                >
                  Turn off two-factor
                </Button>
              </Buttons>
              <DemoAuthenticator />
            </Form>
          ) : (
            <Form method="post">
              <Paragraph mb="4">
                Add a second step to signing in with a password or an emailed
                link: a code from an authenticator app on your phone. A passkey
                already counts as two, so it signs in without one.
              </Paragraph>
              <Button
                type="submit"
                name="intent"
                value="start"
                color="primary"
                isLoading={intent === 'start'}
              >
                Set up an authenticator app
              </Button>
            </Form>
          )}
        </Box>
      </Container>
    </Section>
  );
}
