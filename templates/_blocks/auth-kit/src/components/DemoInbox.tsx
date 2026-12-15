import { Link } from 'react-router';
import {
  Block,
  Button,
  CopyButton,
  Group,
  Icon,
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
    <Message color="info" mt="5" data-testid="demo-inbox">
      <Paragraph
        textSize="7"
        textWeight="semibold"
        textTransform="uppercase"
        mb="3"
      >
        Demo inbox: this demo sends no real email
      </Paragraph>
      {messages.slice(0, limit).map(message => (
        <Block key={message.id}>
          <Paragraph>
            <Strong>{message.subject}</Strong>
          </Paragraph>
          <Paragraph>{message.text}</Paragraph>
          {message.code && (
            <Group gap="3" mt="3" alignItems="center">
              <Strong textSize="3" data-testid="demo-code">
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
              mt="3"
              data-testid="demo-link"
            >
              <Icon name="arrow-up-right-from-square" />
              <span>Open the link</span>
            </Button>
          )}
        </Block>
      ))}
    </Message>
  );
}
