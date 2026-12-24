import { useCallback, useEffect, useRef } from 'react';
import { Link, matchPath, useLocation, useOutletContext } from 'react-router';
import { ChatThread, type ChatMessage } from '@allxsmith/bestax-ai';
import {
  Block,
  Button,
  EmptyState,
  Flex,
  Icon,
  Notification,
} from '@allxsmith/bestax-bulma';
import { authConfig } from '../blocks/auth-kit';
import { useScrollPlace } from '../blocks/scroll-memory';
import type { PanelControls } from '../ChatLayout.tsx';
import { moveFocusOn } from '../chat/focus.ts';
import { useScriptedChat } from '../chat/useScriptedChat.ts';
import { useChats, type Chat } from '../chat/store.tsx';
import { ChatComposer } from '../composites/ChatComposer.tsx';
import { MessageView } from '../composites/MessageView.tsx';
import { useSettings } from '../settings.tsx';

/** What a screen reader hears as a reply ends, by how it ended. */
const ENDED: Partial<Record<ChatMessage['status'], string>> = {
  aborted: 'Reply stopped',
  error: 'Reply failed',
  'awaiting-action': 'Reply waits for your answer',
};

// The thread's column: centered, at most 46rem, with the scrollbar at the
// window's edge, which padding does and no helper sets.
const COLUMN = { paddingInline: 'max(1rem, calc((100% - 46rem) / 2))' };

/** One chat: its thread over its composer, filling the frame. */
function Conversation({ chat }: { chat: Chat }) {
  const store = useChats();
  const { settings } = useSettings();
  const { openFile, showing } = useOutletContext<PanelControls>();
  const {
    messages,
    status,
    error,
    clearError,
    send,
    stop,
    regenerate,
    respond,
    actions,
  } = useScriptedChat(chat);
  const busy = status === 'submitted' || status === 'streaming';
  const waiting = messages.some(m => m.status === 'awaiting-action');
  // A failed reply says so in the thread; anything else that failed, such
  // as a file that couldn't be read, says so over the composer.
  const lastStatus = messages[messages.length - 1]?.status;
  const lastFailed = lastStatus === 'error';

  // Back returns to where the chat was read. Any other way in opens its end.
  const threadRef = useScrollPlace();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const moveFocus = useCallback(
    () => moveFocusOn(inputRef.current, threadRef.current),
    [threadRef]
  );

  // A chat just started on the New chat page sends its first message here,
  // once. The send waits a tick: in development React's strict mode mounts
  // the page, unmounts it and mounts it again, and useChat aborts what the
  // first mount sent, so the first mount's send is cancelled instead.
  const { takeFirst, settle } = store;
  useEffect(() => {
    const timer = setTimeout(() => {
      const first = takeFirst(chat.id);
      if (!first) return;
      void send(first);
      moveFocus();
    }, 0);
    return () => clearTimeout(timer);
  }, [chat.id, takeFirst, send, moveFocus]);
  // Leaving a chat stops its reply, and useChat saves nothing once the page
  // has gone, so the reply is marked stopped where it stood.
  useEffect(() => () => settle(chat.id), [chat.id, settle]);
  // A retry with another model waits for the pick to render, since useChat
  // reads the model from the request's body as it sends.
  const modelId = store.modelOf(chat.id);
  const retryRef = useRef<string | null>(null);
  useEffect(() => {
    const id = retryRef.current;
    if (!id) return;
    retryRef.current = null;
    void regenerate(id);
  }, [modelId, regenerate]);
  const writeAgain = (messageId: string) => {
    moveFocus();
    void regenerate(messageId);
  };
  const retryWith = (next: string, messageId: string) => {
    if (next === modelId) {
      writeAgain(messageId);
      return;
    }
    moveFocus();
    retryRef.current = messageId;
    store.setModelOf(chat.id, next);
  };

  return (
    <Flex flexDirection="column" flexGrow="1" style={{ minHeight: 0 }}>
      <ChatThread
        ref={threadRef}
        tabIndex={-1}
        isStreaming={busy}
        labels={{ replyFinished: lastStatus && ENDED[lastStatus] }}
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
            onRegenerate={busy ? undefined : () => writeAgain(message.id)}
            onRetryFaster={
              busy ? undefined : () => retryWith('kestrel', message.id)
            }
            onRespond={(call, decision) => {
              moveFocus();
              void respond(call.toolCallId, decision);
            }}
          />
        ))}
      </ChatThread>
      <Block pt="2" pb="3" mb="0" style={COLUMN}>
        {error && !lastFailed && (
          <Notification
            color="danger"
            isLight
            hasDelete
            onDelete={clearError}
            role="alert"
            p="3"
            mb="2"
            textSize="7"
          >
            {error.message}
          </Notification>
        )}
        <ChatComposer
          inputRef={inputRef}
          key={chat.id}
          projectId={chat.metadata?.projectId ?? 'orders'}
          modelId={modelId}
          onPickModel={next => store.setModelOf(chat.id, next)}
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
  // A chat started in the visit has no page title of its own, and any chat
  // can be renamed, so the tab takes the chat's own title. It's set again at
  // each address, since the router's own title is.
  const title = chat?.title ?? "This chat isn't here";
  useEffect(() => {
    document.title = `${title} - ${authConfig.appName}`;
  }, [title, pathname]);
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
