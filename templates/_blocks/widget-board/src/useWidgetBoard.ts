/**
 * A board's state: the tiles it was left with, and a draft of them while
 * someone arranges it, which Done keeps and Cancel drops.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  newKey,
  readTiles,
  startTiles,
  writeTiles,
  type StartTile,
  type Tile,
} from './saved';
import type { Widget } from './widget';

/** Something to say aloud. Each has an id, so the same words can come twice. */
export interface Said {
  id: string;
  text: string;
}

export interface WidgetBoardOptions {
  /** Every widget the app has, in the order the picker lists them. */
  widgets: readonly Widget[];
  /** The board a person starts with. */
  start: readonly StartTile[];
  /** The name the board is kept under in this browser. */
  saveAs: string;
}

export interface WidgetBoardState {
  /** The name it's kept under, so another board starts afresh on the page. */
  saveAs: string;
  widgets: readonly Widget[];
  /** The tiles on show, in order: the draft's while it's being arranged. */
  tiles: readonly Tile[];
  isArranging: boolean;
  /** Whether it has been arranged since the page opened, so focus can go back. */
  wasArranged: boolean;
  arrange: () => void;
  /** Keeps the arrangement. */
  done: () => void;
  /** Puts the board back as it was. */
  cancel: () => void;
  /** Lays out the board a person starts with. Cancel still undoes it. */
  startOver: () => void;
  /** Puts a widget at the end, and gives its tile's key. */
  add: (widget: Widget) => string;
  remove: (key: string) => void;
  /** Moves a tile so it has this place, counted from 0. */
  move: (key: string, to: number) => void;
  /** Changes a tile's size, its settings or both. */
  change: (key: string, to: Partial<Pick<Tile, 'size' | 'settings'>>) => void;
  /** Says something aloud through the board. */
  say: (text: string) => void;
  said: readonly Said[];
}

const load = (saveAs: string) => {
  // A browser that keeps nothing for the page throws instead of answering.
  try {
    return readTiles(window.localStorage.getItem(saveAs));
  } catch {
    return undefined;
  }
};
const keep = (saveAs: string, tiles: readonly Tile[]) => {
  try {
    window.localStorage.setItem(saveAs, writeTiles(tiles));
  } catch {
    // The board still holds until the page closes.
  }
};

export function useWidgetBoard({
  widgets,
  start,
  saveAs,
}: WidgetBoardOptions): WidgetBoardState {
  const [kept, setKept] = useState<readonly Tile[]>(
    () => load(saveAs) ?? startTiles(start, widgets)
  );
  const [draft, setDraft] = useState<readonly Tile[]>();
  // Another name is another board, so one person's is never saved as another's.
  const [loaded, setLoaded] = useState(saveAs);
  if (loaded !== saveAs) {
    setLoaded(saveAs);
    setKept(load(saveAs) ?? startTiles(start, widgets));
    setDraft(undefined);
  }
  const [wasArranged, setWasArranged] = useState(false);
  const [said, setSaid] = useState<readonly Said[]>([]);
  const linesRef = useRef(0);

  // The board changed in another tab shows here too, unless it's being arranged.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      // No key at all means the other tab cleared everything.
      if (event.key !== null && event.key !== saveAs) return;
      setKept(readTiles(event.newValue) ?? startTiles(start, widgets));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [saveAs, start, widgets]);

  const say = useCallback((words: string) => {
    linesRef.current += 1;
    const line = { id: String(linesRef.current), text: words };
    // The newest alone, so a key held down says where the tile got to.
    setSaid([line]);
  }, []);

  const tiles = draft ?? kept;
  // The newest tiles, so two changes before the next render both count.
  const tilesRef = useRef(tiles);
  useLayoutEffect(() => {
    tilesRef.current = tiles;
  }, [tiles]);

  return useMemo(() => {
    // Away from arranging, a change is kept at once.
    const put = (next: readonly Tile[]) => {
      tilesRef.current = next;
      if (draft) {
        setDraft(next);
        return;
      }
      setKept(next);
      keep(saveAs, next);
    };
    const end = () => {
      setDraft(undefined);
      setWasArranged(true);
    };
    return {
      saveAs,
      widgets,
      tiles,
      isArranging: draft !== undefined,
      wasArranged,
      arrange: () => setDraft(kept),
      done: () => {
        if (draft) {
          setKept(draft);
          keep(saveAs, draft);
        }
        end();
        say('Done. Your board is as you arranged it.');
      },
      cancel: () => {
        end();
        say('Your board is as it was.');
      },
      startOver: () => {
        put(startTiles(start, widgets));
        say('The board it started with is back. Cancel undoes this.');
      },
      add: widget => {
        const key = newKey();
        const now = tilesRef.current;
        put([
          ...now,
          { key, widget: widget.id, size: widget.sizes[0], settings: {} },
        ]);
        say(`${widget.name} added, place ${now.length + 1}, the last.`);
        return key;
      },
      remove: key => 
        put(tilesRef.current.filter(tile => tile.key !== key)),
      move: (key, to) => {
        const now = tilesRef.current;
        const tile = now.find(one => one.key === key);
        if (!tile) return;
        const rest = now.filter(one => one !== tile);
        put([...rest.slice(0, to), tile, ...rest.slice(to)]);
      },
      change: (key, to) =>
        put(
          tilesRef.current.map(tile =>
            tile.key === key ? { ...tile, ...to } : tile
          )
        ),
      say,
      said,
    };
  }, [draft, kept, say, said, saveAs, start, tiles, wasArranged, widgets]);
}
