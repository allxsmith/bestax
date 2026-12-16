import { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  CopyButton,
  Dialog,
  Flex,
  Group,
  Icon,
  Media,
  Notification,
  Paragraph,
  Span,
  Stack,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { demoApi, type DemoAccount } from './demo.ts';
import type { Demo } from './useDemo.ts';

// One detail of an account, to copy into a form.
function Detail({
  icon,
  label,
  value,
  code = false,
}: {
  icon: string;
  label: string;
  value: string;
  code?: boolean;
}) {
  return (
    <Flex alignItems="center" justifyContent="space-between" gap="2">
      <Group gap="2" alignItems="center">
        <Icon name={icon} textColor="grey" />
        <Span fontFamily={code ? 'code' : undefined}>{value}</Span>
      </Group>
      <CopyButton
        value={value}
        showLabel={false}
        size="small"
        labels={{ copy: `Copy the ${label.toLowerCase()}` }}
      />
    </Flex>
  );
}

function AccountCard({
  account,
  signedIn,
  busy,
  waiting,
  onSignIn,
  onSignOut,
}: {
  account: DemoAccount;
  signedIn: boolean;
  busy: boolean;
  // Another change is running, so this card's button waits for it.
  waiting: boolean;
  onSignIn(): void;
  onSignOut(): void;
}) {
  const first = account.name.split(' ')[0];
  return (
    <Box data-testid="viewer-account">
      <Media>
        <Media.Left>
          <Avatar
            name={account.name}
            size="48x48"
            color="primary"
            aria-hidden
          />
        </Media.Left>
        <Media.Content>
          <Group gap="2" alignItems="center">
            <Strong>{account.name}</Strong>
            <Tag isRounded color="primary" isLight>
              <Icon name="user" variant="regular" size="small" />
              <Span>{account.role}</Span>
            </Tag>
            {signedIn && (
              <Tag isRounded color="success" isLight>
                <Icon name="check" size="small" />
                <Span>Signed in</Span>
              </Tag>
            )}
          </Group>
          <Paragraph textSize="7" textColor="grey">
            {account.about}
          </Paragraph>
        </Media.Content>
      </Media>
      <Box hasShadow={false} bgColor="scheme-main-bis" px="3" py="2" my="3">
        <Detail icon="envelope" label="Email" value={account.email} />
        {account.password ? (
          <Detail icon="key" label="Password" value={account.password} code />
        ) : (
          <Group gap="2" alignItems="center" data-testid="viewer-password-gone">
            <Icon name="key" textColor="grey" />
            <Span textSize="7" textColor="grey">
              Its password changed in this demo. A reset puts it back.
            </Span>
          </Group>
        )}
        {account.recoveryCode && (
          <Detail
            icon="life-ring"
            label="Recovery code"
            value={account.recoveryCode}
            code
          />
        )}
      </Box>
      {signedIn ? (
        <Button
          isFullwidth
          isLoading={busy}
          isDisabled={waiting}
          onClick={onSignOut}
        >
          <Icon name="right-from-bracket" />
          <span>Sign out</span>
        </Button>
      ) : (
        <Button
          isFullwidth
          color="primary"
          isLoading={busy}
          isDisabled={waiting}
          onClick={onSignIn}
        >
          <Icon name="right-to-bracket" />
          <span>Sign in as {first}</span>
        </Button>
      )}
    </Box>
  );
}

export function AccountsTab({
  demo,
  onChange,
}: {
  demo: Demo;
  // After a sign-in, a sign-out or a reset, so the page and the viewer read
  // the session again.
  onChange(): void;
}) {
  const [busy, setBusy] = useState<string>();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();

  // One change at a time: while one runs, the other buttons wait.
  async function run(key: string, action: () => Promise<void>) {
    if (busy) return;
    setBusy(key);
    setError(undefined);
    try {
      await action();
      onChange();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <Stack gap="4" data-testid="accounts">
      <Paragraph textColor="grey">
        Invented people to try the demo with. Sign in as one in a click, or copy
        their details into the form.
      </Paragraph>
      {error && (
        <Notification color="danger" isLight role="alert" mb="0">
          {error}
        </Notification>
      )}
      {demo.accounts.map(account => (
        <AccountCard
          key={account.email}
          account={account}
          signedIn={demo.user?.email === account.email}
          busy={busy === account.email}
          waiting={busy !== undefined && busy !== account.email}
          onSignIn={() =>
            void run(account.email, () => demoApi.signInAs(account.email))
          }
          onSignOut={() => void run(account.email, demoApi.signOut)}
        />
      ))}
      <Box hasShadow={false} bgColor="danger" backgroundColorShade="soft">
        <Group gap="2" alignItems="center" textColor="danger" mb="1">
          <Icon name="rotate-left" />
          <Strong textColor="danger" colorShade="bold">
            Start over
          </Strong>
        </Group>
        <Paragraph textSize="7" textColor="grey" mb="3">
          Clears every account you made, with its passkeys, sessions and
          messages, and puts the demo accounts back.
        </Paragraph>
        <Button
          color="danger"
          isOutlined
          size="small"
          isLoading={busy === 'reset'}
          isDisabled={busy !== undefined && busy !== 'reset'}
          onClick={() => setAsking(true)}
        >
          <Icon name="rotate-left" />
          <span>Reset the demo</span>
        </Button>
      </Box>
      <Dialog
        isOpen={asking}
        type="danger"
        title="Reset the demo?"
        message={
          <>
            <Paragraph mb="2">
              This signs you out and clears every account you made, with its
              passkeys, sessions and messages. The demo accounts come back as
              new.
            </Paragraph>
            <Paragraph>
              Passkeys saved in your browser stay there. Signing in with one
              afterwards says it’s unknown, and the browser forgets it.
            </Paragraph>
          </>
        }
        confirmText="Reset the demo"
        onConfirm={() => {
          setAsking(false);
          void run('reset', demoApi.reset);
        }}
        onCancel={() => setAsking(false)}
      />
    </Stack>
  );
}
