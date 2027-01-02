// What a visitor's browser keeps of their visit: what they posted, edited and
// reacted to, the channels they made, how far the day had got, and what they
// had read. It's written at once, since the page may be about to close. A real
// app would keep all of this on its server.
import type { SavedVisit } from '../blocks/scripted-team';

/** How far each channel is read, by its id, in milliseconds since the epoch. */
export type Reads = Record<string, number>;

const isVisit = (value: unknown): value is SavedVisit => {
  const { at, posts, marks } = (value ?? {}) as Partial<SavedVisit>;
  return typeof at === 'number' && Array.isArray(posts) && Array.isArray(marks);
};

const isReads = (value: unknown): value is Reads =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every(at => typeof at === 'number');

/** What a name holds, or nothing when it holds something else. */
function load(key: string): unknown {
  const found = localStorage.getItem(key);
  try {
    return JSON.parse(found ?? 'null');
  } catch {
    return null;
  }
}

/**
 * One account's visit, in this browser. What was written and what was read go
 * by names of their own, so a window that only reads never writes over what
 * was posted in another.
 */
export function openKeep(userId: string) {
  const visitKey = `humbrook:visit:${userId}`;
  const readsKey = `humbrook:reads:${userId}`;
  /**
   * The visit once storage has turned it away, which lasts as the page does,
   * and what is stored in its place.
   */
  let unkept: { visit: SavedVisit; stored: string | null } | undefined;
  const stored = () => {
    try {
      return localStorage.getItem(visitKey);
    } catch {
      return null;
    }
  };
  /** The visit as it's kept now, whichever window kept it. */
  const loadVisit = () => {
    // Another window may have kept the visit since, or started it again.
    if (unkept?.stored === stored()) return unkept?.visit;
    try {
      const found = load(visitKey);
      return isVisit(found) ? found : undefined;
    } catch {
      // Storage is blocked, so the visit starts afresh.
      return undefined;
    }
  };
  const loadReads = (): Reads => {
    try {
      const found = loadVisit() && load(readsKey);
      return isReads(found) ? found : {};
    } catch {
      return {};
    }
  };
  let reads = loadReads();
  const saveReads = (next: Reads) => {
    reads = next;
    if (!Object.keys(reads).length) return;
    // Another window may have read further, or in other channels.
    const all = loadReads();
    for (const [channel, at] of Object.entries(reads))
      all[channel] = Math.max(all[channel] ?? 0, at);
    try {
      // A visitor who only looked round starts the day at its start again.
      if (localStorage.getItem(visitKey))
        localStorage.setItem(readsKey, JSON.stringify(all));
    } catch {
      // Storage is blocked or full, so this lasts as long as the page.
    }
  };
  return {
    loadVisit,
    loadReads,
    saveReads,
    /** Whether storage took the visit the last time it was written. */
    isKept: () => unkept === undefined,
    saveVisit: (next: SavedVisit) => {
      try {
        if (next.posts.length || next.marks.length || next.channels?.length) {
          localStorage.setItem(visitKey, JSON.stringify(next));
        } else {
          localStorage.removeItem(visitKey);
          localStorage.removeItem(readsKey);
        }
        unkept = undefined;
      } catch {
        // Storage is blocked or full.
        unkept = { visit: next, stored: stored() };
      }
      saveReads(reads);
    },
  };
}

/**
 * Whether this browser would keep `size` more characters. It tries, since a
 * browser doesn't say how much room it has.
 */
export function hasRoomFor(size: number) {
  const key = 'humbrook:room';
  try {
    localStorage.setItem(key, 'x'.repeat(size));
    return true;
  } catch {
    return false;
  } finally {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage is blocked, so there's nothing to take out.
    }
  }
}

/** What the visitor lets the team see of them. */
export interface Seen {
  state: 'here' | 'quiet' | 'away';
  /** Whether it says what they're doing as well. */
  saysWhat: boolean;
}

const seenKey = (userId: string) => `humbrook:seen:${userId}`;

export function savedSeen(userId: string): Seen {
  try {
    const { state, saysWhat } = (load(seenKey(userId)) ?? {}) as Partial<Seen>;
    if (state === 'here' || state === 'quiet' || state === 'away')
      return { state, saysWhat: saysWhat === true };
  } catch {
    // Storage is blocked, so they're as they were to begin with.
  }
  // Nobody is shown beyond that they're around until they say so.
  return { state: 'here', saysWhat: false };
}

export function saveSeen(userId: string, seen: Seen) {
  try {
    localStorage.setItem(seenKey(userId), JSON.stringify(seen));
  } catch {
    // Storage is blocked, so the choice lasts as long as the page.
  }
}

const panesKey = (userId: string) => `humbrook:panes:${userId}`;

/** The width of the conversation and of the column beside it, in percent. */
export function savedPanes(userId: string): number[] {
  try {
    const sizes: unknown = JSON.parse(
      localStorage.getItem(panesKey(userId)) ?? 'null'
    );
    if (
      Array.isArray(sizes) &&
      sizes.length === 2 &&
      sizes.every(size => typeof size === 'number' && size > 0 && size < 100)
    )
      return sizes as number[];
  } catch {
    // Storage is blocked, so they start at their own sizes.
  }
  return [68, 32];
}

export function savePanes(userId: string, sizes: number[]) {
  try {
    localStorage.setItem(panesKey(userId), JSON.stringify(sizes));
  } catch {
    // Storage is blocked, so the sizes last as long as the page.
  }
}
