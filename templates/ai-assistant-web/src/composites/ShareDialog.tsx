import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  CheckboxCard,
  CopyButton,
  Flex,
  Icon,
  Modal,
  Paragraph,
  Span,
  Stack,
  Switch,
} from '@allxsmith/bestax-bulma';
import { useChats, type ShareOptions } from '../chat/store.tsx';

/**
 * Sharing a chat: a link to a copy of it as it stands now, what the copy
 * shows, and a way to take the link back. Every change is saved as it's
 * made, so the dialog has nothing to submit.
 */
export function ShareDialog({
  chatId,
  onClose,
}: {
  chatId: string | null;
  onClose: () => void;
}) {
  const store = useChats();
  const chat = store.chats.find(other => other.id === chatId);
  const share = chat?.metadata?.share;
  const count = chatId ? store.messagesOf(chatId).length : 0;
  const link = `skimstone.example/s/${chatId}`;

  const write = (changes: Partial<ShareOptions>) => {
    if (!chatId) return;
    store.patch([chatId], {
      share: {
        upTo: count,
        showName: true,
        showThinking: false,
        showFiles: true,
        ...share,
        ...changes,
        at: Date.now(),
      },
    });
  };
  const stop = () => chatId && store.patch([chatId], { share: undefined });

  return (
    <Modal
      active={chatId !== null}
      onClose={onClose}
      modalCardTitle="Share this chat"
      modalCardFoot={
        <Buttons>
          <Button color="primary" onClick={onClose}>
            Done
          </Button>
          {share && (
            <Button color="danger" isOutlined onClick={stop}>
              Stop sharing
            </Button>
          )}
        </Buttons>
      }
    >
      <Stack gap="4">
        <Paragraph>
          {share
            ? 'Anyone with the link can read a copy of this chat. They can’t reply in it or see your other chats.'
            : 'Make a link to a copy of this chat. Nothing is shared until you do.'}
        </Paragraph>

        {share ? (
          <Box className="is-outlined" bgColor="scheme-main-bis" p="3">
            <Flex alignItems="center" gap="3" flexWrap="wrap">
              <Icon name="link" textColor="grey" />
              <Link
                to={`/s/${chatId}`}
                style={{ flex: '1 1 10rem', overflowWrap: 'anywhere' }}
              >
                {link}
              </Link>
              <CopyButton
                value={link}
                size="small"
                labels={{ copy: 'Copy link' }}
              />
            </Flex>
          </Box>
        ) : (
          <Button color="primary" onClick={() => write({ upTo: count })}>
            <Icon name="link" />
            <span>Create the link</span>
          </Button>
        )}

        <Stack gap="3">
          <Switch
            color="primary"
            checked={share?.showName ?? true}
            disabled={!share}
            onChange={event => write({ showName: event.target.checked })}
          >
            Show my name
          </Switch>
          <Switch
            color="primary"
            checked={share?.showThinking ?? false}
            disabled={!share}
            onChange={event => write({ showThinking: event.target.checked })}
          >
            Include the thinking
          </Switch>
          <Switch
            color="primary"
            checked={share?.showFiles ?? true}
            disabled={!share}
            onChange={event => write({ showFiles: event.target.checked })}
          >
            Include files and images
          </Switch>
        </Stack>

        {share && (
          <CheckboxCard
            title="A snapshot of now"
            description={
              share.upTo < count ? (
                <Span>
                  The link shows the first {share.upTo} of {count} messages.
                  Tick this to bring it up to date.
                </Span>
              ) : (
                'The link shows the chat as it is now. What you say next stays private until you update it.'
              )
            }
            checked={share.upTo >= count}
            disabled={share.upTo >= count}
            onChange={event =>
              write({ upTo: event.target.checked ? count : share.upTo })
            }
          />
        )}
      </Stack>
    </Modal>
  );
}
