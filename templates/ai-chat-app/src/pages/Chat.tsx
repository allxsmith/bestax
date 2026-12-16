import { useEffect } from 'react';
import { Link, matchPath, useLocation, useOutletContext } from 'react-router';
import { ChatThread } from '@allxsmith/bestax-ai';
import { Block, Button, EmptyState, Flex, Icon } from '@allxsmith/bestax-bulma';
import type { PanelControls } from '../ChatLayout.tsx';
import { useScriptedChat } from '../chat/useScriptedChat.ts';
import { useChats, type Chat } from '../chat/store.tsx';
import { ChatComposer } from '../composites/ChatComposer.tsx';
import { MessageView } from '../composites/MessageView.tsx';
import { useSettings } from '../settings.tsx';

// The thread's column: centered, at most 46rem, with the scrollbar at the
// window's edge, which padding does and no helper sets.
const COLUMN = { paddingInline: 'max(1rem, calc((100% - 46rem) / 2))' };

/** One chat: its thread over its composer, filling the frame. */
function Conversation({ chat }: { chat: Chat }) {
  const store = useChats();
  const { settings } = useSettings();
  const { openFile, showing } = useOutletContext<PanelControls>();
  const { messages, status, send, stop, regenerate, respond, actions } =
    useScriptedChat(chat);
  const busy = status === 'submitted' || status === 'streaming';
  const waiting = messages.some(m => m.status === 'awaiting-action');

  // A chat just started on the New chat page sends its first message here,
  // once.
  useEffect(() => {
    const first = store.takeFirst(chat.id);
    if (first) void send(first);
  }, [chat.id, store, send]);

  return (
    <Flex flexDirection="column" flexGrow="1" style={{ minHeight: 0 }}>
      <ChatThread
        isStreaming={busy}
        autoScroll
        keepQuestionInView
        pt="5"
        aria-label={`Chat: ${chat.title}`}
        style={{ ...COLUMN, flexGrow: 1, minHeight: 0 }}
      >
        {messages.map(message => (
          <MessageView
            key={message.id}
            message={message}
            actions={actions}
            showSteps={settings.showSteps}
            wrapCode={settings.wrapCode}
            showing={showing}
            onOpenFile={openFile}
            onRegenerate={busy ? undefined : () => void regenerate(message.id)}
            onRetryFaster={
              busy
                ? undefined
                : () => {
                    store.setModelId('kestrel');
                    void regenerate(message.id);
                  }
            }
            onRespond={(call, decision) => respond(call.toolCallId, decision)}
          />
        ))}
      </ChatThread>
      <Block pt="2" pb="3" mb="0" style={COLUMN}>
        <ChatComposer
          key={chat.id}
          projectId={chat.metadata?.projectId ?? 'orders'}
          onSend={message => void send(message)}
          isStreaming={busy}
          onStop={stop}
          placeholder={
            waiting
              ? 'Answer above, or tell Slatewing what to do instead'
              : undefined
          }
        />
      </Block>
    </Flex>
  );
}

/** The chat the address names, or a note that it's gone. */
export function ChatPage() {
  const { pathname } = useLocation();
  const store = useChats();
  const id = matchPath('/app/chats/:id', pathname)?.params.id;
  const chat = store.chats.find(c => c.id === id);
  if (!chat)
    return (
      <Flex flexDirection="column" justifyContent="center" flexGrow="1" p="5">
        <EmptyState
          icon={<Icon name="comment-slash" />}
          title="This chat isn't here"
          description="It was deleted, or it's from another visit: the demo keeps its chats for one visit."
        >
          <Button as={Link} to="/app" color="primary">
            <Icon name="pen-to-square" />
            <span>Start a new chat</span>
          </Button>
        </EmptyState>
      </Flex>
    );
  return <Conversation key={chat.id} chat={chat} />;
}
