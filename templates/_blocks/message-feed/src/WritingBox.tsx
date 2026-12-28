import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  Avatar,
  Box,
  Icon,
  IconButton,
  Kbd,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  ToggleButton,
  Tooltip,
  useControlled,
} from '@allxsmith/bestax-bulma';
import { Composer } from '@allxsmith/bestax-ai';
import { EmojiPicker } from './EmojiPicker';
import { namedIn } from './mentions';
import type { FeedPerson } from './types';

export interface WritingBoxProps {
  /** Where it writes to: "Haywain launch". */
  to: string;
  /** The people `@` offers. */
  people: FeedPerson[];
  /** Sends the message. `mentions` are the ids of the people it names. */
  onSend: (message: {
    text: string;
    files: File[];
    mentions: string[];
  }) => void;
  value?: string;
  onChange?: (text: string) => void;
  /** Whether files can go with it. @defaultValue true */
  allowFiles?: boolean;
  /** The largest file, in bytes. */
  maxSize?: number;
}

/** The person being looked up: the words after an `@` just before the caret. */
function lookUp(text: string, caret: number) {
  const found = /(?:^|[\s(])@([\p{L}\p{M}'’-]*(?: [\p{L}\p{M}'’-]*)?)$/u.exec(
    text.slice(0, caret)
  );
  return found ? { at: caret - found[1].length - 1, words: found[1] } : null;
}

const MOST = 6;

const FORMATS: { icon: string; name: string; mark?: string; line?: string }[] =
  [
    { icon: 'bold', name: 'Bold', mark: '**' },
    { icon: 'italic', name: 'Italic', mark: '*' },
    { icon: 'strikethrough', name: 'Strikethrough', mark: '~~' },
    { icon: 'code', name: 'Code', mark: '`' },
    { icon: 'list-ul', name: 'List', line: '- ' },
    { icon: 'list-ol', name: 'Numbered list', line: '1. ' },
    { icon: 'quote-left', name: 'Quote', line: '> ' },
  ];

/** A name with the words that found it marked. */
function Found({ name, words }: { name: string; words: string }) {
  const at = name.toLowerCase().indexOf(words.toLowerCase());
  if (!words || at < 0) return <>{name}</>;
  return (
    <>
      {name.slice(0, at)}
      <Strong>{name.slice(at, at + words.length)}</Strong>
      {name.slice(at + words.length)}
    </>
  );
}

type ToolButtonProps = { icon: string; name: string } & Omit<
  ComponentPropsWithoutRef<'button'>,
  'color' | 'aria-label' | 'aria-labelledby'
>;

/** A button under the text. Popover hands its trigger more props, so it takes any. */
function ToolButton({ icon, name, ...props }: ToolButtonProps) {
  return (
    <IconButton
      {...props}
      size="small"
      icon={<Icon name={icon} size="small" />}
      aria-label={name}
    />
  );
}

const Tip = ({ name, children }: { name: string; children: ReactNode }) => (
  <Tooltip label={name} describesTrigger={false}>
    {children}
  </Tooltip>
);

/**
 * The box a message is written in: Composer, with a list of people after
 * typing `@`, an emoji picker, and buttons that write markdown round what's
 * selected. The focus stays in the text while the list of people is open:
 * the arrow keys move through it, Enter or Tab picks, and Escape closes it.
 */
export function WritingBox({
  to,
  people,
  onSend,
  value,
  onChange,
  allowFiles = true,
  maxSize,
}: WritingBoxProps) {
  const [text, setOwnText] = useControlled(value, '');
  const [caret, setCaret] = useState(0);
  const [isFormatting, setIsFormatting] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  // The `@` the visitor pressed Escape on, which stays closed.
  const [closedAt, setClosedAt] = useState<number | null>(null);
  const [picked, setPicked] = useState(0);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const listId = useId();

  const setText = (next: string) => {
    setOwnText(next);
    onChange?.(next);
  };

  const looking = isFocused ? lookUp(text, caret) : null;
  const found =
    looking && looking.at !== closedAt
      ? people
          .filter(person =>
            person.name
              .toLowerCase()
              .split(' ')
              .some((_, index, parts) =>
                parts
                  .slice(index)
                  .join(' ')
                  .startsWith(looking.words.toLowerCase())
              )
          )
          .slice(0, MOST)
      : [];
  const isOpen = found.length > 0;
  const index = Math.min(picked, found.length - 1);
  const said = isOpen
    ? `${found.length} ${found.length === 1 ? 'person' : 'people'} found`
    : '';
  const announcements = useMemo(
    () => (said ? [{ id: said, text: said }] : []),
    [said]
  );

  // Where a pick or a format leaves the caret. It's set as the text lands, so
  // a key pressed right after goes in the right place.
  const caretRef = useRef<[from: number, end: number] | null>(null);
  useLayoutEffect(() => {
    const place = caretRef.current;
    const box = textRef.current;
    if (!place || !box) return;
    caretRef.current = null;
    box.focus();
    box.setSelectionRange(...place);
  });

  /** Puts `next` in the box with the caret, or a selection, where it belongs. */
  const write = (next: string, from: number, end = from) => {
    setText(next);
    setCaret(end);
    caretRef.current = [from, end];
    // Closing the emoji picker hands the focus back to its button, after this.
    requestAnimationFrame(() => textRef.current?.focus());
  };
  const selection = () => {
    const box = textRef.current;
    return [
      box?.selectionStart ?? text.length,
      box?.selectionEnd ?? text.length,
    ];
  };
  const insert = (words: string) => {
    const [from, end] = selection();
    write(text.slice(0, from) + words + text.slice(end), from + words.length);
  };
  const pickPerson = (person: FeedPerson) => {
    if (!looking) return;
    const name = `@${person.name} `;
    const rest = text.slice(caret).replace(/^ /, '');
    write(text.slice(0, looking.at) + name + rest, looking.at + name.length);
    setPicked(0);
  };
  const mentionSomeone = () => {
    const [from] = selection();
    const before = text.slice(0, from);
    insert(before && !/\s$/.test(before) ? ' @' : '@');
    setClosedAt(null);
  };
  const format = ({ mark, line }: (typeof FORMATS)[number]) => {
    const [from, end] = selection();
    if (mark) {
      const inside = text.slice(from, end);
      write(
        text.slice(0, from) + mark + inside + mark + text.slice(end),
        from + mark.length,
        end + mark.length
      );
    } else if (line) {
      const start = text.lastIndexOf('\n', from - 1) + 1;
      const lines = text
        .slice(start, end)
        .split('\n')
        .map(l => line + l);
      const next = lines.join('\n');
      write(text.slice(0, start) + next + text.slice(end), start + next.length);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Safari reports the Enter that ends a composed word after it, as 229.
    if (!isOpen || event.nativeEvent.isComposing || event.keyCode === 229)
      return;
    if (event.key === 'ArrowDown') setPicked((index + 1) % found.length);
    else if (event.key === 'ArrowUp')
      setPicked((index - 1 + found.length) % found.length);
    else if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey)
      pickPerson(found[index]);
    else if (event.key === 'Escape') setClosedAt(looking?.at ?? null);
    else return;
    event.preventDefault();
  };

  return (
    <div className="message-feed-writing">
      {isOpen && (
        <Box className="message-feed-people" p="2" mb="0">
          <Paragraph textSize="7" textColor="grey" px="2" mb="1">
            People in {to}
          </Paragraph>
          <div id={listId} role="listbox" aria-label={`People in ${to}`}>
            {found.map((person, i) => (
              // The text box keeps the focus and the keys, so an option is
              // no button, and a press on it doesn't take the focus either.
              <div
                key={person.id}
                id={`${listId}-${person.id}`}
                role="option"
                aria-selected={i === index}
                className="message-feed-person"
                onMouseDown={event => event.preventDefault()}
                onMouseEnter={() => setPicked(i)}
                onClick={() => pickPerson(person)}
              >
                <span className="message-feed-picture" aria-hidden="true">
                  {person.picture ?? <Avatar name={person.name} size={32} />}
                </span>
                <Span style={{ lineHeight: 1.25 }}>
                  <Found name={person.name} words={looking?.words ?? ''} />
                  {person.about && (
                    <Span display="block" textSize="7">
                      {person.about}
                    </Span>
                  )}
                </Span>
              </div>
            ))}
          </div>
          <Paragraph textSize="7" textColor="grey" px="2" mt="1" mb="0">
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move, <Kbd>Enter</Kbd> to pick,{' '}
            <Kbd>Esc</Kbd> to close
          </Paragraph>
        </Box>
      )}
      <StatusRegion items={announcements} describe={item => item.text} />
      {isFormatting && (
        <div
          className="message-feed-formats"
          role="group"
          aria-label="Formatting"
        >
          {FORMATS.map(f => (
            <Tip key={f.name} name={f.name}>
              <ToolButton
                icon={f.icon}
                name={f.name}
                onClick={() => format(f)}
              />
            </Tip>
          ))}
        </div>
      )}
      <Composer
        ref={textRef}
        value={text}
        onChange={next => {
          setText(next);
          setCaret(textRef.current?.selectionStart ?? next.length);
          setClosedAt(null);
          setPicked(0);
        }}
        placeholder={`Write to ${to}`}
        aria-label={`Write to ${to}`}
        aria-autocomplete="list"
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={
          isOpen ? `${listId}-${found[index].id}` : undefined
        }
        allowFiles={allowFiles}
        maxSize={maxSize}
        onKeyDown={onKeyDown}
        onSelect={event => setCaret(event.currentTarget.selectionStart)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onSubmit={({ text: words, files }) => {
          onSend({
            text: words.trim(),
            files,
            mentions: namedIn(words, people),
          });
          setClosedAt(null);
        }}
        toolbar={
          <>
            <Tip name="Formatting">
              <ToggleButton
                size="small"
                aria-label="Formatting"
                pressed={isFormatting}
                onPressedChange={setIsFormatting}
              >
                <Icon name="font" size="small" />
              </ToggleButton>
            </Tip>
            <Tip name="Mention someone">
              <ToolButton
                icon="at"
                name="Mention someone"
                onClick={mentionSomeone}
              />
            </Tip>
            <EmojiPicker
              trigger={<ToolButton icon="face-smile" name="Emoji" />}
              onPick={insert}
            />
          </>
        }
      />
    </div>
  );
}
