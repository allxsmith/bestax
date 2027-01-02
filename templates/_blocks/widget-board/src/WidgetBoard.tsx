/**
 * The tiles, and the tools on each while the board is being arranged: a handle
 * that moves it, its sizes, its settings and a way to take it off. Everything
 * the handle does is in a menu too.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  Box,
  Dropdown,
  EmptyState,
  Icon,
  IconButton,
  Span,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { focusIfLost } from '../lost-focus';
import { nextSize, sizeOf, type Tile } from './saved';
import { columnsOf, useTileDrag, type Landing } from './useTileDrag';
import type { Said, WidgetBoardState } from './useWidgetBoard';
import type { Widget, WidgetSize } from './widget';
import { WidgetBody, type HeadingLevel } from './WidgetBody';
import { SIZE_NAMES, WidgetSettings } from './WidgetSettings';
import './widget-board.css';

const sayIt = (said: Said) => said.text;

const WAYS = {
  ArrowRight: 'wider',
  ArrowLeft: 'narrower',
  ArrowDown: 'taller',
  ArrowUp: 'shorter',
} as const;

/** A menu's width and a little air, in pixels. */
const MENU = 184;

/** Where a tile lands a row up or down: the place of the nearest tile there. */
function placeInRow(board: HTMLElement, at: number, way: -1 | 1): number {
  const tiles = [...board.querySelectorAll<HTMLElement>('[data-tile]')];
  const own = tiles[at]?.getBoundingClientRect();
  if (!own) return at;
  const middle = own.left + own.width / 2;
  let best = way < 0 ? 0 : tiles.length - 1;
  let least = Infinity;
  tiles.forEach((tile, place) => {
    const box = tile.getBoundingClientRect();
    const gap = way < 0 ? own.top - box.bottom : box.top - own.bottom;
    if (gap < -1) return;
    const aside = Math.max(box.left - middle, 0, middle - box.right);
    const away = gap * 4 + aside;
    if (away < least) {
      least = away;
      best = place;
    }
  });
  return best;
}

interface ToolsProps {
  name: string;
  widget: Widget | undefined;
  size: WidgetSize;
  hasSettings: boolean;
  isFirst: boolean;
  isLast: boolean;
  onPlace: (by: -1 | 1) => void;
  onSize: (size: WidgetSize) => void;
  onSettings: () => void;
  onRemove: () => void;
}

/** A tile's menu. A narrow tile has one for everything, a wide one for its size and place. */
function ToolMenu({
  name,
  widget,
  size,
  hasSettings,
  isFirst,
  isLast,
  isWhole,
  onPlace,
  onSize,
  onSettings,
  onRemove,
}: ToolsProps & { isWhole: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isRight, setIsRight] = useState(true);
  const sizes = widget?.sizes ?? [];
  return (
    <Dropdown
      ref={rootRef}
      right={isRight}
      closeOnClick
      icon={isWhole ? 'ellipsis' : 'up-right-and-down-left-from-center'}
      label={isWhole ? `More for ${name}` : `Size and place of ${name}`}
      onActiveChange={isOpen => {
        const box = rootRef.current?.getBoundingClientRect();
        // It opens toward the side with room for it.
        if (isOpen && box) setIsRight(box.right > MENU);
      }}
    >
      {sizes.length > 1 &&
        sizes.map(one => (
          <Dropdown.Item
            key={one}
            as="button"
            role="menuitemradio"
            aria-checked={one === size}
            aria-current={false}
            active={one === size}
            onClick={() => onSize(one)}
          >
            {SIZE_NAMES[one]}
          </Dropdown.Item>
        ))}
      {sizes.length > 1 && <Dropdown.Divider />}
      <Dropdown.Item as="button" disabled={isFirst} onClick={() => onPlace(-1)}>
        Move earlier
      </Dropdown.Item>
      <Dropdown.Item as="button" disabled={isLast} onClick={() => onPlace(1)}>
        Move later
      </Dropdown.Item>
      {isWhole && <Dropdown.Divider />}
      {isWhole && hasSettings && (
        <Dropdown.Item as="button" onClick={onSettings}>
          Settings
        </Dropdown.Item>
      )}
      {isWhole && (
        <Dropdown.Item as="button" onClick={onRemove}>
          Remove
        </Dropdown.Item>
      )}
    </Dropdown>
  );
}

export interface WidgetBoardProps {
  board: WidgetBoardState;
  /** What the board is, for a screen reader: "Casey’s board". */
  label: string;
  /** The level of each tile's heading, one under the board's own. */
  headingLevel?: HeadingLevel;
}

/** The board: its tiles, and what arranges them. Another name is another board. */
export const WidgetBoard = (props: WidgetBoardProps) => (
  <Board key={props.board.saveAs} {...props} />
);

function Board({
  board,
  label,
  headingLevel = 3,
}: WidgetBoardProps) {
  const { tiles, widgets, isArranging, move, change, remove, say } = board;
  const hintId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [openKey, setOpenKey] = useState<string>();
  // The place of a tile that was taken off, for the focus it held.
  const goneRef = useRef<number>(undefined);

  const widgetOf = (tile: Tile) =>
    widgets.find(widget => widget.id === tile.widget);
  const plainName = (tile: Tile) =>
    names[tile.key] ?? widgetOf(tile)?.name ?? tile.widget;
  /** A name no other tile has, so each tool says which tile it's for. */
  const nameOf = (tile: Tile) => {
    const name = plainName(tile);
    const same = tiles.filter(one => plainName(one) === name);
    return same.length > 1 ? `${name} ${same.indexOf(tile) + 1}` : name;
  };
  const onName = useCallback(
    (key: string, name: string) =>
      setNames(before =>
        before[key] === name ? before : { ...before, [key]: name }
      ),
    []
  );

  const moveTo = (tile: Tile, to: number) => {
    const at = tiles.indexOf(tile);
    const place = Math.max(0, Math.min(tiles.length - 1, to));
    if (place === at) {
      say(
        `${nameOf(tile)} is already ${to < at || at === 0 ? 'first' : 'last'}.`
      );
      return;
    }
    move(tile.key, place);
    say(`${nameOf(tile)} moved to place ${place + 1} of ${tiles.length}.`);
  };
  const resize = (tile: Tile, size: WidgetSize) => {
    if (size === sizeOf(tile, widgetOf(tile))) return;
    change(tile.key, { size });
    say(`${nameOf(tile)} is now ${SIZE_NAMES[size].toLowerCase()}.`);
  };
  const takeOff = (tile: Tile) => {
    goneRef.current = tiles.indexOf(tile);
    remove(tile.key);
    say(`${nameOf(tile)} removed.`);
  };
  // The body is memoed, so what it's handed has to stay the same.
  const takeOffRef = useRef(takeOff);
  const tilesRef = useRef(tiles);
  useEffect(() => {
    takeOffRef.current = takeOff;
    tilesRef.current = tiles;
  });
  const onRemove = useCallback((key: string) => {
    const tile = tilesRef.current.find(one => one.key === key);
    if (tile) takeOffRef.current(tile);
  }, []);

  // The tile that took the place of one taken off gets the focus it held.
  useEffect(() => {
    const at = goneRef.current;
    if (at === undefined) return;
    goneRef.current = undefined;
    const all = rootRef.current?.querySelectorAll<HTMLElement>('[data-tile]');
    const next = all?.[Math.min(at, all.length - 1)];
    focusIfLost(
      next?.querySelector<HTMLElement>('.widget-handle') ??
        next ??
        rootRef.current
    );
  }, [tiles]);

  const { dragging, sizing, startMove, startSize } = useTileDrag({
    boardRef: rootRef,
    isArranging,
    onLand: (key: string, landing: Landing) => {
      const tile = tiles.find(one => one.key === key);
      if (!tile) return;
      const rest = tiles.filter(one => one !== tile);
      const beside = rest.findIndex(one => one.key === landing.key);
      // The one it was dropped beside went while it was held.
      if (beside < 0) return;
      const to = beside + (landing.isAfter ? 1 : 0);
      // Dropped beside itself, it hasn't moved.
      if (to !== tiles.indexOf(tile)) moveTo(tile, to);
    },
    onSize: (key, size) => {
      const tile = tiles.find(one => one.key === key);
      if (tile) resize(tile, size);
    },
  });

  const onHandleKey = (
    event: KeyboardEvent<HTMLButtonElement>,
    tile: Tile,
    size: WidgetSize
  ) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const at = tiles.indexOf(tile);
    const isRtl =
      getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      moveTo(tile, event.key === 'Home' ? 0 : tiles.length - 1);
      return;
    }
    if (!Object.hasOwn(WAYS, event.key)) return;
    event.preventDefault();
    let key = event.key as keyof typeof WAYS;
    if (isRtl < 0 && key === 'ArrowLeft') key = 'ArrowRight';
    else if (isRtl < 0 && key === 'ArrowRight') key = 'ArrowLeft';
    if (event.shiftKey) {
      const next = nextSize(
        widgetOf(tile)?.sizes ?? [],
        size,
        WAYS[key],
        columnsOf(rootRef.current)
      );
      if (next) resize(tile, next);
      else say(`${nameOf(tile)} can’t get ${WAYS[key]}.`);
      return;
    }
    if (key === 'ArrowLeft') moveTo(tile, at - 1);
    else if (key === 'ArrowRight') moveTo(tile, at + 1);
    else if (rootRef.current) {
      const way = key === 'ArrowUp' ? -1 : 1;
      const to = placeInRow(rootRef.current, at, way);
      moveTo(tile, to === at ? at + way : to);
    }
  };

  // A tile moved by a key or a menu stays in view.
  const movedRef = useRef(tiles);
  useEffect(() => {
    const before = movedRef.current;
    movedRef.current = tiles;
    if (!isArranging || before === tiles) return;
    document.activeElement
      ?.closest<HTMLElement>('.widget-board [data-tile]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [tiles, isArranging]);

  const opened = tiles.find(tile => tile.key === openKey);
  const openedWidget = opened && widgetOf(opened);

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      className={isArranging ? 'widget-board is-arranging' : 'widget-board'}
    >
      {tiles.length ? (
        <ul className="widget-tiles" role="list" aria-label={label}>
          {tiles.map((tile, at) => {
            const widget = widgetOf(tile);
            const name = nameOf(tile);
            const own = sizeOf(tile, widget);
            const size = sizing?.key === tile.key ? sizing.size : own;
            const landing =
              dragging?.landing?.key === tile.key
                ? dragging.landing
                : undefined;
            const isNarrow = size === 'small' || size === 'tall';
            const hasSettings =
              !!widget && Object.keys(widget.settings ?? {}).length > 0;
            const tools = {
              name,
              widget,
              size: own,
              hasSettings,
              isFirst: at === 0,
              isLast: at === tiles.length - 1,
              onPlace: (by: -1 | 1) => moveTo(tile, at + by),
              onSize: (next: WidgetSize) => resize(tile, next),
              onSettings: () => setOpenKey(tile.key),
              onRemove: () => takeOff(tile),
            };
            return (
              <li
                key={tile.key}
                data-tile={tile.key}
                data-size={size}
                tabIndex={-1}
                className={[
                  'widget-tile',
                  !widget && 'is-gone',
                  dragging?.key === tile.key && 'is-dragged',
                  sizing?.key === tile.key && 'is-sized',
                  landing && (landing.isAfter ? 'is-after' : 'is-before'),
                  landing?.isRow && 'is-row',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <Box
                  className="widget-box"
                  mb="0"
                  inert={isArranging}
                  aria-label={widget?.isFull ? name : undefined}
                  role={widget?.isFull ? 'group' : undefined}
                >
                  <WidgetBody
                    widget={widget}
                    tile={tile}
                    size={size}
                    level={headingLevel}
                    onName={onName}
                    onRemove={onRemove}
                  />
                </Box>
                {isArranging && (
                  <div
                    className="widget-tools"
                    role="group"
                    aria-label={`Arrange ${name}`}
                  >
                    <IconButton
                      className="widget-handle"
                      icon="grip-vertical"
                      aria-label={`Move ${name}`}
                      aria-describedby={hintId}
                      onPointerDown={event => startMove(event, tile.key)}
                      onKeyDown={event => onHandleKey(event, tile, own)}
                    />
                    <ToolMenu {...tools} isWhole={isNarrow} />
                    {!isNarrow && hasSettings && (
                      <IconButton
                        icon="sliders"
                        aria-label={`Settings of ${name}`}
                        onClick={tools.onSettings}
                      />
                    )}
                    {!isNarrow && (
                      <IconButton
                        icon="xmark"
                        aria-label={`Remove ${name}`}
                        onClick={tools.onRemove}
                      />
                    )}
                  </div>
                )}
                {isArranging && widget && widget.sizes.length > 1 && (
                  // For a pointer alone: Shift with the arrows, and the menu,
                  // are the way there by keyboard.
                  <span
                    className="widget-grip"
                    aria-hidden
                    onPointerDown={event =>
                      startSize(event, tile.key, own, widget.sizes)
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>
          <EmptyState.Indicator>
            <Icon name="table-cells-large" />
          </EmptyState.Indicator>
          <EmptyState.Title>Nothing on this board</EmptyState.Title>
          <EmptyState.Description>
            {isArranging
              ? 'Add a widget, or start over with the board it came with.'
              : 'Arrange it to add a widget.'}
          </EmptyState.Description>
        </EmptyState>
      )}
      <Span id={hintId} hidden>
        Arrow keys move it, Shift with the arrow keys resizes it, and Home and
        End take it to either end.
      </Span>
      {opened && openedWidget && (
        <WidgetSettings
          name={nameOf(opened)}
          widget={openedWidget}
          tile={opened}
          onClose={() => setOpenKey(undefined)}
          onSave={to => {
            change(opened.key, to);
            setOpenKey(undefined);
            say(`${nameOf(opened)} settings changed.`);
            // The button that opened this goes when the tile gets narrow.
            requestAnimationFrame(() => {
              const tile = rootRef.current?.querySelector(
                `[data-tile="${CSS.escape(opened.key)}"]`
              );
              focusIfLost(
                tile?.querySelector<HTMLElement>('.widget-handle') ?? null
              );
            });
          }}
        />
      )}
      <StatusRegion items={board.said} describe={sayIt} />
    </div>
  );
}
