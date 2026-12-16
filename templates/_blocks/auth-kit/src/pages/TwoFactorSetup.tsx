import {
  Form,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Card,
  Code,
  Column,
  Columns,
  CopyButton,
  Flex,
  Group,
  Icon,
  Input,
  Paragraph,
  PinInput,
  Tag,
} from '@allxsmith/bestax-bulma';
import { accountApi } from '../api/account.ts';
import { ApiError } from '../api/client.ts';
import { Callout, FormError, FormNotice } from '../components/AuthLayout.tsx';
import { CardTitle, PageHeading } from '../components/PageHeading.tsx';
import { DemoAuthenticator } from '../components/DemoAuthenticator.tsx';
import { QrCode } from '../components/QrCode.tsx';
import { authConfig } from '../config.ts';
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
    // A setup the API no longer has (finished in another tab, say) goes,
    // so the page shows the account as it is, not a form that can't pass.
    const over = error instanceof ApiError && error.code === 'not_started';
    return { error: errorMessage(error), setup: over ? undefined : setup };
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
  const stateTag = (
    <Tag
      color={state.enabled ? 'success' : 'light'}
      isRounded
      data-testid="mfa-state"
    >
      {state.enabled ? 'On' : 'Off'}
    </Tag>
  );

  return (
    <>
      <PageHeading
        icon="shield-halved"
        title={
          <Group gap="3" alignItems="center">
            <span>Two-factor sign-in</span>
            {stateTag}
          </Group>
        }
      >
        A second step after a password or an emailed link. A passkey already
        counts as two.
      </PageHeading>
      <FormError
        error={result && 'error' in result ? result.error : undefined}
      />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />
      {codes ? (
        <Card
          header={<CardTitle icon="key">Save your recovery codes</CardTitle>}
        >
          <RecoveryCodes codes={codes} />
        </Card>
      ) : setup ? (
        <Card
          header={
            <CardTitle icon="mobile-screen">
              Set up your authenticator app
            </CardTitle>
          }
        >
          <Form method="post">
            <input type="hidden" name="secret" value={setup.secret} />
            <input type="hidden" name="uri" value={setup.uri} />
            <Columns isDesktop>
              <Column>
                <Group gap="2" alignItems="center" mb="3">
                  <Icon name="qrcode" textColor="primary" />
                  <Paragraph textWeight="semibold">
                    1. Scan this code with your authenticator app
                  </Paragraph>
                </Group>
                <Columns>
                  <Column isNarrow>
                    <Box
                      hasShadow={false}
                      p="0"
                      display="inline-flex"
                      overflow="clipped"
                    >
                      <QrCode
                        value={setup.uri}
                        label={`QR code to add ${authConfig.appName} to your authenticator app`}
                        data-testid="totp-qr"
                      />
                    </Box>
                  </Column>
                  <Column>
                    <Paragraph textColor="grey" mb="2">
                      Can't scan it? Add the account with this key instead.
                    </Paragraph>
                    <Box
                      hasShadow={false}
                      bgColor="scheme-main-bis"
                      p="3"
                      mb="2"
                    >
                      <Flex
                        justifyContent="space-between"
                        alignItems="center"
                        gap="2"
                      >
                        <Code textColor="inherit" data-testid="totp-secret">
                          {grouped(setup.secret)}
                        </Code>
                        <CopyButton value={setup.secret} showLabel={false} />
                      </Flex>
                    </Box>
                    <Paragraph textColor="grey" textSize="7">
                      On the phone with the app,{' '}
                      <a href={setup.uri}>open this link</a> to add it in one
                      step.
                    </Paragraph>
                  </Column>
                </Columns>
              </Column>
              <Column>
                <Paragraph textWeight="semibold" mb="2">
                  2. Enter the code it shows
                </Paragraph>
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
                  iconLeftName="phone"
                  autoComplete="tel"
                  message="We can text a code here if you don't have the app to hand."
                />
              </Column>
            </Columns>
            <Button
              type="submit"
              name="intent"
              value="confirm"
              color="primary"
              isLoading={intent === 'confirm'}
            >
              <Icon name="shield-halved" />
              <span>Turn on two-factor</span>
            </Button>
            <DemoAuthenticator />
          </Form>
        </Card>
      ) : state.enabled ? (
        <Card
          header={<CardTitle icon="mobile-screen">Authenticator app</CardTitle>}
        >
          <Form method="post">
            <Paragraph textColor="grey" mb="4">
              Signing in with a password or an emailed link asks for a code from
              your authenticator app
              {state.phoneHint ? `, or one texted to ${state.phoneHint}` : ''}.
              You have {state.recoveryCodesLeft} unused recovery{' '}
              {state.recoveryCodesLeft === 1 ? 'code' : 'codes'}.
            </Paragraph>
            {state.recoveryCodesLeft <= 2 && (
              <Callout
                icon="triangle-exclamation"
                tone="warning"
                title={
                  state.recoveryCodesLeft === 0
                    ? 'No recovery codes left'
                    : 'Few recovery codes left'
                }
                mb="4"
              >
                Get new ones below, so you still have a way in if you lose your
                phone.
              </Callout>
            )}
            <Input
              label="Current code from your app, or a recovery code"
              name="code"
              iconLeftName="key"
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
                <Icon name="rotate-right" />
                <span>Get new recovery codes</span>
              </Button>
              <Button
                type="submit"
                name="intent"
                value="disable"
                color="danger"
                isLoading={intent === 'disable'}
              >
                <Icon name="power-off" />
                <span>Turn off two-factor</span>
              </Button>
            </Buttons>
            <DemoAuthenticator />
          </Form>
        </Card>
      ) : (
        <Card
          header={<CardTitle icon="mobile-screen">Authenticator app</CardTitle>}
        >
          <Form method="post">
            <Paragraph textColor="grey" mb="4">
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
              <Icon name="mobile-screen" />
              <span>Set up an authenticator app</span>
            </Button>
          </Form>
        </Card>
      )}
    </>
  );
}
