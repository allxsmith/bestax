/**
 * A chat window that answers from a script, built on bestax-ai: the
 * assistant's replies stream in as markdown with the docs they drew on, a
 * reply can offer an action that waits for the user's yes, and the reader can
 * stop a reply, write it again, attach files or start over. It runs in the
 * browser with no server and no key, on `useChat` with `scriptedAdapter`, so
 * swapping the adapter for one of bestax-ai's real ones (`anthropicAdapter`
 * and the rest) is the only change a real assistant needs.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import {
  ChatEntry,
  ChatThread,
  Composer,
  FileCard,
  Markdown,
  scriptedAdapter,
  useChat,
  type ChatDataPart,
  type ChatMessage,
  type ChatToolCallPart,
} from '@allxsmith/bestax-ai';
import {
  Avatar,
  Block,
  Box,
  Button,
  Divider,
  EmptyState,
  Icon,
  IconButton,
  Paragraph,
  Popover,
  Span,
  Strong,
  Tag,
  usePrefersReducedMotion,
} from '@allxsmith/bestax-bulma';
import {
  ApprovalCard,
  ReplyActions,
  SourceList,
  Suggestions,
  fileIcon,
} from './parts';
import {
  actionsOf,
  normalize,
  openingMessages,
  replyEnded,
  replyTo,
  sourceFromKey,
  textOf,
  type DemoScript,
  type DemoSource,
} from './script';

export * from './script';
export {
  ApprovalCard,
  ReplyActions,
  SourceList,
  Suggestions,
  fileIcon,
} from './parts';

/** Code blocks in a reply: the language and a copy button, wrapped to fit. */
const CODE_BLOCKS = {
  showLanguage: true,
  showCopyButton: true,
  size: 'small',
  defaultWrap: true,
} as const;

/** A reply's sources, each with the page its key carries. */
function sourcesOf(message: ChatMessage): DemoSource[] {
  return message.parts.flatMap(part => {
    if (part.type !== 'source' || !part.title) return [];
    const key = (
      part.providerData as { aiSdk?: { sourceId?: string } } | undefined
    )?.aiSdk?.sourceId;
    return [key ? sourceFromKey(key, part.title) : { title: part.title }];
  });
}

export interface ChatDemoProps {
  /**
   * What the assistant says. The chat opens from it once, so give
   * `ChatDemo` a `key` that changes with the script to start over with
   * another.
   */
  script: DemoScript;
  /**
   * The thread's height: a number is pixels, and a string any CSS length.
   * @defaultValue '24rem'
   */
  height?: number | string;
  /**
   * Opens with the first starter prompt asked and answered after the
   * greeting, so the window shows a reply before anyone types.
   * @defaultValue true
   */
  answered?: boolean;
  /**
   * The conversation to open on, in place of the greeting and the first
   * answer: a stored conversation's messages, from `conversationMessages`.
   * Its replies to what's asked next still come from `script`.
   */
  history?: ChatMessage[];
  /**
   * Draws a reply's data part, which a script's `parts` sends, such as the
   * steps a reply took. Without it, data parts show nothing.
   */
  renderData?: (part: ChatDataPart) => ReactNode;
  /**
   * Milliseconds between the words of a reply. With reduced motion asked
   * for, a reply arrives whole.
   * @defaultValue 30
   */
  delay?: number;
  id?: string;
  className?: string;
}

/** The chat demo: a Box holding the header, the thread and the composer. */
export function ChatDemo({
  script,
  height = '24rem',
  answered = true,
  history,
  renderData,
  delay = 30,
  id,
  className,
}: ChatDemoProps) {
  const reduced = usePrefersReducedMotion();
  const adapter = useMemo(
    () =>
      scriptedAdapter({
        reply: context => replyTo(script, context),
        delay: reduced ? 0 : delay,
      }),
    [script, reduced, delay]
  );
  const actions = useMemo(() => actionsOf(script), [script]);
  const tools = useMemo(
    () =>
      Object.fromEntries(
        [...actions.keys()].map(tool => [
          tool,
          // Approved, the action "runs": in a demo, nothing leaves the page.
          { execute: async () => ({ done: true }) },
        ])
      ),
    [actions]
  );
  const [opening] = useState(
    () => history ?? openingMessages(script, answered)
  );
  const { messages, status, send, stop, regenerate, respond, setMessages } =
    useChat({ adapter, tools, defaultMessages: opening });
  const [conversation, setConversation] = useState(0);
  const [draft, setDraft] = useState('');
  const busy = status === 'submitted' || status === 'streaming';
  // A history can open on a reply still waiting for a decision, which the
  // hook's status doesn't know until something happens, so the messages say.
  const waiting =
    status === 'awaiting-action' ||
    messages.some(message => message.status === 'awaiting-action');

  const asked = new Set(
    messages.filter(m => m.role === 'user').map(m => normalize(textOf(m)))
  );
  const unasked = script.prompts.filter(p => !asked.has(normalize(p.prompt)));
  const empty = messages.length === 0;

  const ask = (text: string) => {
    if (busy) stop();
    void send(text);
  };
  const startOver = () => {
    stop();
    setMessages([]);
    setDraft('');
    setConversation(n => n + 1);
  };

  const avatar = (
    <Avatar
      icon={<Icon name={script.icon} />}
      color="primary"
      size={32}
      alt=""
    />
  );

  const docs = (
    <Popover
      position="top-left"
      ariaLabel="The docs this demo answers from"
      trigger={
        <Button size="small" color="ghost">
          <Icon name="book" />
          <span>All {script.docs.length} docs</span>
          <Icon name="chevron-down" size="small" />
        </Button>
      }
    >
      <Popover.Body>
        <Strong display="block" mb="2">
          {script.name} answers from these
        </Strong>
        {script.docs.map((doc, index) => (
          <FileCard
            key={`${index}-${doc.title}`}
            file={{ name: doc.title, size: doc.size }}
            icon={<Icon name={fileIcon(doc.title)} />}
            mb={index < script.docs.length - 1 ? '2' : '0'}
          />
        ))}
      </Popover.Body>
    </Popover>
  );

  return (
    <div id={id} className={className}>
      <Box p="0" mb="0" overflow="clip">
        <Block display="flex" alignItems="center" gap={3} px="4" py="3" mb="0">
          {avatar}
          <Span flexGrow="1" style={{ minWidth: 0 }}>
            <Strong display="flex" alignItems="center" gap={2}>
              {script.name}
              <Tag isRounded color="warning" isLight size="normal">
                Demo
              </Tag>
            </Strong>
            <Span display="block" textSize="7" textColor="grey">
              {script.workspace}
            </Span>
          </Span>
          <IconButton
            icon={<Icon name="pen-to-square" />}
            aria-label="New chat"
            color="ghost"
            textColor="grey"
            onClick={startOver}
          />
        </Block>
        <Divider my="0" />
        {empty ? (
          <Block
            px="4"
            py="5"
            mb="0"
            display="flex"
            flexDirection="column"
            justifyContent="center"
            style={{ minHeight: height }}
          >
            <EmptyState
              icon={
                <Avatar
                  icon={<Icon name={script.icon} />}
                  color="primary"
                  size={48}
                  alt=""
                />
              }
              title={script.emptyTitle}
              description={script.emptyText}
            />
            <Suggestions
              prompts={script.prompts}
              onPick={ask}
              layout="cards"
              label="Starter prompts"
            />
          </Block>
        ) : (
          <ChatThread
            key={conversation}
            height={height}
            isStreaming={busy}
            autoScroll
            keepQuestionInView
            px="4"
            pt="4"
            aria-label={`Conversation with ${script.name}`}
            labels={{ replyFinished: replyEnded(messages) }}
          >
            {messages.map(message => (
              <Message
                key={message.id}
                message={message}
                script={script}
                avatar={avatar}
                actions={actions}
                renderData={renderData}
                onRegenerate={
                  busy ? undefined : () => void regenerate(message.id)
                }
                onRespond={(call, decision) =>
                  respond(call.toolCallId, decision)
                }
              />
            ))}
          </ChatThread>
        )}
        {!empty && unasked.length > 0 && !busy && !waiting && (
          <Block px="4" pb="3" mb="0">
            <Suggestions prompts={unasked} onPick={ask} />
          </Block>
        )}
        <Block px="4" pb="4" mb="0">
          <Composer
            key={conversation}
            value={draft}
            onChange={setDraft}
            onSubmit={({ text, files }) => void send({ text, files })}
            isStreaming={busy}
            onStop={stop}
            placeholder={script.placeholder}
            maxSize={5 * 1024 * 1024}
            toolbar={docs}
          />
        </Block>
      </Box>
      <Paragraph textAlign="centered" textSize="7" textColor="grey" mt="3">
        <Icon name="lock" size="small" />
        <span>{script.note}</span>
      </Paragraph>
    </div>
  );
}

/** One message: the user's in a bubble, the assistant's as markdown with its sources and actions. */
function Message({
  message,
  script,
  avatar,
  actions,
  renderData,
  onRegenerate,
  onRespond,
}: {
  message: ChatMessage;
  script: DemoScript;
  avatar: ReactNode;
  actions: ReturnType<typeof actionsOf>;
  renderData?: (part: ChatDataPart) => ReactNode;
  onRegenerate?: () => void;
  onRespond: (
    call: ChatToolCallPart,
    decision: { approved: boolean; input?: unknown }
  ) => void;
}) {
  if (message.role === 'user') {
    const files = message.parts.flatMap(part =>
      part.type === 'file' ? [part] : []
    );
    return (
      <ChatEntry sender="user" time={message.createdAt}>
        {files.map(file => (
          <FileCard
            key={file.id}
            file={{
              name: file.name,
              size: file.size,
              mediaType: file.mediaType,
            }}
            icon={<Icon name={fileIcon(file.name ?? '')} />}
            mb="2"
          />
        ))}
        {textOf(message)}
      </ChatEntry>
    );
  }
  const settled = message.status === 'done';
  const text = textOf(message);
  return (
    <ChatEntry
      sender="assistant"
      name={script.name}
      showName
      avatar={avatar}
      time={message.createdAt}
      status={message.status}
      onRetry={onRegenerate}
      actions={
        settled && text && message.id !== 'demo-greeting' ? (
          <ReplyActions text={text} onRegenerate={onRegenerate} />
        ) : undefined
      }
    >
      {message.parts.map(part => {
        if (part.type === 'text') {
          return (
            <Markdown
              key={part.id}
              content={part.text}
              isStreaming={part.state === 'streaming'}
              showCaret
              topHeadingAs="h4"
              codeBlockProps={CODE_BLOCKS}
            />
          );
        }
        if (part.type === 'data') {
          return <Fragment key={part.id}>{renderData?.(part)}</Fragment>;
        }
        if (part.type === 'tool-call') {
          const action = actions.get(part.toolName);
          return action ? (
            <ApprovalCard
              key={part.id}
              action={action}
              call={part}
              onRespond={decision => onRespond(part, decision)}
            />
          ) : null;
        }
        return null;
      })}
      <SourceList sources={sourcesOf(message)} />
    </ChatEntry>
  );
}
