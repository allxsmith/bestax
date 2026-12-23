import { ChatEntry, FileCard, Markdown } from '@allxsmith/bestax-ai';
import type { ChatMessage } from '@allxsmith/bestax-ai';
import {
  Buttons,
  CopyButton,
  Flex,
  Icon,
  IconButton,
  Span,
  Tag,
  Tags,
  ToggleButton,
  Tooltip,
} from '@allxsmith/bestax-bulma';
import { useState } from 'react';
import { fileIcon, textOf } from '../blocks/chat-demo';
import { attachedFile } from '../chat/attached.ts';
import { excerptOf, type FileExcerpt } from '../chat/files.ts';
import type { ChartData, DocumentData } from '../chat/parts.ts';
import { Mark } from './Brand.tsx';
import { ChartOut } from './ChartOut.tsx';
import { DocumentCard } from './DocumentCard.tsx';
import { FilePreview } from './FilePreview.tsx';
import { ReceiptPhoto } from './ReceiptPhoto.tsx';
import { ReplyError } from './ReplyError.tsx';
import { ThinkingSection } from './ThinkingSection.tsx';

/**
 * Under a finished reply: copy it, say how it was, write it again, share the
 * chat. One stopped before it said anything has only the chance to be written
 * again.
 */
function ReplyBar({
  text,
  onRegenerate,
  onShare,
  takes,
  onTake,
}: {
  text: string;
  onRegenerate?: () => void;
  onShare?: () => void;
  /** Which take of the reply shows, of how many, once it was written again. */
  takes?: { index: number; count: number };
  onTake?: (index: number) => void;
}) {
  const [rating, setRating] = useState<'good' | 'bad' | null>(null);
  return (
    <Buttons mb="0" mt="2">
      {text && (
        <>
          <CopyButton value={text} size="small" />
          <Tooltip label="Good reply">
            <ToggleButton
              size="small"
              aria-label="Good reply"
              pressed={rating === 'good'}
              onPressedChange={on => setRating(on ? 'good' : null)}
            >
              <Icon name="thumbs-up" />
            </ToggleButton>
          </Tooltip>
          <Tooltip label="Bad reply">
            <ToggleButton
              size="small"
              aria-label="Bad reply"
              pressed={rating === 'bad'}
              onPressedChange={on => setRating(on ? 'bad' : null)}
            >
              <Icon name="thumbs-down" />
            </ToggleButton>
          </Tooltip>
        </>
      )}
      {onRegenerate && (
        <Tooltip label="Write it again">
          <IconButton
            icon={<Icon name="rotate-right" />}
            aria-label="Write it again"
            size="small"
            onClick={onRegenerate}
          />
        </Tooltip>
      )}
      {takes && onTake && takes.count > 1 && (
        <Flex alignItems="center" gap="1" role="group" aria-label="Takes">
          <IconButton
            icon={<Icon name="chevron-left" />}
            aria-label="Earlier take"
            size="small"
            disabled={takes.index === 0}
            onClick={() => onTake(takes.index - 1)}
          />
          <Span textSize="7" textColor="grey" aria-live="polite">
            {takes.index + 1} of {takes.count}
          </Span>
          <IconButton
            icon={<Icon name="chevron-right" />}
            aria-label="Later take"
            size="small"
            disabled={takes.index === takes.count - 1}
            onClick={() => onTake(takes.index + 1)}
          />
        </Flex>
      )}
      {text && onShare && (
        <Tooltip label="Share this chat">
          <IconButton
            icon={<Icon name="share-nodes" />}
            aria-label="Share this chat"
            size="small"
            onClick={onShare}
          />
        </Tooltip>
      )}
    </Buttons>
  );
}

export interface MessageViewProps {
  message: ChatMessage;
  /** Leave each reply's thinking open, as Settings can ask. */
  keepThinkingOpen?: boolean;
  /** Leave the thinking out, as a shared copy can. */
  hideThinking?: boolean;
  /** Leave files and what was made from them out, as a shared copy can. */
  hideFiles?: boolean;
  /** The document the side panel shows, by path. */
  showing?: string;
  onOpenDocument?: (path: string) => void;
  onRegenerate?: () => void;
  /** Which take of the reply shows, of how many, and what picks another. */
  takes?: { index: number; count: number };
  onTake?: (index: number) => void;
  onContinue?: () => void;
  onShare?: () => void;
}

const CODE_BLOCKS = { showLanguage: true, showCopyButton: true } as const;

/**
 * One message in the thread. The user's sits in a bubble with any files
 * over it. A reply has the model it came from, then its parts in order: its
 * thinking, its markdown, a chart, a document it wrote and where it read
 * from, with the actions under it once it's done, or what went wrong.
 * Every part is drawn as data, and markdown by bestax-ai's own parser,
 * which never renders HTML.
 */
export function MessageView({
  message,
  keepThinkingOpen,
  hideThinking,
  hideFiles,
  showing,
  onOpenDocument,
  onRegenerate,
  takes,
  onTake,
  onContinue,
  onShare,
}: MessageViewProps) {
  // The file opened over the page: one attached, or one a reply read.
  const [opened, setOpened] = useState<{ name: string; file: FileExcerpt }>();
  const openFile = (name?: string) => {
    const file = excerptOf(name);
    return name && file ? () => setOpened({ name, file }) : undefined;
  };
  const preview = opened && (
    <FilePreview {...opened} onClose={() => setOpened(undefined)} />
  );
  if (message.role === 'user') {
    const files = message.parts.filter(part => part.type === 'file');
    return (
      <ChatEntry sender="user" time={message.createdAt}>
        {!hideFiles && files.length > 0 && (
          <Flex gap="2" flexWrap="wrap" justifyContent="flex-end" mb="2">
            {files.map(part => {
              const isImage = part.mediaType.startsWith('image/');
              // A file attached in the visit carries its own address.
              const { url, name = 'file' } = part;
              if (isImage && !url)
                return (
                  <ReceiptPhoto key={part.id} name={part.name ?? 'photo'} />
                );
              return (
                <FileCard
                  key={part.id}
                  file={{
                    name: part.name,
                    size: part.size,
                    mediaType: part.mediaType,
                    // Only a picture needs it, for its thumbnail: with one the
                    // card is a link, and without one a button.
                    url: isImage ? url : undefined,
                  }}
                  labels={{ download: '(opens a preview)' }}
                  onOpen={
                    url
                      ? event => {
                          event.preventDefault();
                          setOpened({
                            name,
                            file: attachedFile({ ...part, url }),
                          });
                        }
                      : openFile(part.name)
                  }
                  icon={<Icon name={fileIcon(part.name ?? '')} />}
                />
              );
            })}
          </Flex>
        )}
        <Markdown content={textOf(message)} codeBlockProps={CODE_BLOCKS} />
        {preview}
      </ChatEntry>
    );
  }
  const model = (message.metadata as { model?: string } | undefined)?.model;
  // A finished reply, or one stopped partway, takes Copy and the rest.
  const settled = message.status === 'done' || message.status === 'aborted';
  const text = textOf(message);
  const sources = message.parts.filter(part => part.type === 'source');
  return (
    <ChatEntry
      sender="assistant"
      // Where the page puts the focus once this reply is asked for.
      data-message={message.id}
      tabIndex={-1}
      name={
        <>
          Skimstone
          {model && (
            <Tag ml="2" mb="0">
              <Span visibility="sr-only">, </Span>
              {model}
            </Tag>
          )}
        </>
      }
      showName
      avatar={<Mark size={32} />}
      time={message.createdAt}
      // ChatEntry says a reply failed in a paragraph of its own. This one
      // has a card in its content instead, with what to do next, so the
      // entry isn't told, and doesn't say it twice.
      status={message.status === 'error' ? undefined : message.status}
      actions={
        settled && (text || onRegenerate) ? (
          <ReplyBar
            text={text}
            onRegenerate={onRegenerate}
            onShare={onShare}
            takes={takes}
            onTake={onTake}
          />
        ) : undefined
      }
    >
      {message.parts.map(part => {
        if (part.type === 'reasoning')
          return hideThinking ? null : (
            <ThinkingSection
              key={part.id}
              part={part}
              keepOpen={keepThinkingOpen}
            />
          );
        if (part.type === 'text')
          return (
            <Markdown
              key={part.id}
              content={part.text}
              isStreaming={part.state === 'streaming'}
              showCaret
              topHeadingAs="h3"
              codeBlockProps={CODE_BLOCKS}
            />
          );
        if (part.type === 'data' && part.name === 'chart')
          return hideFiles ? null : (
            <ChartOut key={part.id} chart={part.data as ChartData} />
          );
        if (part.type === 'data' && part.name === 'document') {
          if (hideFiles) return null;
          const document = part.data as DocumentData;
          return (
            <DocumentCard
              key={part.id}
              document={document}
              showing={showing === document.path}
              // A shared copy has no side panel, so it opens over the page.
              onOpen={() =>
                onOpenDocument
                  ? onOpenDocument(document.path)
                  : setOpened({
                      name: document.path.split('/').pop() ?? document.path,
                      file: {
                        note: 'The latest version',
                        text: document.versions.at(-1),
                      },
                    })
              }
            />
          );
        }
        return null;
      })}
      {!hideFiles && sources.length > 0 && (
        <Tags mt="2" mb="0" role="group" aria-label="Read from">
          {sources.map(source => {
            const open = openFile(source.title);
            return (
              <Tag
                key={source.id}
                as={open ? 'button' : 'span'}
                isHoverable={Boolean(open)}
                onClick={open}
                isRounded
              >
                <Icon name={fileIcon(source.title ?? '')} size="small" />
                <span>{source.title}</span>
              </Tag>
            );
          })}
        </Tags>
      )}
      {message.status === 'error' && (
        <ReplyError
          error={message.error}
          onRetry={onRegenerate}
          onContinue={onContinue}
        />
      )}
      {preview}
    </ChatEntry>
  );
}
