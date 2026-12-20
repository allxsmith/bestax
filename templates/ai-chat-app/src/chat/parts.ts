// The app's own data parts, which a reply carries beside its markdown: the
// steps it took, and each file it changed. The scripted replies send them as
// the chat demo's data parts, and a real server route sends them as the AI
// SDK's `data-steps` and `data-file-change` chunks.
import type { DemoData } from '../blocks/chat-demo';

/** One thing a reply did on its way: read a file, searched, ran a command. */
export interface Step {
  /** `stopped` when the reply was cut off while the step ran. */
  state: 'done' | 'running' | 'failed' | 'stopped';
  /** What it did, `Read`. */
  verb: string;
  /** What it did it to, `src/orders/groupByDay.ts`. */
  target?: string;
}

/** The steps a reply took, summed up in a line. */
export interface StepsData {
  summary: string;
  /** How long they took. */
  seconds?: number;
  items: Step[];
}

/** A file a reply wrote, with each version of it, for the side panel. */
export interface FileChangeData {
  path: string;
  language: string;
  /** The file before the reply, unless it made it, then each version. */
  versions: string[];
  isNew?: boolean;
  /** The prebuilt component that previews it, by name (see previews.tsx). */
  preview?: string;
}

/**
 * A reply's steps, each as it reads done and while it runs (`Read`,
 * `Reading`): ticked off one at a time while the reply streams, then summed
 * up once it's done.
 */
export function steps(
  summary: string,
  seconds: number,
  items: [done: string, doing: string, target?: string][]
): DemoData {
  const upTo = (count: number): Step[] =>
    items.slice(0, count + 1).map(([done, doing, target], i) => ({
      state: i < count ? 'done' : 'running',
      verb: i < count ? done : doing,
      target,
    }));
  const all: Step[] = items.map(([done, , target]) => ({
    state: 'done',
    verb: done,
    target,
  }));
  return {
    name: 'steps',
    frames: items.map((_, i) => ({
      summary: `Working: ${items.length} steps`,
      items: upTo(i),
    })),
    data: { summary, seconds, items: all } satisfies StepsData,
  };
}

/** A file a reply changed or made. */
export function fileChange(change: FileChangeData): DemoData {
  return { name: 'file-change', data: change };
}
