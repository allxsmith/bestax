import { ChatEntry, FileCard, Markdown } from '@allxsmith/bestax-ai';
import type { ChatMessage, ChatToolCallPart } from '@allxsmith/bestax-ai';
import { Avatar, Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import {
  ApprovalCard,
  ReplyActions,
  fileIcon,
  textOf,
  type DemoAction,
} from '../blocks/chat-demo';
import type { FileChangeData, StepsData } from '../chat/parts.ts';
import { FileChangeCard } from './FileChangeCard.tsx';
import { ReplyError } from './ReplyError.tsx';
import { StepList } from './StepList.tsx';

/** The assistant's avatar: the mark's feather on a primary circle. */
export const BOT = (
  <Avatar
    icon={<Icon name="feather-pointed" />}
    color="primary"
    size={32}
    alt=""
  />
);

export interface MessageViewProps {
  message: ChatMessage;
  /** The actions a reply can wait on, by tool name. */
  actions: Map<string, DemoAction>;
  showSteps: boolean;
  wrapCode: boolean;
  /** The file the side panel shows, by path. */
  showing?: string;
  onOpenFile: (path: string) => void;
  onRegenerate?: () => void;
  onRetryFaster?: () => void;
  onRespond: (
    call: ChatToolCallPart,
    decision: { approved: boolean; input?: unknown }
  ) => void;
}

/**
 * One message in the thread. The user's sits in a bubble with any files
 * over it. A reply has the model it came from, then its parts in order: the
 * steps it took, its markdown, the files it changed, and a command waiting
 * for a yes, with the actions under it once it's done, or what went wrong.
 * Every part is drawn as data, and markdown by bestax-ai's own parser,
 * which never renders HTML.
 */
export function MessageView({
  message,
  actions,
  showSteps,
  wrapCode,
  showing,
  onOpenFile,
  onRegenerate,
  onRetryFaster,
  onRespond,
}: MessageViewProps) {
  const codeBlocks = {
    showLanguage: true,
    showCopyButton: true,
    defaultWrap: wrapCode,
  } as const;
  if (message.role === 'user') {
    return (
      <ChatEntry sender="user" time={message.createdAt}>
        {message.parts.map(part =>
          part.type === 'file' ? (
            <FileCard
              key={part.id}
              file={{
                name: part.name,
                size: part.size,
                mediaType: part.mediaType,
              }}
              icon={<Icon name={fileIcon(part.name ?? '')} />}
              mb="2"
            />
          ) : null
        )}
        <Markdown content={textOf(message)} codeBlockProps={codeBlocks} />
      </ChatEntry>
    );
  }
  const model = (message.metadata as { model?: string } | undefined)?.model;
  const settled = message.status === 'done';
  const text = textOf(message);
  return (
    <ChatEntry
      sender="assistant"
      name={
        <>
          Slatewing
          {model && (
            <Tag ml="2" mb="0">
              <Span visibility="sr-only">, </Span>
              {model}
            </Tag>
          )}
        </>
      }
      showName
      avatar={BOT}
      time={message.createdAt}
      status={message.status}
      error={
        message.status === 'error' ? (
          <ReplyError
            error={message.error}
            onRetry={onRegenerate}
            onRetryFaster={onRetryFaster}
          />
        ) : undefined
      }
      actions={
        settled && text ? (
          <ReplyActions text={text} onRegenerate={onRegenerate} />
        ) : undefined
      }
    >
      {message.parts.map(part => {
        if (part.type === 'text')
          return (
            <Markdown
              key={part.id}
              content={part.text}
              isStreaming={part.state === 'streaming'}
              showCaret
              topHeadingAs="h3"
              codeBlockProps={codeBlocks}
            />
          );
        if (part.type === 'data' && part.name === 'steps') {
          if (!showSteps) return null;
          const steps = part.data as StepsData;
          return (
            <StepList
              key={part.id}
              steps={steps}
              running={steps.items.some(step => step.state === 'running')}
            />
          );
        }
        if (part.type === 'data' && part.name === 'file-change') {
          const change = part.data as FileChangeData;
          return (
            <FileChangeCard
              key={part.id}
              change={change}
              showing={showing === change.path}
              onOpen={() => onOpenFile(change.path)}
            />
          );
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
    </ChatEntry>
  );
}
