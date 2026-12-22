import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  CopyButton,
  Divider,
  Flex,
  Group,
  Icon,
  Paragraph,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import type { OutboxMessage } from '../api/demo.ts';
import { authConfig } from '../config.ts';
import { BrandMark } from './AuthLayout.tsx';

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
  const shown = messages.slice(0, limit);
  const texts = shown.every(message => message.channel === 'sms');
  return (
    <Box
      hasShadow={false}
      bgColor="info"
      backgroundColorShade="soft"
      p="0"
      mt="5"
      data-testid="demo-inbox"
    >
      <Flex justifyContent="space-between" alignItems="center" px="4" py="3">
        <Group gap="2" alignItems="center">
          <Icon name="inbox" textColor="info" colorShade="bold" />
          <Strong textColor="info" colorShade="bold">
            Demo inbox
          </Strong>
        </Group>
        <Tag isRounded>
          {texts ? 'No real text sent' : 'No real email sent'}
        </Tag>
      </Flex>
      <Divider my="0" />
      {shown.map(message => (
        <Block key={message.id} p="4" mb="0">
          <Group gap="2" alignItems="center" mb="2">
            <BrandMark />
            <Strong>{authConfig.appName}</Strong>
            <Paragraph textSize="7" textColor="grey">
              {new Date(message.sentAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Paragraph>
          </Group>
          <Paragraph>
            <Strong>{message.subject}</Strong>
          </Paragraph>
          {/* A link in the text has no space to wrap at. */}
          <Paragraph
            textColor="grey"
            style={{ overflowWrap: 'anywhere' }}
            data-testid="demo-message"
          >
            {message.text}
          </Paragraph>
          {message.code && (
            <Box hasShadow={false} bgColor="scheme-main" p="3" mt="3" mb="0">
              <Flex justifyContent="space-between" alignItems="center">
                <Strong textSize="3" data-testid="demo-code">
                  {message.code}
                </Strong>
                <CopyButton value={message.code} showLabel={false} />
              </Flex>
            </Box>
          )}
          {message.link && (
            <Button
              as={Link}
              to={message.link}
              size="small"
              mt="3"
              data-testid="demo-link"
            >
              <Icon name="arrow-up-right-from-square" />
              <span>Open the link</span>
            </Button>
          )}
        </Block>
      ))}
    </Box>
  );
}
