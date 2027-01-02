/**
 * Moving and resizing by mouse, pen or touch. Both start at a handle, follow
 * the pointer wherever it goes, scroll the page when it nears an edge, and
 * change nothing until the pointer lifts. Escape drops either.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { spanOf } from './saved';
import type { WidgetSize } from './widget';

/** How far the pointer goes before a press is a drag. */
const SLACK = 4;
/** How near the window's top or bottom a drag scrolls. */
const EDGE = 96;

/** Where a dragged tile would land: before or after another. */
export interface Landing {
  key: string;
  isAfter: boolean;
  /** Whether that tile takes the board's whole width, so the mark lies flat. */
  isRow: boolean;
}

export interface Dragging {
  key: string;
  landing?: Landing;
}

export interface Sizing {
  key: string;
  size: WidgetSize;
}

const isRtl = (element: Element) =>
  getComputedStyle(element).direction === 'rtl';

/** What scrolls the board: a panel around it, or else the page. */
const scrollerOf = (element: HTMLElement): Element => {
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (at === document.body || at === document.documentElement) break;
    if (
      /auto|scroll/.test(getComputedStyle(at).overflowY) &&
      at.scrollHeight > at.clientHeight
    )
      return at;
  }
  return document.scrollingElement ?? document.documentElement;
};

/** How many columns the board has at its width. */
export const columnsOf = (board: HTMLElement | null): number => {
  const grid = board?.querySelector('.widget-tiles');
  return grid
    ? getComputedStyle(grid).gridTemplateColumns.split(' ').length
    : 1;
};

/** The tile the pointer is on, or nearest to. */
function landingAt(
  board: HTMLElement,
  dragged: string,
  home: DOMRect,
  x: number,
  y: number
): Landing | undefined {
  const far = (box: DOMRect) =>
    Math.hypot(
      Math.max(box.left - x, 0, x - box.right),
      Math.max(box.top - y, 0, y - box.bottom)
    );
  let best = far(home);
  let found: HTMLElement | undefined;
  for (const tile of board.querySelectorAll<HTMLElement>('[data-tile]')) {
    if (tile.dataset.tile === dragged) continue;
    const away = far(tile.getBoundingClientRect());
    if (away < best) {
      best = away;
      found = tile;
    }
  }
  if (!found?.dataset.tile) return undefined;
  const box = found.getBoundingClientRect();
  const isRow = box.width > board.clientWidth * 0.9;
  const isAfter = isRow
    ? y > box.top + box.height / 2
    : x > box.left + box.width / 2 !== isRtl(board);
  return { key: found.dataset.tile, isAfter, isRow };
}

interface Options {
  boardRef: RefObject<HTMLElement | null>;
  /** A drag under way ends with the arranging. */
  isArranging: boolean;
  onLand: (key: string, landing: Landing) => void;
  onSize: (key: string, size: WidgetSize) => void;
}

interface Follow {
  /** Where the pointer is, and how far the board has scrolled under it. */
  move: (x: number, y: number, scrolled: number) => void;
  end: (isKept: boolean) => void;
}

export function useTileDrag({
  boardRef,
  isArranging,
  onLand,
  onSize,
}: Options) {
  const [dragging, setDragging] = useState<Dragging>();
  const [sizing, setSizing] = useState<Sizing>();
  const stopRef = useRef<() => void>(undefined);
  // The board can change while a tile is held, so its end goes to the newest.
  const endRef = useRef({ onLand, onSize });
  useLayoutEffect(() => {
    endRef.current = { onLand, onSize };
  });
  useEffect(() => () => stopRef.current?.(), [isArranging]);

  /** Follows one pointer from its press to its end. */
  const follow = useCallback(
    (event: ReactPointerEvent<HTMLElement>, start: () => Follow) => {
      if (event.button !== 0 || stopRef.current) return;
      const board = boardRef.current;
      if (!board) return;
      const { pointerId, clientX, clientY } = event;
      const scroller = scrollerOf(board);
      const first = scroller.scrollTop;
      // A tile held past the end would stretch the page, and it would never end.
      const last = Math.max(
        first,
        scroller.scrollHeight - scroller.clientHeight
      );
      let job: Follow | undefined;
      let at = { x: clientX, y: clientY };
      let frame = 0;
      event.currentTarget.setPointerCapture(pointerId);

      const move = () => job?.move(at.x, at.y, scroller.scrollTop - first);
      const onMove = (moved: PointerEvent) => {
        if (moved.pointerId !== pointerId) return;
        at = { x: moved.clientX, y: moved.clientY };
        if (!job) {
          if (Math.hypot(at.x - clientX, at.y - clientY) < SLACK) return;
          job = start();
          frame = requestAnimationFrame(scroll);
        }
        move();
      };
      const scroll = () => {
        const isPage = scroller === document.scrollingElement;
        const box = scroller.getBoundingClientRect();
        const head = isPage ? 0 : box.top;
        const foot = isPage ? window.innerHeight : box.bottom;
        const over = Math.max(0, at.y - (foot - EDGE));
        const under = Math.max(0, head + EDGE - at.y);
        const before = scroller.scrollTop;
        const to = Math.max(
          0,
          Math.min(last, before + Math.ceil((over - under) / 6))
        );
        if (to !== before) {
          scroller.scrollTo({ top: to, behavior: 'instant' });
          move();
        }
        frame = requestAnimationFrame(scroll);
      };
      // On the window, since the handle can go while it's held.
      const stop = (isKept: boolean) => {
        stopRef.current = undefined;
        cancelAnimationFrame(frame);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('keydown', onKey, true);
        job?.end(isKept);
      };
      const onUp = (up: PointerEvent) => {
        if (up.pointerId === pointerId) stop(true);
      };
      const onCancel = (gone: PointerEvent) => {
        if (gone.pointerId === pointerId) stop(false);
      };
      const onKey = (key: KeyboardEvent) => {
        if (key.key !== 'Escape' || !job) return;
        key.preventDefault();
        key.stopPropagation();
        stop(false);
      };
      stopRef.current = () => stop(false);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('keydown', onKey, true);
    },
    [boardRef]
  );

  const startMove = (event: ReactPointerEvent<HTMLElement>, key: string) => {
    const tile = event.currentTarget.closest<HTMLElement>('[data-tile]');
    const { clientX, clientY } = event;
    if (!tile) return;
    const first = tile.getBoundingClientRect();
    follow(event, () => {
      let landing: Landing | undefined;
      setDragging({ key });
      return {
        move: (x, y) => {
          const board = boardRef.current;
          if (!board) return;
          // Where the tile would be with nothing moving it, wherever the page
          // has scrolled to.
          tile.style.transform = '';
          const home = tile.getBoundingClientRect();
          // It stays within the page's width, or the page would grow sideways.
          const wanted = first.left + x - clientX;
          const room = document.documentElement.clientWidth - home.width;
          const left = Math.max(0, Math.min(room, wanted));
          const top = first.top + y - clientY;
          tile.style.transform = `translate(${left - home.left}px, ${top - home.top}px)`;
          const next = landingAt(board, key, home, x, y);
          if (
            next?.key === landing?.key &&
            next?.isAfter === landing?.isAfter &&
            next?.isRow === landing?.isRow
          )
            return;
          landing = next;
          setDragging({ key, landing });
        },
        end: isKept => {
          tile.style.transform = '';
          setDragging(undefined);
          if (isKept && landing) endRef.current.onLand(key, landing);
        },
      };
    });
  };

  const startSize = (
    event: ReactPointerEvent<HTMLElement>,
    key: string,
    from: WidgetSize,
    sizes: readonly WidgetSize[]
  ) => {
    const { clientX, clientY } = event;
    follow(event, () => {
      let size = from;
      setSizing({ key, size });
      return {
        move: (x, y, scrolled) => {
          const grid = boardRef.current?.querySelector('.widget-tiles');
          if (!grid) return;
          const style = getComputedStyle(grid);
          const columns = columnsOf(boardRef.current);
          const column = grid.clientWidth / columns;
          // `minmax(176px, auto)`, in pixels whatever unit it was set in.
          const row =
            Number.parseFloat(style.gridAutoRows.replace(/^[^\d.]+/, '')) ||
            176;
          const across = ((x - clientX) * (isRtl(grid) ? -1 : 1)) / column;
          const down = (y - clientY + scrolled) / row;
          const own = spanOf(from, columns);
          const far = (one: WidgetSize) => {
            const span = spanOf(one, columns);
            return Math.hypot(
              span[0] - own[0] - across,
              span[1] - own[1] - down
            );
          };
          const next = sizes.reduce(
            (best, one) => (far(one) < far(best) ? one : best),
            from
          );
          if (next === size) return;
          size = next;
          setSizing({ key, size });
        },
        end: isKept => {
          setSizing(undefined);
          if (isKept && size !== from) endRef.current.onSize(key, size);
        },
      };
    });
  };

  return { dragging, sizing, startMove, startSize };
}
