import { useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import {
  Block,
  Button,
  Control,
  Input,
  Paragraph,
  Popover,
  type PopoverProps,
} from '@allxsmith/bestax-bulma';
import { emojiName, findEmoji } from './emoji';

/** The button an arrow key goes to, by where the buttons are on the page. */
function nextButton(from: HTMLElement, all: HTMLElement[], key: string) {
  const index = all.indexOf(from);
  if (key === 'ArrowRight') return all[index + 1];
  if (key === 'ArrowLeft') return all[index - 1];
  if (key === 'Home') return all[0];
  if (key === 'End') return all[all.length - 1];
  const here = from.getBoundingClientRect();
  const down = key === 'ArrowDown';
  const rows = all
    .map(button => ({ button, box: button.getBoundingClientRect() }))
    .filter(({ box }) =>
      down ? box.top >= here.bottom - 1 : box.bottom <= here.top + 1
    );
  if (!rows.length) return undefined;
  const tops = rows.map(({ box }) => box.top);
  const top = down ? Math.min(...tops) : Math.max(...tops);
  return rows
    .filter(({ box }) => Math.abs(box.top - top) < 1)
    .sort(
      (a, b) =>
        Math.abs(a.box.left - here.left) - Math.abs(b.box.left - here.left)
    )[0].button;
}

const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'];

/**
 * A button that opens a panel of emoji: a search, and a grid the arrow keys
 * move through. Enter in the search picks the first one found.
 */
export function EmojiPicker({
  trigger,
  onPick,
  position = 'top-left',
  onOpenChange,
}: {
  /** The button that opens it, such as an `IconButton`. */
  trigger: ReactElement;
  onPick: (emoji: string) => void;
  position?: PopoverProps['position'];
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<string>();
  const gridRef = useRef<HTMLDivElement>(null);
  const sets = findEmoji(query);
  const shown = sets.flatMap(set => set.emoji.map(([emoji]) => emoji));
  // The one Tab reaches: the last one the keys were on, else the first.
  const stop = current && shown.includes(current) ? current : shown[0];

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setQuery('');
      setCurrent(undefined);
    }
    onOpenChange?.(next);
  };
  const pick = (emoji: string) => {
    change(false);
    onPick(emoji);
  };
  const buttons = () => [
    ...(gridRef.current?.querySelectorAll('button') ?? []),
  ];
  const move = (event: KeyboardEvent<HTMLElement>) => {
    if (!KEYS.includes(event.key)) return;
    const all = buttons();
    event.preventDefault();
    nextButton(event.target as HTMLElement, all, event.key)?.focus();
  };

  return (
    <Popover
      trigger={trigger}
      open={open}
      onOpenChange={change}
      position={position}
      appendToBody
      ariaLabel="Emoji"
      contentClassName="message-feed-emoji"
    >
      <Popover.Body>
        <Control iconLeftName="magnifying-glass" iconLeftSize="small" mb="2">
          <Input
            type="search"
            size="small"
            aria-label="Find an emoji"
            placeholder="Find an emoji"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              // Safari reports the Enter that ends a composed word as 229.
              if (event.nativeEvent.isComposing || event.keyCode === 229)
                return;
              if (event.key === 'Enter' && shown[0]) {
                event.preventDefault();
                pick(shown[0]);
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                buttons()[0]?.focus();
              }
            }}
          />
        </Control>
        <div ref={gridRef} className="message-feed-emoji-sets" onKeyDown={move}>
          {sets.map(set => (
            <Block key={set.name} mb="1" role="group" aria-label={set.name}>
              <Paragraph textSize="7" textColor="grey" aria-hidden="true">
                {set.name}
              </Paragraph>
              <div className="message-feed-emoji-grid">
                {set.emoji.map(([emoji, name]) => (
                  <Button
                    key={emoji}
                    color="ghost"
                    aria-label={name}
                    tabIndex={emoji === stop ? 0 : -1}
                    onFocus={() => setCurrent(emoji)}
                    onMouseEnter={() => setCurrent(emoji)}
                    onClick={() => pick(emoji)}
                  >
                    {emoji}
                  </Button>
                ))}
              </div>
            </Block>
          ))}
        </div>
        {/* What the pointer or the keys are on, in words, for a sighted visitor. */}
        <Paragraph
          textSize="7"
          mb="0"
          role={shown.length ? undefined : 'status'}
        >
          {stop ? (
            <span aria-hidden="true">
              {stop} {emojiName(stop)}
            </span>
          ) : (
            `No emoji for “${query}”`
          )}
        </Paragraph>
      </Popover.Body>
    </Popover>
  );
}
