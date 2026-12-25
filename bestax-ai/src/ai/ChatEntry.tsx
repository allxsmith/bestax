import React, { Children, forwardRef, useId, useMemo } from 'react';
import {
  Button,
  classNames,
  useBulmaClasses,
  useIsHydrated,
  useLocale,
  usePrefixedClassNames,
  type BulmaClassesProps,
  type validColors,
} from '@allxsmith/bestax-bulma';
import type { ChatMessageStatus, ChatRole } from './chat/types';

const validChatEntryHeadings = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

/** A heading element, for `nameAs`. */
export type ChatEntryHeading = (typeof validChatEntryHeadings)[number];

/**
 * The words ChatEntry draws, or says to assistive technology, each with an
 * English default. A key left out, or set to an empty string, keeps its
 * default.
 */
export interface ChatEntryLabels {
  /**
   * Names a message whose `sender` is `user` when there's no `name`.
   * @defaultValue 'You'
   */
  user?: string;
  /**
   * Names a message whose `sender` is `assistant` when there's no `name`.
   * @defaultValue 'Assistant'
   */
  assistant?: string;
  /**
   * Names a message whose `sender` is `system` when there's no `name`.
   * @defaultValue 'System'
   */
  system?: string;
  /**
   * Shown under a user's message while it's `pending` or `streaming`.
   * @defaultValue 'Sending'
   */
  sending?: string;
  /**
   * Said, visually hidden, beside the dots, or the `indicator`, drawn under
   * any other message while it's `pending` or `streaming`.
   * @defaultValue 'Replying'
   */
  replying?: string;
  /**
   * Shown under a message whose status is `error` when there's no `error`.
   * @defaultValue 'Something went wrong.'
   */
  failed?: string;
  /**
   * Shown under a message whose status is `aborted`.
   * @defaultValue 'Stopped'
   */
  stopped?: string;
  /**
   * The button `onRetry` adds to a failed message.
   * @defaultValue 'Retry'
   */
  retry?: string;
}

const DEFAULT_LABELS: Required<ChatEntryLabels> = {
  user: 'You',
  assistant: 'Assistant',
  system: 'System',
  sending: 'Sending',
  replying: 'Replying',
  failed: 'Something went wrong.',
  stopped: 'Stopped',
  retry: 'Retry',
};

const DEFAULT_TIME_FORMAT: Intl.DateTimeFormatOptions = { timeStyle: 'short' };

/**
 * Props for the ChatEntry component. The helper props and the other
 * attributes land on the root, an `<article>`.
 */
export interface ChatEntryProps
  extends
    Omit<React.HTMLAttributes<HTMLElement>, 'color'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * Who sent the message, as `useChat` gives it in a message's `role`. It
   * sets the look: a user's message is a bubble at the inline end, an
   * assistant's is prose across the width, and a system message is small and
   * centered.
   */
  sender: ChatRole;
  /**
   * Who sent it, in words, such as a person's or an assistant's name. It's
   * the message's heading, which a screen reader moves between and names the
   * message by. Left out, it's the `labels` word for `sender`.
   */
  name?: React.ReactNode;
  /**
   * Shows `name` above the message. Left off, the name is visually hidden
   * and still read, the way chat apps leave it to the layout to say who
   * wrote what.
   */
  showName?: boolean;
  /**
   * The element the name renders as. Each message is a heading so a screen
   * reader can move from one to the next, so set it to fit the page's
   * outline, and set a reply's `Markdown` `topHeadingAs` a level below it.
   */
  nameAs?: ChatEntryHeading;
  /**
   * An avatar beside the message, such as bestax-bulma's `Avatar`, at the
   * same edge as the message. The name already says who sent it, so give an
   * avatar that's only a picture an empty `alt`.
   */
  avatar?: React.ReactNode;
  /**
   * When it was sent, as a `Date` or milliseconds since the epoch, like a
   * message's `createdAt`. It shows beside the name in a `<time>` element,
   * written for the `LocaleProvider`'s locale. A page rendered on the server
   * shows it once it hydrates, since the server's time zone and locale
   * aren't the reader's.
   */
  time?: Date | number | undefined;
  /**
   * How `time` is written, as `Intl.DateTimeFormat` takes it.
   * @defaultValue { timeStyle: 'short' }
   */
  timeFormat?: Intl.DateTimeFormatOptions;
  /**
   * Where the message is in its life, as `useChat` gives it in a message's
   * `status`. While it's `pending` or `streaming`, a user's message says
   * it's sending, any other draws three dots, or its `indicator`, and the
   * message is `aria-busy`. `error` says what went wrong and offers `onRetry`, and
   * `aborted` says it stopped. `done` and `awaiting-action` add nothing.
   */
  status?: ChatMessageStatus;
  /**
   * What a reply on its way draws in place of the three dots, such as a
   * `ThinkingMark` of your logo. It shows while the status is `pending` or
   * `streaming`, under any message but a user's. It's decoration, inside a
   * paragraph: give it an inline element with no name of its own, since
   * `labels.replying` is still said beside it.
   *
   * Pass `null` or `false` to keep the dots. An element takes their place
   * even if it renders nothing.
   */
  indicator?: React.ReactNode;
  /**
   * What went wrong, shown under a message whose status is `error` in place
   * of `labels.failed`, such as a message's `error.message`, or your own
   * words for its `error.code`.
   */
  error?: React.ReactNode;
  /**
   * Adds a button that tries a failed message again, such as `useChat`'s
   * `regenerate` for a reply. It shows only while the status is `error`, so
   * leave it out for an error that trying again won't fix (a message's
   * `error.retryable` is `false`).
   */
  onRetry?: () => void;
  /**
   * Draws the message in a bubble. Left out, a user's message has one and
   * any other doesn't.
   * @defaultValue sender === 'user'
   */
  hasBubble?: boolean;
  /**
   * Controls under the message, such as a copy button or a thumbs up, for
   * the message's own actions.
   */
  actions?: React.ReactNode;
  /** Translations for the words the message draws or says. */
  labels?: ChatEntryLabels;
  /**
   * What the message says: text, or a reply's `Markdown`. ChatEntry doesn't
   * read a message's parts itself, so a reply's text goes in as `Markdown`.
   */
  children?: React.ReactNode;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

/** Whether a slot was given something that renders. */
const has = (node: React.ReactNode) =>
  Children.toArray(node).some(child => child !== '');

/** Writes `time` for the reader, once the page has hydrated. */
function useTimeText(
  time: Date | number | undefined,
  format: Intl.DateTimeFormatOptions | undefined
) {
  const { locale } = useLocale();
  const hydrated = useIsHydrated();
  const formatKey = JSON.stringify(format ?? DEFAULT_TIME_FORMAT);
  // `null` from an untyped caller is no time, not the epoch.
  const hasTime = time !== undefined && time !== null;
  // Made only for a message with a time, so options Intl refuses throw where
  // they're used, and not in every message the app passes them to.
  const formatter = useMemo(
    () =>
      hasTime ? new Intl.DateTimeFormat(locale, JSON.parse(formatKey)) : null,
    [hasTime, locale, formatKey]
  );
  if (!formatter) return null;
  const date = new Date(time as Date | number);
  if (Number.isNaN(date.getTime())) return null;
  return {
    dateTime: date.toISOString(),
    text: hydrated ? formatter.format(date) : '',
  };
}

/**
 * The `ChatEntry` component renders one message in a chat: a user's in a
 * bubble and an assistant's as prose, with who sent it, an avatar, a time,
 * its status and its actions.
 *
 * It takes what a message holds as props rather than reading a message
 * itself, so a message from `useChat` maps onto it in a line or two: its
 * `role` is `sender`, its `status` is `status` and its `createdAt` is `time`,
 * and its text goes in as children, through `Markdown` for a reply.
 *
 * Each message is an `<article>` named by a heading that says who sent it,
 * visually hidden unless `showName` is set, so a screen reader can move from
 * message to message. A status is words, not only a color, and a message
 * that's still arriving is `aria-busy`.
 *
 * Its styles are in the AI kit's stylesheet,
 * `@allxsmith/bestax-ai/bestax-ai.css`, which loads after bestax-bulma's.
 *
 * @function
 * @param {ChatEntryProps} props - Props for the ChatEntry component.
 * @returns {JSX.Element} The rendered message.
 *
 * @example
 * <ChatEntry sender="user">How do I center a div?</ChatEntry>
 *
 * @example
 * {messages.map(message => (
 *   <ChatEntry
 *     key={message.id}
 *     sender={message.role}
 *     status={message.status}
 *     time={message.createdAt}
 *     error={message.error?.message}
 *     onRetry={() => regenerate(message.id)}
 *   >
 *     {message.parts.map(part =>
 *       part.type === 'text' ? (
 *         <Markdown key={part.id} content={part.text} isStreaming={part.state === 'streaming'} />
 *       ) : null
 *     )}
 *   </ChatEntry>
 * ))}
 */
export const ChatEntry = forwardRef<HTMLElement, ChatEntryProps>(
  function ChatEntry(
    {
      className,
      sender,
      name,
      showName = false,
      nameAs = 'h2',
      avatar,
      time,
      timeFormat,
      status = 'done',
      indicator,
      error,
      onRetry,
      hasBubble,
      actions,
      labels,
      children,
      textColor,
      bgColor,
      ...props
    },
    ref
  ) {
    const nameId = useId();
    const statusId = useId();
    const words = { ...DEFAULT_LABELS };
    for (const key of Object.keys(
      DEFAULT_LABELS
    ) as (keyof ChatEntryLabels)[]) {
      if (labels?.[key]) words[key] = labels[key];
    }
    const timeText = useTimeText(time, timeFormat);
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });

    const isUser = sender === 'user';
    const bubble = hasBubble ?? isUser;
    const working = status === 'pending' || status === 'streaming';
    const failed = status === 'error';

    const rootClass = usePrefixedClassNames('chat-entry', {
      'is-user': isUser,
      'is-assistant': sender === 'assistant',
      'is-system': sender === 'system',
      'has-bubble': bubble,
    });
    const avatarClass = usePrefixedClassNames('chat-entry-avatar');
    const bodyClass = usePrefixedClassNames('chat-entry-body');
    const headerClass = usePrefixedClassNames('chat-entry-header');
    const nameClass = usePrefixedClassNames('chat-entry-name', {
      'is-sr-only': !showName,
    });
    const timeClass = usePrefixedClassNames('chat-entry-time');
    const contentClass = usePrefixedClassNames('chat-entry-content');
    const statusClass = usePrefixedClassNames('chat-entry-status', {
      'is-danger': failed,
    });
    const indicatorClass = usePrefixedClassNames('chat-entry-indicator');
    const dotClass = usePrefixedClassNames('chat-entry-indicator-dot');
    const srOnlyClass = usePrefixedClassNames('is-sr-only');
    const actionsClass = usePrefixedClassNames('chat-entry-actions');

    const Heading = validChatEntryHeadings.includes(nameAs) ? nameAs : 'h2';
    const heading = (
      <Heading id={nameId} className={nameClass}>
        {has(name) ? name : (words[sender] ?? words.assistant)}
      </Heading>
    );
    const timeElement = timeText && (
      <time className={timeClass} dateTime={timeText.dateTime}>
        {timeText.text}
      </time>
    );

    let statusLine: React.ReactNode = null;
    if (working && isUser) {
      statusLine = <p className={statusClass}>{words.sending}</p>;
    } else if (working) {
      statusLine = (
        <p className={indicatorClass}>
          {has(indicator) ? (
            indicator
          ) : (
            <>
              <span className={dotClass} aria-hidden="true" />
              <span className={dotClass} aria-hidden="true" />
              <span className={dotClass} aria-hidden="true" />
            </>
          )}
          <span className={srOnlyClass}>{words.replying}</span>
        </p>
      );
    } else if (failed) {
      statusLine = (
        <div className={statusClass}>
          <p id={statusId}>{has(error) ? error : words.failed}</p>
          {onRetry && (
            <Button
              type="button"
              size="small"
              aria-describedby={statusId}
              onClick={() => onRetry()}
            >
              {words.retry}
            </Button>
          )}
        </div>
      );
    } else if (status === 'aborted') {
      statusLine = <p className={statusClass}>{words.stopped}</p>;
    }

    return (
      <article
        ref={ref}
        className={classNames(rootClass, bulmaHelperClasses, className)}
        aria-labelledby={nameId}
        {...rest}
        aria-busy={working || rest['aria-busy']}
      >
        {has(avatar) && <div className={avatarClass}>{avatar}</div>}
        <div className={bodyClass}>
          {!showName && heading}
          {(showName || timeElement) && (
            <div className={headerClass}>
              {showName && heading}
              {timeElement}
            </div>
          )}
          {has(children) && <div className={contentClass}>{children}</div>}
          {statusLine}
          {has(actions) && <div className={actionsClass}>{actions}</div>}
        </div>
      </article>
    );
  }
);

ChatEntry.displayName = 'ChatEntry';

export default ChatEntry;
