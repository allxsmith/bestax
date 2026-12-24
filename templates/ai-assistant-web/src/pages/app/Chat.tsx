import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, matchPath, useLocation, useOutletContext } from 'react-router';
import { ChatThread } from '@allxsmith/bestax-ai';
import {
  Block,
  Button,
  Buttons,
  EmptyState,
  Flex,
  Icon,
  Notification,
} from '@allxsmith/bestax-bulma';
import type { FrameControls } from '../../ChatLayout.tsx';
import { textOf, normalize } from '../../blocks/chat-demo';
import { useScrollPlace } from '../../blocks/scroll-memory';
import { useScriptedChat } from '../../chat/useScriptedChat.ts';
import { useChats, type Chat } from '../../chat/store.tsx';
import { ChatComposer } from '../../composites/ChatComposer.tsx';
import { MessageView } from '../../composites/MessageView.tsx';
import { CapNotice, RateLimitNotice } from '../../composites/Notices.tsx';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { useSettings } from '../../settings.tsx';

// The thread's column: centered, at most 46rem, with the scrollbar at the
// window's edge, which padding does and no helper sets.
export const COLUMN = {
  paddingInline: 'max(1rem, calc((100% - 46rem) / 2))',
};

/** How many messages in how many milliseconds the demo's rate limit allows. */
const BURST = 3;
const WINDOW = 30_000;

/** One chat, drawn once it's back on the takes it was left showing. */
function Conversation({ chat }: { chat: Chat }) {
  const state = useScriptedChat(chat);
  return state.ready ? <ConversationView chat={chat} state={state} /> : null;
}

/** A chat's thread over its composer, filling the frame. */
function ConversationView({
  chat,
  state,
}: {
  chat: Chat;
  state: ReturnType<typeof useScriptedChat>;
}) {
  const store = useChats();
  const { settings } = useSettings();
  const { openDocument, showing, share } = useOutletContext<FrameControls>();
  const {
    messages,
    status,
    error,
    clearError,
    send,
    stop,
    regenerate,
    getBranches,
    switchBranch,
  } = state;
  const busy = status === 'submitted' || status === 'streaming';
  // A failed reply says so in the thread; anything else that failed, such
  // as a file that couldn't be read, says so over the composer.
  const lastStatus = messages[messages.length - 1]?.status;
  const lastFailed = lastStatus === 'error';
  const modelId = store.modelOf(chat.id);
  const capped = store.capped(modelId);
  const keepFocus = useKeepFocus();

  // A message the rate limit holds back: one the chat came with, or one
  // sent on the heels of several others.
  const [queued, setQueued] = useState<string | null>(
    chat.metadata?.queued ?? null
  );
  const sentRef = useRef<number[]>([]);
  // Back returns to where the chat was read. Any other way in opens its end.
  // The thread also takes the focus when the button that had it goes: a
  // starting point's page, or "Write it again" while the reply is written.
  const threadRef = useScrollPlace();
  const { count, takeFirst, settle, patch } = store;
  // A press that asks for a reply takes its own button away, so the thread
  // holds the focus until the reply is there to have it.
  const awaitingRef = useRef(false);
  const holdFocus = () => {
    awaitingRef.current = true;
    threadRef.current?.focus({ preventScroll: true });
  };
  const latest = messages.at(-1);
  const coming = busy && latest?.role === 'assistant' ? latest.id : undefined;
  useEffect(() => {
    if (!coming || !awaitingRef.current) return;
    awaitingRef.current = false;
    if (document.activeElement === threadRef.current)
      threadRef.current
        ?.querySelector<HTMLElement>(`[data-message="${CSS.escape(coming)}"]`)
        ?.focus({ preventScroll: true });
  }, [coming, threadRef]);
  const deliver = useCallback(
    (message: { text: string; files: File[] }) => {
      count(modelId);
      void send(message);
    },
    [count, modelId, send]
  );
  const onSend = useCallback(
    (message: { text: string; files: File[] }) => {
      const now = Date.now();
      sentRef.current = sentRef.current.filter(at => now - at < WINDOW);
      if (sentRef.current.length >= BURST && !message.files.length) {
        setQueued(message.text);
        // Kept with the chat, so it still waits after a look at another page.
        patch(chat.id, { queued: message.text });
        return;
      }
      sentRef.current.push(now);
      deliver(message);
    },
    [deliver, patch, chat.id]
  );
  const release = useCallback(
    (sendIt: boolean) => {
      const text = queued;
      setQueued(null);
      sentRef.current = [];
      patch(chat.id, { queued: undefined });
      if (sendIt && text) deliver({ text, files: [] });
    },
    [queued, patch, chat.id, deliver]
  );
  const sendQueued = useCallback(() => release(true), [release]);

  // A chat just started on the New chat page sends its first message here,
  // once. The send waits a tick: in development React's strict mode mounts
  // the page, unmounts it and mounts it again, and useChat aborts what the
  // first mount sent, so the first mount's send is cancelled instead.
  useEffect(() => {
    const timer = setTimeout(() => {
      const first = takeFirst(chat.id);
      if (first) {
        threadRef.current?.focus({ preventScroll: true });
        count(modelId);
        void send(first);
      }
    }, 0);
    return () => clearTimeout(timer);
    // The model is read as the message goes: a later pick sends nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.id, takeFirst, send, count]);
  // Leaving a chat stops its reply, and useChat saves nothing once the page
  // has gone, so the reply is marked stopped where it stood.
  useEffect(() => () => settle(chat.id), [chat.id, settle]);

  // What the script can answer next and hasn't been asked yet.
  const asked = new Set(
    messages.filter(m => m.role === 'user').map(m => normalize(textOf(m)))
  );
  const next = (chat.metadata?.prompts ?? []).filter(
    p => !asked.has(normalize(p.prompt)) && p.prompt !== queued
  );

  return (
    <Flex flexDirection="column" flexGrow="1" style={{ minHeight: 0 }}>
      <ChatThread
        ref={threadRef}
        tabIndex={-1}
        isStreaming={busy}
        autoScroll
        keepQuestionInView
        pt="5"
        aria-label={`Chat: ${chat.title}`}
        // What a screen reader hears as a reply ends: a stopped or a failed
        // one didn't finish.
        labels={
          lastStatus === 'aborted'
            ? { replyFinished: 'Reply stopped' }
            : lastFailed
              ? { replyFinished: 'Reply failed partway' }
              : undefined
        }
        // The reading size Settings holds, as a percent of the page's.
        style={{
          ...COLUMN,
          flexGrow: 1,
          minHeight: 0,
          fontSize: `${settings.textSize}%`,
        }}
      >
        {messages.map(message => (
          <MessageView
            key={message.id}
            message={message}
            keepThinkingOpen={settings.keepThinkingOpen}
            showing={showing}
            onOpenDocument={openDocument}
            // Only the last reply is written again: a new take of an earlier
            // one would set aside everything said after it.
            onRegenerate={
              busy ||
              capped ||
              queued !== null ||
              message.id !== messages.at(-1)?.id
                ? undefined
                : () => {
                    holdFocus();
                    count(modelId);
                    void regenerate(message.id);
                  }
            }
            takes={getBranches(message.id)}
            onTake={index => switchBranch(message.id, index)}
            // A message that waits goes first, so nothing jumps its place,
            // and a reply already carried on from isn't offered again.
            onContinue={
              busy ||
              capped ||
              queued !== null ||
              message.id !== messages.at(-1)?.id
                ? undefined
                : () => {
                    holdFocus();
                    deliver({
                      text: 'Carry on from where you stopped.',
                      files: [],
                    });
                  }
            }
            onShare={() => share(chat.id)}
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
        {queued && (
          <RateLimitNotice
            text={queued}
            onSend={sendQueued}
            onCancel={() => release(false)}
          />
        )}
        {!busy && !queued && !capped && next.length > 0 && (
          <Buttons
            mb="2"
            role="group"
            aria-label="Follow-ups the demo can answer"
          >
            {next.slice(0, 2).map(prompt => (
              <Button
                key={prompt.prompt}
                size="small"
                isRounded
                onClick={() => {
                  holdFocus();
                  onSend({ text: prompt.prompt, files: [] });
                }}
              >
                <Icon name={prompt.icon} />
                <span>{prompt.prompt}</span>
              </Button>
            ))}
          </Buttons>
        )}
        {capped && !busy ? (
          <CapNotice
            modelId={modelId}
            onSwitch={picked => {
              patch(chat.id, { modelId: picked });
              keepFocus('#chat-composer textarea');
            }}
          />
        ) : (
          <Block mb="0" id="chat-composer">
            <ChatComposer
              key={chat.id}
              modelId={modelId}
              onPickModel={picked => patch(chat.id, { modelId: picked })}
              onSend={onSend}
              isStreaming={busy}
              onStop={stop}
              // One message waits at a time, so the box rests until it goes.
              disabled={queued !== null}
            />
          </Block>
        )}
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
