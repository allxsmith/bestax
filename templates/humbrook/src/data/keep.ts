// What a visitor's browser keeps of their visit: what they posted, edited and
// reacted to, how far the day had got, and what they had read. It's written
// at once, since the page may be about to close. A real app would keep all of
// this on its server.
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

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    // Storage is blocked, or holds something else: it starts afresh.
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
  const found = load(visitKey);
  const visit = isVisit(found) ? found : undefined;
  const read = visit && load(readsKey);
  let reads = isReads(read) ? read : {};
  const saveReads = (next: Reads) => {
    reads = next;
    try {
      // A visitor who only looked round starts the day at its start again.
      if (localStorage.getItem(visitKey))
        localStorage.setItem(readsKey, JSON.stringify(reads));
    } catch {
      // Storage is blocked or full, so this lasts as long as its window.
    }
  };
  return {
    visit,
    reads,
    saveReads,
    saveVisit: (next: SavedVisit) => {
      try {
        if (next.posts.length || next.marks.length) {
          localStorage.setItem(visitKey, JSON.stringify(next));
        } else {
          localStorage.removeItem(visitKey);
          localStorage.removeItem(readsKey);
        }
      } catch {
        // As above.
      }
      saveReads(reads);
    },
  };
}

const PANES = 'humbrook:panes';

/** The width of the conversation and of the column beside it, in percent. */
export function savedPanes(): number[] {
  try {
    const sizes: unknown = JSON.parse(localStorage.getItem(PANES) ?? 'null');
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

export function savePanes(sizes: number[]) {
  try {
    localStorage.setItem(PANES, JSON.stringify(sizes));
  } catch {
    // Storage is blocked, so the sizes last as long as the page.
  }
}
