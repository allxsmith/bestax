/**
 * How the windows of one browser reach each other. A window sends only what
 * its own visitor did, or what it holds when another window says hello, and
 * never passes on what it heard, so nothing goes round twice.
 */
import type { VisitorPost } from './answers';
import type { MadeChannel } from './types';
import type { VisitorMark } from './view';

/** The visit's clock, which every window shares. */
export interface Visit {
  id: string;
  /** When this window's visit began or came back, by the browser's own time. */
  born: number;
  /** Counts the changes to it: of two, the later one stands. */
  rev: number;
  /** The window that made the last change. */
  by: string;
  /** How far the visit had got, in milliseconds, at `since`. */
  at: number;
  since: number;
  isPaused: boolean;
  /** Whether it waits because no window shows it. */
  isHeld: boolean;
}

/** All that a window holds, for one that has just opened. */
export interface Held {
  visit: Visit;
  posts: VisitorPost[];
  marks: VisitorMark[];
  /** The channels visitors made. */
  channels?: MadeChannel[];
  /** The channel its visitor is typing in. */
  typing: string | null;
}

export type Note = {
  from: string;
  who: string;
  isVisible: boolean;
  /** When it was sent, by the browser's own time. */
  sent: number;
} & (
  | { kind: 'hello'; held: Held }
  | { kind: 'welcome'; to: string; held: Held }
  /** What was done, and the visit it was done in. */
  | { kind: 'post'; visitId: string; post: VisitorPost }
  | { kind: 'mark'; visitId: string; mark: VisitorMark }
  | { kind: 'channel'; visitId: string; channel: MadeChannel }
  | { kind: 'typing'; channel: string | null }
  | { kind: 'visit'; visit: Visit }
  /** Asks which windows are still there. */
  | { kind: 'ask' }
  | { kind: 'here'; to: string }
  | { kind: 'bye' }
);

/**
 * Which of two clocks both windows keep, whichever order they arrive in. A
 * window opened during a visit joins it, so the older visit wins, and one that
 * comes back counts as new. Within a visit, the later change wins.
 */
export function laterVisit(a: Visit, b: Visit): Visit {
  if (a.id !== b.id) {
    if (a.born !== b.born) return a.born < b.born ? a : b;
    return a.id < b.id ? a : b;
  }
  if (a.rev !== b.rev) return a.rev > b.rev ? a : b;
  return a.by >= b.by ? a : b;
}

/** Which of two changes to one hand or reaction stands. */
export function laterMark(a: VisitorMark, b: VisitorMark): VisitorMark {
  if (a.rev !== b.rev) return a.rev > b.rev ? a : b;
  return a.by >= b.by ? a : b;
}

/** Which of two channels made under one id stands, whichever is heard first. */
export function firstMade(a: MadeChannel, b: MadeChannel): MadeChannel {
  if (a.at !== b.at) return a.at < b.at ? a : b;
  return a.by <= b.by ? a : b;
}

export interface Link {
  send: (note: Note) => void;
  close: () => void;
}

/**
 * Opens the line to this browser's other windows, or returns null in a browser
 * that has none or blocks it, where a window has the team to itself.
 */
export function openLink(
  name: string,
  hear: (note: Note) => void
): Link | null {
  try {
    const channel = new BroadcastChannel(name);
    channel.onmessage = event => hear(event.data as Note);
    return {
      send: note => channel.postMessage(note),
      close: () => channel.close(),
    };
  } catch {
    return null;
  }
}
