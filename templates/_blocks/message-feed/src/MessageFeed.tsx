import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Avatar,
  Avatars,
  Block,
  Button,
  CodeBlock,
  Flex,
  Icon,
  IconButton,
  Link,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  Tag,
  Title,
  ToggleButton,
  Tooltip,
  useLocale,
} from '@allxsmith/bestax-bulma';
import {
  ChatEntry,
  ChatThread,
  FileCard,
  Markdown,
  type MarkdownComponents,
} from '@allxsmith/bestax-ai';
import {
  Bars,
  CallCard,
  ClosedCall,
  clockTime,
  EndedCall,
  listed,
  Wave,
} from './CallParts';
import { EditMessage } from './EditMessage';
import { emojiName } from './emoji';
import { EmojiPicker } from './EmojiPicker';
import { linkMentions, MENTION, mentionOf } from './mentions';
import type {
  FeedAttachment,
  FeedCall,
  FeedLine,
  FeedMessage,
  FeedPerson,
} from './types';

/**
 * A day, as `2027-01-08`, a message by its id, or what was said in the call,
 * by the spoken line's id. A line the call hasn't got to yet is the call
 * itself.
 */
export type FeedPlace =
  { day: string } | { message: string } | { line: string };

export interface MessageFeedProps {
  /** Every message of the channel, its replies included, oldest first. */
  messages: FeedMessage[];
  people: FeedPerson[];
  /** The id of the person reading. */
  you: string;
  /** Shows this message and its replies, in place of the channel. */
  thread?: string;
  /** When they last read it, which places the line over what is new. */
  readUpTo?: number;
  /** The ids of the people typing. */
  typing?: string[];
  call?: FeedCall;
  /** Calls in the channel beside `call`, if it held more than one. */
  calls?: FeedCall[];
  /** Shows what was said and typed in the calls, with no card, day or other message. */
  isCallOnly?: boolean;
  /** What stands on a call's card, such as the ways into it. */
  callActions?: ReactNode | ((call: FeedCall) => ReactNode);
  /** The ids of the calls that are over but show their words as the feed comes up. */
  openCalls?: readonly string[];
  /** Called as the words of a call that's over show or fold. */
  onCallToggle?: (id: string, isOpen: boolean) => void;
  /** What came of a call that's over, on its entry, such as what was decided. */
  callSummary?: (call: FeedCall) => ReactNode;
  /** Draws who was in a call that's over, beside their names. */
  callPicture?: (call: FeedCall) => ReactNode;
  /** The time zone the days and times are written in. @defaultValue the browser's */
  timeZone?: string;
  /** The feed's name for a screen reader. @defaultValue 'Messages' */
  label?: string;
  /** Adds your reaction to a message, or takes it back. */
  onReact?: (messageId: string, emoji: string) => void;
  /** What stands over the first message, such as whose channel this is. */
  intro?: ReactNode;
  /** Changes the words of a message of yours. Left out, nothing offers to. */
  onEdit?: (messageId: string, text: string) => void;
  /**
   * Brings a day, a message or a spoken line into view and moves the focus
   * there, each time it's given a new object. A place the feed doesn't have
   * changes nothing, and so does a line when the feed was given no call.
   */
  goTo?: FeedPlace;
  /** Opens a message's replies. Left out, nothing offers to. */
  onOpenThread?: (messageId: string) => void;
  /** Opens a file sent with a message. Left out, a file is its name and size. */
  onOpenFile?: (
    file: Extract<FeedAttachment, { kind: 'file' }>,
    messageId: string
  ) => void;
  /** Draws a picture sent with a message, from its name. */
  renderPicture?: (
    picture: Extract<FeedAttachment, { kind: 'picture' }>
  ) => ReactNode;
  /**
   * Draws what stands under a message's words, such as the call it planned or
   * the question it put to the channel. Return nothing for any other message.
   */
  renderUnder?: (message: FeedMessage) => ReactNode;
  /**
   * Draws what was shown in the call. The feed never dims it: a screen
   * someone shares looks as it does on theirs, in either scheme.
   */
  renderShare?: (share: NonNullable<FeedCall['shares']>[number]) => ReactNode;
}

/** Messages by one person this close together share one name and picture. */
const TOGETHER_MS = 10 * 60_000;

/**
 * A mention's link is drawn as a tag, and any other link as Markdown's own.
 * The tag writes the name itself, since a link's text ends in the words it
 * has for its new tab.
 */
const linkParts = (people: FeedPerson[]): MarkdownComponents => ({
  a: ({ href, children, title, target, rel }) => {
    const person = people.find(({ id }) => mentionOf(id) === href);
    return person ? (
      <Span
        className="message-feed-mention"
        textWeight="semibold"
        radius="small"
      >
        @{person.name}
      </Span>
    ) : (
      <Link
        href={href}
        title={title}
        target={target}
        rel={rel}
        textTransform="underlined"
      >
        {children}
      </Link>
    );
  },
});

/** Links go to other sites, or are the mentions this feed writes. */
const allowUrl = (url: URL) =>
  url.hash.startsWith(MENTION) || url.origin !== location.origin;

/** What stands where a person is missing from the list, as one who has left. */
const gone = (id: string): FeedPerson => ({ id, name: id, first: id });

function Picture({ person, size }: { person: FeedPerson; size: number }) {
  return (
    <span
      className="message-feed-picture"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {person.picture ?? <Avatar name={person.name} size={size} />}
    </span>
  );
}

/** A day, or the line over what is new, across the feed. */
function Divider({
  children,
  isNew,
  day,
}: {
  children: ReactNode;
  isNew?: boolean;
  /** The day it opens, as `2027-01-08`. */
  day?: string;
}) {
  return (
    <div
      className={`message-feed-divider${isNew ? ' is-new' : ''}`}
      data-day={day}
    >
      <span className="message-feed-divider-mark" aria-hidden="true">
        {isNew && <Icon name="arrow-down" size="small" />}
      </span>
      <Title as="h3" textSize="6" mb="0">
        {children}
      </Title>
    </div>
  );
}

/** Everything a message needs from the feed around it. */
interface Around {
  you: string;
  person: (id: string) => FeedPerson;
  people: FeedPerson[];
  links: MarkdownComponents;
  time: (at: number) => string;
  timeFormat: Intl.DateTimeFormatOptions;
  lines: FeedLine[];
  replies: Map<string, FeedMessage[]>;
  isThread: boolean;
  /** The id of the message the visitor asked to see. */
  shown?: string;
  /** The id of the spoken line they asked to see. */
  shownLine?: string;
  props: MessageFeedProps;
}

function Reactions({
  message,
  around,
}: {
  message: FeedMessage;
  around: Around;
}) {
  const { onReact } = around.props;
  const reactions = message.reactions?.filter(r => r.who.length) ?? [];
  if (!reactions.length) return null;
  return (
    <Flex flexWrap="wrap" gap="1" mt="1" className="message-feed-reactions">
      {reactions.map(({ emoji, who }) => {
        const names = who
          .map(id => (id === around.you ? 'you' : around.person(id).first))
          .join(', ');
        const label = `${emojiName(emoji)}: ${names}`;
        const face = (
          <span aria-hidden="true">
            {emoji} {who.length}
          </span>
        );
        return (
          <Tooltip key={emoji} label={label} describesTrigger={false}>
            {onReact ? (
              <ToggleButton
                size="small"
                isRounded
                aria-label={label}
                pressed={who.includes(around.you)}
                onPressedChange={() => onReact(message.id, emoji)}
              >
                {face}
              </ToggleButton>
            ) : (
              <Tag isRounded tabIndex={0} aria-label={label} role="img">
                {face}
              </Tag>
            )}
          </Tooltip>
        );
      })}
    </Flex>
  );
}

function Attachment({
  item,
  messageId,
  props,
}: {
  item: FeedAttachment;
  messageId: string;
  props: MessageFeedProps;
}) {
  if (item.kind === 'file') {
    const { onOpenFile } = props;
    return (
      <FileCard
        className="message-feed-file"
        file={{ name: item.name, size: item.size }}
        onOpen={onOpenFile ? () => onOpenFile(item, messageId) : undefined}
      />
    );
  }
  if (item.kind === 'code') {
    return (
      <CodeBlock
        className="message-feed-code"
        title={item.name}
        language={item.language}
        code={item.code}
      />
    );
  }
  return (
    <div className="message-feed-drawing">
      {props.renderPicture?.(item) ?? (
        <Paragraph textColor="grey">{item.alt}</Paragraph>
      )}
    </div>
  );
}

/** One message someone typed. */
function Typed({
  message,
  isFirst,
  around,
}: {
  message: FeedMessage;
  /** Whether it starts a run by one person, with their name and picture. */
  isFirst: boolean;
  around: Around;
}) {
  const { onReact, onOpenThread, onEdit } = around.props;
  const writer = around.person(message.who);
  const quoted = around.lines.find(line => line.id === message.quotes);
  const replies = around.isThread ? [] : (around.replies.get(message.id) ?? []);
  const last = replies[replies.length - 1];
  const repliers = [...new Set(replies.map(reply => reply.who))];
  const content = useMemo(
    () => linkMentions(message.text, around.people),
    [message.text, around.people]
  );
  const canReply = onOpenThread && !around.isThread;
  const canEdit = onEdit && message.who === around.you;
  const [isEditing, setIsEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const stopEditing = () => {
    setIsEditing(false);
    // The buttons over the message come back with the words.
    requestAnimationFrame(() => editRef.current?.focus());
  };

  return (
    <ChatEntry
      className={`message-feed-entry${isFirst ? ' is-first' : ''}${around.shown === message.id ? ' is-shown' : ''}`}
      data-message={message.id}
      sender="assistant"
      nameAs="h4"
      name={writer.name}
      showName={isFirst}
      time={isFirst ? message.at : undefined}
      timeFormat={around.timeFormat}
      avatar={
        <span className="message-feed-side">
          {isFirst && <Picture person={writer} size={36} />}
        </span>
      }
    >
      {quoted && (
        <Paragraph className="message-feed-quote" textSize="7" mb="1">
          <Icon name="reply" size="small" />
          <span>
            {around.person(quoted.who).first} said, {clockTime(quoted.from)}{' '}
            <q>{quoted.text}</q>
          </span>
        </Paragraph>
      )}
      {isEditing && (
        <EditMessage
          text={message.text}
          onSave={text => {
            onEdit?.(message.id, text);
            stopEditing();
          }}
          onCancel={stopEditing}
        />
      )}
      {message.text && !isEditing && (
        <Markdown
          content={content}
          components={around.links}
          allowUrl={allowUrl}
          topHeadingAs="h5"
        />
      )}
      {message.isEdited && !isEditing && (
        <Span textSize="7" textColor="grey">
          Edited
        </Span>
      )}
      {message.attachments?.map((item, index) => (
        <Attachment
          key={index}
          item={item}
          messageId={message.id}
          props={around.props}
        />
      ))}
      {around.props.renderUnder?.(message)}
      <Reactions message={message} around={around} />
      {last && (
        <Flex alignItems="center" gap="2" mt="1" flexWrap="wrap">
          <span aria-hidden="true">
            <Avatars max={3} size={22}>
              {repliers.map(id => {
                const person = around.person(id);
                return (
                  <Avatar
                    key={id}
                    // Avatar draws a name's initials over any icon.
                    {...(person.picture
                      ? { icon: person.picture }
                      : { name: person.name })}
                    size={22}
                  />
                );
              })}
            </Avatars>
          </span>
          {onOpenThread ? (
            <Button
              size="small"
              color="ghost"
              px="1"
              onClick={() => onOpenThread(message.id)}
            >
              <Strong textColor="link" colorShade="on-scheme">
                {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
              </Strong>
              <Span visibility="sr-only"> to {writer.first}</Span>
            </Button>
          ) : (
            <Strong textSize="7">
              {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
            </Strong>
          )}
          <Span textSize="7" textColor="grey">
            last at {around.time(last.at)}
          </Span>
        </Flex>
      )}
      {(onReact || canReply || canEdit) && !isEditing && (
        <span className="message-feed-actions">
          {onReact && (
            <EmojiPicker
              position="bottom-right"
              onPick={emoji => {
                const mine = message.reactions
                  ?.find(r => r.emoji === emoji)
                  ?.who.includes(around.you);
                // Picking one you already chose leaves it chosen.
                if (!mine) onReact(message.id, emoji);
              }}
              trigger={
                <IconButton
                  size="small"
                  color="ghost"
                  icon={<Icon name="face-smile" size="small" />}
                  aria-label={`React to ${writer.first}`}
                />
              }
            />
          )}
          {canReply && (
            <IconButton
              size="small"
              color="ghost"
              icon={<Icon name="reply" size="small" />}
              aria-label={`Reply to ${writer.first}`}
              onClick={() => onOpenThread(message.id)}
            />
          )}
          {canEdit && (
            <IconButton
              ref={editRef}
              size="small"
              color="ghost"
              icon={<Icon name="pen" size="small" />}
              aria-label="Edit your message"
              onClick={() => setIsEditing(true)}
            />
          )}
        </span>
      )}
    </ChatEntry>
  );
}

/**
 * One line someone said. The wave beside it, the quote marks, the word "said"
 * and the serif each tell it from a typed message without color.
 */
function Spoken({
  line,
  isFirst,
  isShown,
  person,
}: {
  line: FeedLine;
  isFirst: boolean;
  /** Whether the visitor asked to see it. */
  isShown: boolean;
  person: FeedPerson;
}) {
  const isOver = line.isOver ?? true;
  const showName = isFirst || !isOver;
  return (
    <ChatEntry
      className={`message-feed-entry is-spoken${showName ? ' is-first' : ''}${isShown ? ' is-shown' : ''}`}
      data-line={line.id}
      sender="assistant"
      nameAs="h4"
      name={
        <>
          {person.first}{' '}
          <Span className="message-feed-said-at" textWeight="normal">
            said <span>{clockTime(line.from)}</span>
            {!isOver && (
              <span className="message-feed-speaking">
                <Bars /> Speaking now
              </span>
            )}
          </Span>
        </>
      }
      showName={showName}
      // What is said stays silent, inside a feed that reads new messages
      // out: the switch on the call has a voice of its own.
      aria-live="off"
      avatar={
        <span className="message-feed-side">
          {showName && <Picture person={person} size={28} />}
        </span>
      }
    >
      <p className="message-feed-voice">
        “{isOver ? line.text : (line.heard ?? '')}
        {isOver ? '”' : <span className="message-feed-caret" />}
      </p>
    </ChatEntry>
  );
}

const youLast = (names: string[]) =>
  [...names].sort((a, b) => Number(a === 'you') - Number(b === 'you'));

/** Everyone who was in a call, by name: "Greer and you". */
function namesOf(call: FeedCall, around: Around) {
  const names = (call.members ?? call.people.map(({ who }) => who)).map(who =>
    who === around.you ? 'you' : around.person(who).first
  );
  return listed(youLast(names));
}

/** A private call's place in the feed of someone who isn't in it. */
function Closed({ call, around }: { call: FeedCall; around: Around }) {
  return (
    <div className="message-feed-entry is-first message-feed-row">
      <span className="message-feed-side">
        <span className="message-feed-call-mark is-closed" aria-hidden="true">
          <Icon name="lock" size="small" />
        </span>
      </span>
      <div className="message-feed-grow">
        <ClosedCall call={call} names={namesOf(call, around)} />
      </div>
    </div>
  );
}

/**
 * A call: its card, what was said, what was shown, and what was typed
 * meanwhile. One that was over as the feed came up is folded into its entry.
 * One that ends in front of a reader stays open until they fold it.
 */
function Call({
  call,
  typed,
  newFrom,
  newSince,
  around,
}: {
  call: FeedCall;
  typed: FeedMessage[];
  /** When the first new message came, if the line over it belongs in the call. */
  newFrom?: number;
  newSince: string;
  around: Around;
}) {
  const {
    callActions,
    callSummary,
    callPicture,
    isCallOnly,
    goTo,
    openCalls,
    onCallToggle,
  } = around.props;
  const { id, isLive } = call;
  const wordsId = useId();
  const [isOpen, setIsOpen] = useState(
    () => isLive || Boolean(id && openCalls?.includes(id))
  );
  if (isLive && !isOpen) setIsOpen(true);
  useEffect(() => {
    if (id && !isLive) onCallToggle?.(id, isOpen);
  }, [id, isLive, isOpen, onCallToggle]);
  // Going to something in it opens it, each time the visitor asks.
  const [went, setWent] = useState<FeedPlace>();
  if (goTo !== went) {
    setWent(goTo);
    if (
      goTo &&
      (('message' in goTo && typed.some(({ id }) => id === goTo.message)) ||
        ('line' in goTo && call.lines.some(({ id }) => id === goTo.line)))
    )
      setIsOpen(true);
  }
  const isFolded = !isOpen && !isCallOnly;
  const entryRef = useRef<HTMLDivElement>(null);
  const [isRead, setIsRead] = useState(false);
  // The lines over by the time the visitor asked, which aren't read again.
  const [before, setBefore] = useState<Set<string>>(new Set());
  const over = call.lines.filter(line => line.isOver ?? true);
  const spoken = isRead
    ? over
        .filter(line => !before.has(line.id))
        .map(line => ({
          id: line.id,
          text: `${around.person(line.who).first} said: ${line.text}`,
        }))
    : [];
  const actions =
    typeof callActions === 'function' ? callActions(call) : callActions;
  const nameOf = (who: string) =>
    who === around.you ? 'you' : around.person(who).first;
  const talkers = [...new Set(call.lines.map(({ who }) => who))];
  const items = [
    ...(newFrom === undefined || isFolded
      ? []
      : [{ at: (newFrom - call.openedAt) / 1000, isNew: true }]),
    ...call.lines.map(line => ({ at: line.from, line })),
    ...(call.shares ?? []).map(share => ({ at: share.from, share })),
    ...typed.map(message => ({
      at: (message.at - call.openedAt) / 1000,
      message,
    })),
  ].sort((a, b) => a.at - b.at);

  return (
    <section
      className={`message-feed-call${call.isLive ? ' is-live' : ''}${isFolded ? ' is-folded' : ''}`}
      aria-label={`Call: ${call.title}`}
      data-call=""
    >
      <Wave />
      {isFolded && newFrom !== undefined && <Divider isNew>{newSince}</Divider>}
      {!isCallOnly && !call.isLive && (
        <div
          className="message-feed-entry is-first message-feed-row"
          ref={entryRef}
        >
          <span className="message-feed-side">
            <span className="message-feed-call-mark is-over" aria-hidden="true">
              <Icon name="phone" size="small" />
            </span>
          </span>
          <div className="message-feed-grow">
            <EndedCall
              call={call}
              endedAt={around.time(call.openedAt + call.seconds * 1000)}
              talked={youLast(talkers.map(nameOf))}
              followed={youLast(
                (call.members ?? [])
                  .filter(who => !talkers.includes(who))
                  .map(nameOf)
              )}
              picture={callPicture?.(call)}
              summary={callSummary?.(call)}
              actions={
                <>
                  {actions}
                  <Button
                    size="small"
                    color="ghost"
                    aria-expanded={isOpen}
                    aria-controls={wordsId}
                    onClick={() => setIsOpen(!isOpen)}
                  >
                    <Icon name="quote-left" size="small" />
                    <span>{isOpen ? 'Hide the words' : 'Show the words'}</span>
                  </Button>
                </>
              }
            />
          </div>
        </div>
      )}
      {!isCallOnly && call.isLive && (
        <div className="message-feed-entry is-first message-feed-row">
          <span className="message-feed-side">
            <span className="message-feed-call-mark" aria-hidden="true">
              <Bars />
            </span>
          </span>
          <div className="message-feed-grow">
            <CallCard
              call={call}
              openedBy={around.person(call.openedBy).name}
              openedAt={around.time(call.openedAt)}
              readers={namesOf(call, around)}
              actions={actions}
            />
            <ToggleButton
              size="small"
              pressed={isRead}
              onPressedChange={next => {
                setBefore(new Set(over.map(line => line.id)));
                setIsRead(next);
              }}
              className="message-feed-read-out"
            >
              Screen reader: read out what is said
            </ToggleButton>
          </div>
        </div>
      )}
      <div id={wordsId} hidden={isFolded}>
        {!isFolded &&
          items.map((item, index) => {
            const previous = items[index - 1];
            if ('isNew' in item) {
              return (
                <Divider key="new" isNew>
                  {newSince}
                </Divider>
              );
            }
            if ('line' in item) {
              return (
                <Spoken
                  key={`line-${item.line.id}`}
                  line={item.line}
                  isShown={around.shownLine === item.line.id}
                  isFirst={
                    !(
                      previous &&
                      'line' in previous &&
                      previous.line.who === item.line.who
                    )
                  }
                  person={around.person(item.line.who)}
                />
              );
            }
            if ('share' in item) {
              const { share } = item;
              return (
                <div
                  key={`share-${share.id}`}
                  className="message-feed-entry is-first message-feed-row"
                  aria-live="off"
                >
                  <span className="message-feed-side">
                    <span
                      className="message-feed-share-mark"
                      aria-hidden="true"
                    >
                      <Icon name="display" size="small" />
                    </span>
                  </span>
                  <div className="message-feed-grow">
                    <Paragraph textSize="7" mb="1">
                      {around.person(share.who).first} showed {share.what}
                    </Paragraph>
                    {around.props.renderShare && (
                      <div className="message-feed-share">
                        {around.props.renderShare(share)}
                      </div>
                    )}
                  </div>
                </div>
              );
            }
            return (
              <Typed
                key={`message-${item.message.id}`}
                message={item.message}
                isFirst
                around={around}
              />
            );
          })}
        {!isCallOnly && !call.isLive && isOpen && items.length > 0 && (
          <div className="message-feed-entry is-first message-feed-row">
            <span className="message-feed-side" />
            <Flex alignItems="center" flexWrap="wrap" gap="2">
              <Span textWeight="semibold">The call is over.</Span>
              {actions}
              <Button
                size="small"
                color="ghost"
                onClick={() => {
                  setIsOpen(false);
                  // What was pressed goes with the words, so the entry takes over.
                  const entry = entryRef.current;
                  requestAnimationFrame(() => {
                    entry?.scrollIntoView({ block: 'nearest' });
                    entry
                      ?.querySelector<HTMLElement>('[aria-expanded]')
                      ?.focus({ preventScroll: true });
                  });
                }}
              >
                Hide the words
              </Button>
            </Flex>
          </div>
        )}
      </div>
      <StatusRegion items={spoken} describe={item => item.text} />
    </section>
  );
}

/** The feed. It fills the height it's given and scrolls inside it. */
export function MessageFeed(props: MessageFeedProps) {
  const {
    messages,
    people,
    you,
    thread,
    readUpTo,
    typing = [],
    call,
    calls: others,
    timeZone,
    label = 'Messages',
    goTo,
  } = props;

  // The one ChatEntry writes its times for: a LocaleProvider's, else the
  // browser's.
  const { locale } = useLocale();
  const formats = useMemo(() => {
    const day = new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone,
    });
    const time = new Intl.DateTimeFormat(locale, {
      timeStyle: 'short',
      timeZone,
    });
    // The day as an address or a date input writes it, whatever the locale.
    const iso = new Intl.DateTimeFormat('en-CA', {
      dateStyle: 'short',
      timeZone,
    });
    return {
      iso: (at: number) => iso.format(at),
      day: (at: number) => day.format(at),
      time: (at: number) => time.format(at),
    };
  }, [locale, timeZone]);
  const timeFormat = useMemo<Intl.DateTimeFormatOptions>(
    () => ({ timeStyle: 'short', timeZone }),
    [timeZone]
  );
  const byId = useMemo(
    () => new Map(people.map(person => [person.id, person])),
    [people]
  );
  const links = useMemo(() => linkParts(people), [people]);
  const replies = useMemo(() => {
    const map = new Map<string, FeedMessage[]>();
    for (const message of messages) {
      if (!message.thread) continue;
      map.set(message.thread, [...(map.get(message.thread) ?? []), message]);
    }
    return map;
  }, [messages]);

  const around: Around = {
    you,
    person: id => byId.get(id) ?? gone(id),
    people,
    links,
    time: formats.time,
    timeFormat,
    lines: [...(others ?? []), ...(call ? [call] : [])].flatMap(
      ({ lines }) => lines
    ),
    replies,
    isThread: thread !== undefined,
    shown: goTo && 'message' in goTo ? goTo.message : undefined,
    shownLine: goTo && 'line' in goTo ? goTo.line : undefined,
    props,
  };

  const shown = messages.filter(message =>
    thread
      ? message.id === thread || message.thread === thread
      : !message.thread
  );
  // A call holds what was typed while it ran, among what was said.
  const calls = thread
    ? []
    : [...(others ?? []), ...(call ? [call] : [])].sort(
        (a, b) => a.openedAt - b.openedAt
      );
  const callWith = ({ at, call: id }: FeedMessage) => {
    const open = calls.filter(
      one =>
        (one.canRead ?? true) &&
        at >= one.openedAt &&
        (one.isLive || at < one.openedAt + one.seconds * 1000)
    );
    return (
      open.find(one => id !== undefined && one.id === id) ??
      // What is typed beside a private call is the channel's, and not in it.
      open.findLast(one => !one.isPrivate)
    );
  };

  const parts: ReactNode[] = [];
  let day = '';
  let previous: FeedMessage | undefined;
  // The line over what is new goes before the first message that is, among
  // what was typed in the call only if you had read up to there.
  const firstNew =
    readUpTo === undefined || thread
      ? undefined
      : shown.find(message => message.at > readUpTo && message.who !== you);
  const newCall = firstNew && callWith(firstNew);
  const isNewInCall =
    newCall !== undefined &&
    readUpTo !== undefined &&
    readUpTo >= newCall.openedAt;
  const newSince =
    readUpTo === undefined ? '' : `New since ${formats.time(readUpTo)}`;
  const mark = () => {
    previous = undefined;
    parts.push(
      <Divider key="new" isNew>
        {newSince}
      </Divider>
    );
  };
  const start = (at: number) => {
    const next = formats.day(at);
    if (next !== day) {
      day = next;
      previous = undefined;
      if (!thread && !props.isCallOnly)
        parts.push(
          <Divider key={`day-${next}`} day={formats.iso(at)}>
            {next}
          </Divider>
        );
    }
  };
  let drawn = 0;
  /** Draws each call that opened by `at` and isn't there yet. */
  const drawCalls = (at: number) => {
    for (; drawn < calls.length && calls[drawn].openedAt <= at; drawn += 1) {
      const one = calls[drawn];
      const key = `call-${one.id ?? one.openedAt}`;
      const isNew = one === newCall;
      start(one.openedAt);
      if (isNew && !isNewInCall) mark();
      parts.push(
        (one.canRead ?? true) ? (
          <Call
            // Another call starts with its own switch for reading it out.
            key={key}
            call={one}
            typed={shown.filter(message => callWith(message) === one)}
            newFrom={isNew && isNewInCall ? firstNew?.at : undefined}
            newSince={newSince}
            around={around}
          />
        ) : (
          <Closed key={key} call={one} around={around} />
        )
      );
      previous = undefined;
    }
  };
  for (const message of shown) {
    if (callWith(message) || props.isCallOnly) continue;
    drawCalls(message.at);
    start(message.at);
    if (message === firstNew) mark();
    parts.push(
      <Typed
        key={`message-${message.id}`}
        message={message}
        isFirst={
          !previous ||
          previous.who !== message.who ||
          message.at - previous.at > TOGETHER_MS ||
          message.quotes !== undefined
        }
        around={around}
      />
    );
    previous = message;
    // A message and its replies have how many there are between them.
    if (message.id === thread && shown.length > 1) {
      previous = undefined;
      parts.push(
        <div key="count" className="message-feed-count">
          {shown.length - 1} {shown.length === 2 ? 'reply' : 'replies'}
        </div>
      );
    }
  }
  drawCalls(Infinity);

  // What you send comes into view, wherever you had scrolled to: a message of
  // yours after every one that was there, and not an older one that a deleted
  // message or a loaded page of history leaves as your last. The feed follows
  // everyone else's only while you're at its end.
  const endRef = useRef<HTMLDivElement>(null);
  const mine = shown.filter(message => message.who === you).pop();
  const newest = shown.reduce((at, message) => Math.max(at, message.at), 0);
  const seenRef = useRef({ mine: mine?.id, newest });
  useEffect(() => {
    const seen = seenRef.current;
    seenRef.current = { mine: mine?.id, newest };
    if (mine && mine.id !== seen.mine && mine.at >= seen.newest)
      endRef.current?.scrollIntoView({ block: 'end' });
  }, [mine, newest]);

  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!goTo) return;
    const [[name, value]] = Object.entries(goTo) as [string, string][];
    const find = (place: string) =>
      rootRef.current?.querySelector<HTMLElement>(place);
    const exact = find(`[data-${name}="${CSS.escape(value)}"]`);
    // A line that isn't here yet will be said in the call that's on, or else it
    // was in the newest one.
    const calls =
      rootRef.current?.querySelectorAll<HTMLElement>('[data-call]') ?? [];
    const ofLine =
      [...calls].findLast(call => call.matches('.is-live')) ??
      [...calls].at(-1);
    const place = exact ?? (name === 'line' ? ofLine : undefined);
    if (!place) return;
    place.scrollIntoView({
      block: name === 'day' || !exact ? 'start' : 'center',
    });
    place.tabIndex = -1;
    place.focus({ preventScroll: true });
  }, [goTo]);

  const typists = typing.map(id => around.person(id).first);

  return (
    <div ref={rootRef} className={`message-feed${thread ? ' is-thread' : ''}`}>
      <ChatThread className="message-feed-thread" aria-label={label}>
        <div className="message-feed-messages">
          {!thread && !props.isCallOnly && props.intro}
          {parts}
          <div ref={endRef} className="message-feed-end" />
        </div>
      </ChatThread>
      <Block className="message-feed-typing" mb="0">
        {typists.length > 0 && (
          <>
            <span className="message-feed-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            {typists.length > 2
              ? 'Several people are typing'
              : `${typists.join(' and ')} ${typists.length > 1 ? 'are' : 'is'} typing`}
          </>
        )}
      </Block>
    </div>
  );
}
