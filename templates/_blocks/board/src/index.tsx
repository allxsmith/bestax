/**
 * A board: columns of cards, each column with its count and a figure. A card
 * moves to another column by dragging it, or from the "Move to" menu on it,
 * which is the way there by keyboard, by touch and with a screen reader. A
 * phone shows one column at a time, behind tabs.
 */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type FocusEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Dropdown,
  Flex,
  Icon,
  Paragraph,
  ScrollArea,
  Span,
  StatusRegion,
  Tabs,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './board.css';

export type BoardTone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface BoardColumn<T> {
  /** Names the column: what `onMove` is given. */
  id: string;
  title: string;
  /** The color of the dot beside the title. Unset, it's gray. */
  tone?: BoardTone;
  /** The column's cards, in the order they show. */
  items: T[];
  /** How many the column holds, when it shows only some of them. */
  count?: number;
  /** A figure at the end of the heading, such as the column's total. */
  figure?: ReactNode;
  /** A line under the heading. */
  note?: ReactNode;
  /** What follows the cards, such as a button that shows the rest. */
  footer?: ReactNode;
  /** What a column with no cards says. Unset, "Nothing here". */
  empty?: ReactNode;
}

export interface BoardProps<T> {
  columns: BoardColumn<T>[];
  /** What the board is, for a screen reader: "Deals by stage". */
  label: string;
  getId: (item: T) => string;
  /** The card's name in its menu's label and in what a move says. */
  getName: (item: T) => string;
  /** What's on a card. */
  renderCard: (item: T, column: BoardColumn<T>) => ReactNode;
  /**
   * Called to move a card to another column. The page changes its `columns`,
   * and the board says the move aloud once it has. Return `false`, or a
   * promise of it, for a move that's turned down, so it isn't said later.
   * A move that takes time, such as a save, has to return its promise:
   * without one the board takes the move as made at once, and a column that
   * shows only some of its cards is judged by its count. Without `onMove`
   * nothing moves.
   */
  onMove?: (item: T, to: string) => void | boolean | Promise<void | boolean>;
  /** More for a card's menu, as `Dropdown.Item`s. */
  renderActions?: (item: T, column: BoardColumn<T>) => ReactNode;
  /** The column a phone shows. */
  phoneColumn?: string;
  /** The column a phone starts on. Unset, the first. */
  defaultPhoneColumn?: string;
  onPhoneColumnChange?: (id: string) => void;
  /** The narrowest a column gets before the board scrolls, a CSS length. */
  minColumnWidth?: string;
  /** The level of the columns' headings. */
  level?: 2 | 3 | 4;
}

/** A move the page was asked for and hasn't shown yet. */
interface Move {
  id: string;
  key: string;
  name: string;
  to: string;
  /** How many cards the column held when the move was asked for. */
  held: number;
  /** What the page's promise said, when it gave one. */
  answer?: 'waiting' | 'yes';
}

interface Said {
  id: string;
  text: string;
}

const countOf = <T,>(column: BoardColumn<T>) =>
  column.count ?? column.items.length;

const sayIt = (said: Said) => said.text;

export function Board<T>({
  columns,
  label,
  getId,
  getName,
  renderCard,
  onMove,
  renderActions,
  phoneColumn,
  defaultPhoneColumn,
  onPhoneColumnChange,
  minColumnWidth = '16rem',
  level = 2,
}: BoardProps<T>) {
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<Move[]>([]);
  const movesRef = useRef(0);
  const focusedRef = useRef<{ key: string; column: string; index: number }>(
    null
  );
  const [said, setSaid] = useState<Said[]>([]);
  const [dragged, setDragged] = useState<{ key: string; from: string }>();
  const [over, setOver] = useState<string>();
  const [ownPhone, setOwnPhone] = useState(defaultPhoneColumn);
  const wanted = phoneColumn ?? ownPhone;
  const shown = columns.find(c => c.id === wanted) ?? columns[0];

  const move = (item: T, to: BoardColumn<T>) => {
    if (!onMove) return;
    const key = getId(item);
    movesRef.current += 1;
    const id = String(movesRef.current);
    const held = countOf(to);
    const forget = () => setPending(now => now.filter(one => one.id !== id));
    const answer = onMove(item, to.id);
    const waits = answer instanceof Promise;
    setPending(now => [
      ...now.filter(one => one.key !== key),
      ...(answer === false
        ? []
        : [
            {
              id,
              key,
              name: getName(item),
              to: to.id,
              held,
              answer: waits ? ('waiting' as const) : undefined,
            },
          ]),
    ]);
    if (waits)
      answer.then(
        ok => {
          if (ok === false) forget();
          else
            setPending(now =>
              now.map(one => (one.id === id ? { ...one, answer: 'yes' } : one))
            );
        },
        (error: unknown) => {
          forget();
          throw error;
        }
      );
  };

  // A move is done once the page's columns show it, and its promise, if it
  // gave one, hasn't said no. Then it's said aloud. A column that shows only
  // some of its cards may keep the card out of sight, so one that left the
  // board has moved too, once the promise says so or, with no promise, once
  // that column's count goes up.
  const landed = pending.filter(({ key, to, held, answer }) => {
    const column = columns.find(c => c.id === to);
    if (!column || answer === 'waiting') return false;
    const on = columns.find(c => c.items.some(one => getId(one) === key));
    if (on) return on === column;
    return answer === 'yes' || countOf(column) > held;
  });
  if (landed.length) {
    setPending(pending.filter(one => !landed.includes(one)));
    // The last few stay, since a line that goes before it's read out is lost,
    // and each is read once.
    const news = landed.map(({ id, name, to }) => ({
      id,
      text: `Moved ${name} to ${columns.find(c => c.id === to)?.title}`,
    }));
    setSaid([...said, ...news].slice(-10));
  }

  // Focus leaves with a card that moves or goes. It follows a card that moved,
  // and otherwise goes to the card that took its place, then to the column:
  // its tab on a phone, its heading elsewhere. Focus that went anywhere else
  // by then stays there.
  useEffect(() => {
    const board = rootRef.current;
    const last = focusedRef.current;
    if (!board || !last) return;
    const active = board.ownerDocument.activeElement;
    if (active && active !== board.ownerDocument.body) return;
    const cards = [...board.querySelectorAll<HTMLElement>('[data-card]')];
    const moved = cards.find(card => card.dataset.card === last.key);
    const inPlace = cards.filter(card => card.dataset.column === last.column);
    const next = moved ?? inPlace[Math.min(last.index, inPlace.length - 1)];
    const at = columns.findIndex(c => c.id === last.column);
    const target = [
      next?.querySelector<HTMLElement>('.dropdown-trigger button'),
      board.querySelector<HTMLElement>('.board-tabs [aria-current]'),
      board.ownerDocument.getElementById(`${baseId}-${at}`),
    ].find(element => element?.offsetParent);
    focusedRef.current = null;
    target?.focus();
  }, [columns, baseId]);

  // Which card holds focus, for when it goes. Focus that leaves the board while
  // the card is still there forgets it.
  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const card = event.target.closest<HTMLElement>('[data-card]');
    const { card: key, column } = card?.dataset ?? {};
    focusedRef.current =
      key === undefined || column === undefined
        ? null
        : {
            key,
            column,
            index:
              columns
                .find(c => c.id === column)
                ?.items.findIndex(item => getId(item) === key) ?? 0,
          };
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const left = event.target;
    const was = focusedRef.current;
    requestAnimationFrame(() => {
      if (
        left.isConnected &&
        !rootRef.current?.contains(left.ownerDocument.activeElement) &&
        focusedRef.current === was
      )
        focusedRef.current = null;
    });
  };

  const drop = (event: DragEvent, column: BoardColumn<T>) => {
    event.preventDefault();
    const from = columns.find(c => c.id === dragged?.from);
    const item = from?.items.find(one => getId(one) === dragged?.key);
    setDragged(undefined);
    setOver(undefined);
    if (item !== undefined && column.id !== from?.id) move(item, column);
  };

  return (
    <div className="board" ref={rootRef} onFocus={onFocus} onBlur={onBlur}>
      <Tabs className="board-tabs" mb="4" displayTablet="none">
        <ul aria-label={label}>
          {columns.map(column => {
            const active = column === shown;
            return (
              <Tabs.Item key={column.id} active={active}>
                <a
                  href={`#${encodeURIComponent(column.id)}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={event => {
                    event.preventDefault();
                    setOwnPhone(column.id);
                    onPhoneColumnChange?.(column.id);
                  }}
                >
                  {column.title}
                  <Tag isRounded ml="2">
                    {countOf(column)}
                  </Tag>
                </a>
              </Tabs.Item>
            );
          })}
        </ul>
      </Tabs>
      <ScrollArea orientation="both" aria-label={label}>
        <div className="board-room">
          <div
            className="board-columns"
            style={
              {
                '--board-count': columns.length,
                '--board-min': minColumnWidth,
              } as CSSProperties
            }
          >
            {columns.map((column, at) => {
              const target =
                dragged !== undefined &&
                over === column.id &&
                dragged.from !== column.id;
              const headingId = `${baseId}-${at}`;
              return (
                <section
                  key={column.id}
                  aria-labelledby={headingId}
                  className={[
                    'board-column',
                    column === shown && 'is-shown',
                    target && 'is-target',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onDragOver={event => {
                    if (!dragged) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    if (over !== column.id) setOver(column.id);
                  }}
                  onDragLeave={event => {
                    const to = event.relatedTarget;
                    if (
                      !(to instanceof Node) ||
                      !event.currentTarget.contains(to)
                    )
                      setOver(now => (now === column.id ? undefined : now));
                  }}
                  onDrop={event => dragged && drop(event, column)}
                >
                  <Block mb="3" px="1">
                    <Flex alignItems="center" flexWrap="wrap" gap="1">
                      <Span
                        aria-hidden
                        className="board-dot"
                        bgColor={column.tone}
                      />
                      <Title
                        as={`h${level}` as 'h2' | 'h3' | 'h4'}
                        id={headingId}
                        tabIndex={-1}
                        textSize="6"
                        mb="0"
                        className="board-title"
                      >
                        {column.title}
                      </Title>
                      <Tag isRounded className="board-count">
                        {countOf(column)}
                      </Tag>
                      {column.figure !== undefined && (
                        <Span
                          className="board-figure"
                          textSize="7"
                          textWeight="semibold"
                          ml="auto"
                        >
                          {column.figure}
                        </Span>
                      )}
                    </Flex>
                    {column.note !== undefined && (
                      <Paragraph textSize="7" className="board-note">
                        {column.note}
                      </Paragraph>
                    )}
                  </Block>
                  {column.items.length ? (
                    <ul role="list" className="board-cards">
                      {column.items.map(item => {
                        const key = getId(item);
                        return (
                          <li
                            key={key}
                            data-card={key}
                            data-column={column.id}
                            className={
                              dragged?.key === key
                                ? 'board-item is-dragged'
                                : 'board-item'
                            }
                            draggable={onMove ? true : undefined}
                            onDragStart={
                              onMove &&
                              (event => {
                                event.dataTransfer.effectAllowed = 'move';
                                event.dataTransfer.setData(
                                  'text/plain',
                                  getName(item)
                                );
                                setDragged({ key, from: column.id });
                              })
                            }
                            onDragEnd={() => {
                              setDragged(undefined);
                              setOver(undefined);
                            }}
                          >
                            <Box p="4" mb="0" className="board-card">
                              {(onMove || renderActions) && (
                                <CardMenu name={getName(item)}>
                                  {onMove && (
                                    <MoveItems
                                      columns={columns}
                                      from={column.id}
                                      onPick={to => move(item, to)}
                                    />
                                  )}
                                  {onMove && renderActions && (
                                    <Dropdown.Divider />
                                  )}
                                  {renderActions?.(item, column)}
                                </CardMenu>
                              )}
                              {renderCard(item, column)}
                            </Box>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <Block mb="0" px="1" textSize="7">
                      {column.empty ?? 'Nothing here'}
                    </Block>
                  )}
                  {target && (
                    <Block aria-hidden mt="3" mb="0" className="board-drop">
                      <Icon name="arrow-down" /> Drop to move here
                    </Block>
                  )}
                  {column.footer && (
                    <Block mt="3" mb="0">
                      {column.footer}
                    </Block>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </ScrollArea>
      <StatusRegion items={said} describe={sayIt} />
    </div>
  );
}

/**
 * A card's menu. The board scrolls, which would cut the menu off where the
 * board ends too soon below it, so there the menu opens upward, and where
 * it doesn't fit that way either, the board grows while it's open.
 */
function CardMenu({ name, children }: { name: string; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  useLayoutEffect(() => {
    if (!open) return;
    const holder = rootRef.current?.closest<HTMLElement>('.board-room');
    const room = holder?.getBoundingClientRect();
    const button = rootRef.current?.getBoundingClientRect();
    const menu = rootRef.current
      ?.querySelector('.dropdown-menu')
      ?.getBoundingClientRect();
    if (!holder || !room || !button || !menu) return;
    if (button.bottom + menu.height <= room.bottom) return;
    if (button.top - menu.height >= room.top) {
      setUp(true);
      return;
    }
    holder.style.minHeight = `${Math.ceil(button.bottom + menu.height - room.top) + 8}px`;
    return () => {
      holder.style.minHeight = '';
    };
  }, [open]);
  return (
    <div className="board-menu" ref={rootRef}>
      <Dropdown
        right
        up={up}
        closeOnClick
        icon="ellipsis-vertical"
        label={`Actions for ${name}`}
        onActiveChange={next => {
          setOpen(next);
          setUp(false);
        }}
      >
        {children}
      </Dropdown>
    </div>
  );
}

function MoveItems<T>({
  columns,
  from,
  onPick,
}: {
  columns: BoardColumn<T>[];
  from: string;
  onPick: (to: BoardColumn<T>) => void;
}) {
  return (
    <>
      <Paragraph
        aria-hidden
        className="board-menu-label"
        textSize="7"
        textWeight="semibold"
        mb="1"
      >
        Move to
      </Paragraph>
      {columns.map(column => (
        <Dropdown.Item
          as="button"
          type="button"
          key={column.id}
          disabled={column.id === from}
          aria-label={`Move to ${column.title}`}
          onClick={() => onPick(column)}
        >
          <Flex alignItems="center" gap="1">
            <Span aria-hidden className="board-dot" bgColor={column.tone} />
            <Span flexGrow="1">{column.title}</Span>
            {column.id === from && <Icon name="check" />}
          </Flex>
        </Dropdown.Item>
      ))}
    </>
  );
}
