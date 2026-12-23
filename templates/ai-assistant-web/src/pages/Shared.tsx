import { Link, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  ClientOnly,
  Container,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Skeleton,
  Span,
  Stack,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { PERSON } from '../chat/seed.ts';
import { useChats } from '../chat/store.tsx';
import { BrandLink } from '../composites/Brand.tsx';
import { MessageView } from '../composites/MessageView.tsx';

const DATE = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * A shared chat, as someone with the link reads it: a copy of the chat as
 * it stood when it was shared, with only what its owner chose to show, and
 * no way to reply. A chat that isn't shared, or was and no longer is, says
 * so and shows nothing of it.
 */
export function Shared() {
  const { id } = useParams();
  const store = useChats();
  const session = useSession();
  const chat = store.chats.find(other => other.id === id);
  const share = chat?.metadata?.share;
  // Every take the chat holds, so the copy keeps the ones that were shared
  // whatever the chat shows now.
  const shared = new Set(share?.ids);
  const messages =
    chat && share
      ? store.messagesOf(chat.id).filter(message => shared.has(message.id))
      : [];

  return (
    <Block mb="0" className="shared-chat" style={{ minHeight: '100vh' }}>
      <Flex
        as="header"
        justifyContent="space-between"
        alignItems="center"
        gap="3"
        px="4"
        py="3"
        style={{ borderBottom: '1px solid var(--bulma-border-weak)' }}
      >
        <BrandLink to="/" />
        <Buttons mb="0">
          {session ? (
            <Button as={Link} to="/app" size="small" color="primary">
              Open Skimstone
            </Button>
          ) : (
            <>
              <Button as={Link} to="/sign-in" size="small">
                Sign in
              </Button>
              <Button as={Link} to="/sign-up" size="small" color="primary">
                Try Skimstone
              </Button>
            </>
          )}
        </Buttons>
      </Flex>

      <Container px="4" py="5" style={{ maxWidth: '46rem' }}>
        {!chat || !share ? (
          <EmptyState
            icon="link-slash"
            title="This chat isn't shared"
            description="The link may have been turned off by the person who made it, or it was never a link to a chat."
          >
            <Button as={Link} to="/" color="primary">
              Go to Skimstone
            </Button>
          </EmptyState>
        ) : (
          <Stack gap="5">
            <Box className="is-outlined">
              <Title as="h1" textSize="3" mb="3">
                {chat.title}
              </Title>
              <Flex alignItems="center" gap="2" flexWrap="wrap">
                {share.showName ? (
                  <Avatar
                    initials={PERSON.initials}
                    alt=""
                    size="24x24"
                    color="primary"
                  />
                ) : (
                  <Icon name="user-secret" textColor="grey" />
                )}
                <Span textSize="7" textColor="grey">
                  Shared by{' '}
                  {share.showName ? PERSON.name : 'someone using Skimstone'} ·{' '}
                  {/* The date is written in the reader's own time zone. */}
                  <ClientOnly fallback="recently">
                    {() => DATE.format(share.at)}
                  </ClientOnly>{' '}
                  · a copy as it was then
                </Span>
              </Flex>
            </Box>

            {messages.length === 0 ? (
              <Skeleton variant="lines" lines={4} />
            ) : (
              messages.map(message => (
                <MessageView
                  key={message.id}
                  message={message}
                  keepThinkingOpen={false}
                  hideThinking={!share.showThinking}
                  hideFiles={!share.showFiles}
                />
              ))
            )}

            <Box className="is-outlined" bgColor="scheme-main-bis">
              <Flex
                justifyContent="space-between"
                alignItems="center"
                gap="3"
                flexWrap="wrap"
              >
                <Block mb="0" style={{ flex: '1 1 14rem' }}>
                  <Paragraph textWeight="semibold" mb="1">
                    Want to ask your own question?
                  </Paragraph>
                  <Paragraph textSize="7" textColor="grey" mb="0">
                    Skimstone shows its thinking, then answers. It's free to
                    start.
                  </Paragraph>
                </Block>
                <Button as={Link} to="/sign-up" color="primary">
                  Try Skimstone
                </Button>
              </Flex>
            </Box>
          </Stack>
        )}
      </Container>
    </Block>
  );
}
