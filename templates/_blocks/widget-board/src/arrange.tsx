/**
 * What stands around a board while it's arranged: the button that starts it,
 * the bar that ends it, and the picker that adds to it.
 */
import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Flex,
  Icon,
  IconButton,
  Input,
  Kbd,
  Modal,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../lost-focus';
import type { WidgetBoardState } from './useWidgetBoard';
import type { Widget } from './widget';
import { SIZE_NAMES } from './WidgetSettings';

/** Starts arranging. Focus comes back to it once that's done. */
export function ArrangeButton({ board }: { board: WidgetBoardState }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { wasArranged } = board;
  useEffect(() => {
    if (wasArranged) focusIfLost(ref.current);
  }, [wasArranged]);
  return (
    <Button ref={ref} onClick={board.arrange}>
      <Icon name="table-cells-large" />
      <span>Arrange</span>
    </Button>
  );
}

/**
 * The bar over a board being arranged. It stays at the top of the page as it
 * scrolls: set `--widget-bar-top` to the height of anything fixed above it,
 * and `--widget-bar-background` to a color of the page's own.
 */
export function ArrangeBar({
  board,
  name,
}: {
  board: WidgetBoardState;
  /** What's being arranged: "Casey’s board". */
  name: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The button that opened it has gone.
  useEffect(() => focusIfLost(ref.current), []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="region"
      aria-label={`Arranging ${name}`}
      className="widget-bar"
    >
      <Container>
        <Flex alignItems="center" gap="1">
          <Paragraph className="widget-bar-words" mb="0">
            <Strong>
              Arranging<Span className="widget-bar-name"> {name}</Span>.
            </Strong>{' '}
            <Span className="widget-bar-hint">
              Drag a handle, or focus it and use the <Kbd>arrow keys</Kbd> to
              move and <Kbd>Shift</Kbd> with them to resize.
            </Span>
          </Paragraph>
          <Button
            color="ghost"
            className="widget-bar-over"
            onClick={board.startOver}
          >
            Start over
          </Button>
          <Button onClick={board.cancel}>Cancel</Button>
          <Button color="primary" onClick={board.done}>
            Done
          </Button>
        </Flex>
      </Container>
    </div>
  );
}

const sizesOf = (widget: Widget) =>
  widget.sizes
    .map((size, at) => (at ? SIZE_NAMES[size].toLowerCase() : SIZE_NAMES[size]))
    .join(', ');

function PickerList({
  board,
  onAdd,
}: {
  board: WidgetBoardState;
  onAdd: (widget: Widget) => void;
}) {
  const [words, setWords] = useState('');
  const sought = words.trim().toLowerCase();
  const found = board.widgets.filter(widget =>
    `${widget.name} ${widget.about}`.toLowerCase().includes(sought)
  );
  return (
    <>
      <Input
        type="search"
        aria-label="Find a widget"
        placeholder="Find one"
        iconLeftName="magnifying-glass"
        value={words}
        onChange={event => setWords(event.target.value)}
      />
      {/* Always here, since a region that comes with its words isn't read out. */}
      <Paragraph mt={found.length ? '0' : '4'} role="status">
        {found.length
          ? ''
          : `No widget has “${words.trim()}” in its name or its line.`}
      </Paragraph>
      {found.length > 0 && (
        <ul className="widget-picker-list" role="list">
          {found.map(widget => (
            <li key={widget.id}>
              <Icon name={widget.icon} className="widget-picker-icon" />
              <div>
                <Paragraph textWeight="semibold" mb="0">
                  {widget.name}
                </Paragraph>
                <Paragraph textSize="7" mb="0">
                  {widget.about}
                </Paragraph>
                <Paragraph textSize="7" mb="0" className="widget-picker-note">
                  {board.tiles.some(tile => tile.widget === widget.id)
                    ? 'On your board'
                    : sizesOf(widget)}
                </Paragraph>
              </div>
              <IconButton
                icon="plus"
                aria-label={`Add ${widget.name}`}
                onClick={() => onAdd(widget)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Brings a tile that was just added into view, and hands it the focus if asked. */
const showTile = (key: string, isFocused: boolean) =>
  // A frame later, once the tile is there.
  requestAnimationFrame(() => {
    const tile = document.querySelector<HTMLElement>(
      `[data-tile="${CSS.escape(key)}"]`
    );
    tile?.scrollIntoView({ block: 'nearest' });
    if (isFocused) tile?.querySelector<HTMLElement>('.widget-handle')?.focus();
  });

/** The widgets there are, beside the board, each with a button that adds it. */
export function WidgetPicker({ board }: { board: WidgetBoardState }) {
  return (
    <aside aria-label="Add a widget">
      <Box mb="0">
        <Title as="h2" textSize="4" textWeight="semibold">
          Add a widget
        </Title>
        <PickerList
          board={board}
          onAdd={widget => showTile(board.add(widget), false)}
        />
      </Box>
    </aside>
  );
}

/** The same picker behind a button, for a page with no room beside the board. */
export function WidgetPickerButton({ board }: { board: WidgetBoardState }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        color="primary"
        size="medium"
        isFullwidth
        onClick={() => setIsOpen(true)}
      >
        <Icon name="plus" />
        <span>Add a widget</span>
      </Button>
      <Button
        className="widget-picker-over"
        color="ghost"
        isFullwidth
        mt="2"
        onClick={board.startOver}
      >
        Start over
      </Button>
      {isOpen && (
        <Modal
          active
          portal
          type="card"
          className="widget-dialog"
          modalCardTitle="Add a widget"
          onClose={() => setIsOpen(false)}
        >
          <PickerList
            board={board}
            onAdd={widget => {
              const key = board.add(widget);
              setIsOpen(false);
              showTile(key, true);
            }}
          />
        </Modal>
      )}
    </>
  );
}
