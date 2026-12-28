import { useState } from 'react';
import {
  Box,
  Button,
  CopyButton,
  EmptyState,
  Flex,
  Group,
  Icon,
  Media,
  Notification,
  Paragraph,
  SegmentedControl,
  Span,
  Stack,
  Strong,
} from '@allxsmith/bestax-bulma';
import { demoApi, type DemoMessage } from './demo.ts';
import { browserPath } from './folder.ts';
import { ResetBox } from './ResetBox.tsx';

// How long ago, in words, as an inbox says it.
function ago(sentAt: number, now = Date.now()) {
  const minutes = Math.round((now - sentAt) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(sentAt).toLocaleDateString();
}

function Message({
  message,
  onOpen,
}: {
  message: DemoMessage;
  onOpen(path: string): void;
}) {
  const email = message.channel === 'email';
  return (
    <Box data-testid="viewer-message">
      <Media>
        <Media.Left>
          <Icon
            name={email ? 'envelope' : 'comment'}
            variant="regular"
            size="medium"
            bgColor="primary"
            backgroundColorShade="soft"
            textColor="primary"
            radius="rounded"
          />
        </Media.Left>
        <Media.Content>
          <Flex justifyContent="space-between" alignItems="flex-start" gap="2">
            <div>
              <Strong>{email ? message.subject : 'Text message'}</Strong>
              <Paragraph textSize="7" textColor="grey">
                To {message.to}
              </Paragraph>
            </div>
            <Span textSize="7" textColor="grey">
              {ago(message.sentAt)}
            </Span>
          </Flex>
        </Media.Content>
      </Media>
      <Paragraph textColor="grey" mt="2">
        {message.text}
      </Paragraph>
      {message.code && (
        <Box
          hasShadow={false}
          bgColor="scheme-main-bis"
          px="3"
          py="2"
          mt="3"
          mb="0"
        >
          <Flex justifyContent="space-between" alignItems="center">
            <Strong textSize="4" fontFamily="code" data-testid="viewer-code">
              {message.code}
            </Strong>
            <CopyButton
              value={message.code}
              showLabel={false}
              labels={{ copy: 'Copy the code' }}
            />
          </Flex>
        </Box>
      )}
      {message.link && (
        <Group gap="2" mt="3">
          <Button
            as="a"
            href={browserPath(message.link)}
            color="primary"
            size="small"
            onClick={event => {
              event.preventDefault();
              onOpen(message.link!);
            }}
            data-testid="viewer-link"
          >
            <Icon name="arrow-up-right-from-square" />
            <span>Open the link</span>
          </Button>
          <CopyButton
            value={
              new URL(browserPath(message.link), window.location.href).href
            }
            showLabel={false}
            size="small"
            labels={{ copy: 'Copy the link' }}
          />
        </Group>
      )}
    </Box>
  );
}

// The reset on a demo with no accounts, whose tab holds it otherwise.
function InboxReset({ onReset }: { onReset(): void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function reset() {
    setBusy(true);
    setError(undefined);
    try {
      await demoApi.reset();
      onReset();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && (
        <Notification color="danger" isLight role="alert" mb="0">
          {error}
        </Notification>
      )}
      <ResetBox busy={busy} onReset={() => void reset()} />
    </>
  );
}

export function InboxTab({
  messages,
  hasAccounts,
  onOpen,
  onReset,
}: {
  messages: DemoMessage[];
  // Without any, the words here speak of none, and the reset is here.
  hasAccounts: boolean;
  onOpen(path: string): void;
  // After a reset from here.
  onReset(): void;
}) {
  return (
    <Stack gap="4">
      <Messages messages={messages} hasAccounts={hasAccounts} onOpen={onOpen} />
      {!hasAccounts && <InboxReset onReset={onReset} />}
    </Stack>
  );
}

function Messages({
  messages,
  hasAccounts,
  onOpen,
}: {
  messages: DemoMessage[];
  hasAccounts: boolean;
  onOpen(path: string): void;
}) {
  const [show, setShow] = useState('all');
  if (messages.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="Nothing sent yet"
        titleAs="h3"
        description={
          hasAccounts
            ? 'The demo sends no real email or text. Sign up, or ask for a sign-in link, and the message lands here.'
            : 'The demo sends no real email or text. What it would have sent lands here.'
        }
        py="6"
        data-testid="inbox-empty"
      />
    );
  }
  const emails = messages.filter(message => message.channel === 'email');
  const shown =
    show === 'all'
      ? messages
      : messages.filter(message => message.channel === show);
  return (
    <Stack gap="4" data-testid="inbox">
      <Paragraph textColor="grey">
        The demo sends no real email or text. What it would have sent lands
        here, newest first.
      </Paragraph>
      <SegmentedControl
        aria-label="Show"
        size="small"
        color="primary"
        value={show}
        onChange={setShow}
      >
        <SegmentedControl.Segment value="all">
          <Icon name="inbox" />
          <span>All {messages.length}</span>
        </SegmentedControl.Segment>
        <SegmentedControl.Segment value="email">
          <Icon name="envelope" variant="regular" />
          <span>Emails {emails.length}</span>
        </SegmentedControl.Segment>
        <SegmentedControl.Segment value="sms">
          <Icon name="comment" variant="regular" />
          <span>Texts {messages.length - emails.length}</span>
        </SegmentedControl.Segment>
      </SegmentedControl>
      {shown.map(message => (
        <Message key={message.id} message={message} onOpen={onOpen} />
      ))}
    </Stack>
  );
}
