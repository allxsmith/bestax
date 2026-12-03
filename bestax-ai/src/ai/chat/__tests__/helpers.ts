import { applyUpdates, settle, startRun, type ToolRoute } from '../reply';
import { createEventStreamDecoder, createTextStreamDecoder } from '../sse';
import type {
  ChatAdapter,
  ChatMessage,
  ChatToolCallPart,
  ChatUpdate,
} from '../types';

/** Ids `id1`, `id2`, … in the order they're made. */
export const sequence = () => {
  let n = 0;
  return () => `id${++n}`;
};

/** A clock that ticks one millisecond a call. */
export const clock = () => {
  let t = 1000;
  return () => t++;
};

export const encode = (text: string) => new TextEncoder().encode(text);

/** `bytes` cut at each offset. */
export function cutAt(bytes: Uint8Array, offsets: number[]): Uint8Array[] {
  const out: Uint8Array[] = [];
  let from = 0;
  for (const at of [...offsets, bytes.length]) {
    out.push(bytes.slice(from, at));
    from = at;
  }
  return out;
}

/**
 * A seeded generator of numbers in [0, 1), so a failure reproduces.
 * Mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
 * under CC0 1.0:
 * https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random, sorted, distinct offsets inside `length`. */
export function randomOffsets(
  random: () => number,
  length: number,
  count: number
) {
  const set = new Set<number>();
  while (set.size < Math.min(count, length - 1)) {
    set.add(1 + Math.floor(random() * (length - 1)));
  }
  return [...set].sort((a, b) => a - b);
}

/** Every update an adapter's parser makes from a body, in these chunks. */
export function updatesFrom(
  adapter: ChatAdapter,
  chunks: Uint8Array[]
): ChatUpdate[] {
  const parser = adapter.createParser();
  const out: ChatUpdate[] = [];
  if (adapter.format === 'sse') {
    const decoder = createEventStreamDecoder();
    for (const bytes of chunks) {
      for (const event of decoder.push(bytes)) out.push(...parser(event));
    }
    for (const event of decoder.end()) out.push(...parser(event));
  } else {
    const decoder = createTextStreamDecoder();
    const take = (data: string) => {
      if (data) out.push(...parser({ event: 'message', data, id: '' }));
    };
    for (const bytes of chunks) take(decoder.push(bytes));
    take(decoder.end());
  }
  if (parser.end) out.push(...parser.end());
  return out;
}

/** A pending reply, the way the hook starts one. */
export const pendingReply = (id = 'reply'): ChatMessage => ({
  id,
  role: 'assistant',
  parts: [],
  status: 'pending',
});

/**
 * The reply an adapter builds from a body in these chunks, settled as the
 * hook settles one, with every tool call routed to `route`.
 */
export function replyFrom(
  adapter: ChatAdapter,
  chunks: Uint8Array[],
  route: (part: ChatToolCallPart) => ToolRoute = () => 'approval'
): ChatMessage {
  const id = sequence();
  const now = clock();
  const run = startRun(pendingReply());
  applyUpdates(run, updatesFrom(adapter, chunks), id, now);
  const outcome = run.error ? 'error' : run.ended ? 'complete' : 'error';
  const message = run.error
    ? { ...run.message, error: run.error }
    : run.message;
  return settle(message, outcome, route, id, now);
}
