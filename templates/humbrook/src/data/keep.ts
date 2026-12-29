// What a visitor's browser keeps of their visit: what they posted, edited and
// reacted to, how far the day had got, and what they had read. It's written
// at once, since the page may be about to close. A real app would keep all of
// this on its server.
import type { SavedVisit } from '../blocks/scripted-team';

/** How far each channel is read, by its id, in milliseconds since the epoch. */
export type Reads = Record<string, number>;

interface Kept {
  visit: SavedVisit;
  reads: Reads;
}

const isKept = (value: unknown): value is Kept => {
  const { visit, reads } = (value ?? {}) as Partial<Kept>;
  return (
    typeof visit?.at === 'number' &&
    Array.isArray(visit.posts) &&
    Array.isArray(visit.marks) &&
    typeof reads === 'object' &&
    reads !== null
  );
};

/** One account's visit, in this browser. */
export function openKeep(userId: string) {
  const key = `humbrook:visit:${userId}`;
  let kept: Kept | undefined;
  try {
    const found: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (isKept(found)) kept = found;
  } catch {
    // Storage is blocked, or holds something else: the visit starts afresh.
  }
  const { visit } = kept ?? {};
  let latest: Kept = {
    visit: visit ?? { at: 0, posts: [], marks: [] },
    reads: kept?.reads ?? {},
  };
  const write = () => {
    const { posts, marks } = latest.visit;
    try {
      // A visitor who only looked round starts the day at its start again.
      if (posts.length || marks.length)
        localStorage.setItem(key, JSON.stringify(latest));
      else localStorage.removeItem(key);
    } catch {
      // Storage is blocked or full, so the visit lasts as long as its window.
    }
  };
  return {
    visit,
    reads: latest.reads,
    saveVisit: (next: SavedVisit) => {
      latest = { ...latest, visit: next };
      write();
    },
    saveReads: (reads: Reads) => {
      latest = { ...latest, reads };
      write();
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
