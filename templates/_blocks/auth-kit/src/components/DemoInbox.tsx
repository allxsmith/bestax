import { Link } from 'react-router';
import {
  Block,
  Button,
  CopyButton,
  Group,
  Message,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { OutboxMessage } from '../api/demo.ts';

// The emails and texts the mock API would have sent, so a visitor can finish
// a flow without a real mailbox. It shows nothing when there is no mock
// (`messages` null) or nothing was sent.
export function DemoInbox({
  messages,
  limit = 3,
}: {
  messages: OutboxMessage[] | null | undefined;
  limit?: number;
}) {
  if (!messages?.length) return null;
  return (
    <Message
      color="info"
      size="small"
      mt="5"
      title="Demo inbox: this demo sends no real email"
      data-testid="demo-inbox"
    >
      {messages.slice(0, limit).map(message => (
        <Block key={message.id}>
          <Paragraph>
            <Strong>{message.subject}</Strong>
          </Paragraph>
          <Paragraph>{message.text}</Paragraph>
          {message.code && (
            <Group gap="2" mt="2">
              <Strong textSize="4" data-testid="demo-code">
                {message.code}
              </Strong>
              <CopyButton value={message.code} size="small" />
            </Group>
          )}
          {message.link && (
            <Button
              as={Link}
              to={message.link}
              size="small"
              color="info"
              mt="2"
              data-testid="demo-link"
            >
              Open the link
            </Button>
          )}
        </Block>
      ))}
    </Message>
  );
}
