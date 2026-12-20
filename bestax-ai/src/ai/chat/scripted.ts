import { createAiSdkParser } from './aiSdk';
import { abortError } from './request';
import type { ChatAdapter, ChatRequestContext } from './types';
import { createId } from './util';

/**
 * One entry of a script: a string is written as it is, and an object is
 * written as one server-sent event, its `data` as JSON unless it's a string.
 */
export type ScriptedEvent =
  string | { event?: string; id?: string; data: unknown };

/** Options for createScriptedResponse. */
export interface ScriptedResponseOptions {
  /**
   * Bytes per chunk. Without it and `splitAt`, each script entry is a chunk.
   */
  chunkSize?: number;
  /** Byte offsets to split the body at, in place of `chunkSize`. */
  splitAt?: number[];
  /** Milliseconds to wait before each chunk. */
  delay?: number;
  /** Ends the body with an `AbortError`, as a fetch does when stopped. */
  signal?: AbortSignal | null;
  /**
   * The response's HTTP status.
   * @defaultValue 200
   */
  status?: number;
  /** Headers. The content type defaults to the script's kind. */
  headers?: Record<string, string>;
}

/** An entry's text, as it goes on the wire. */
function encodeEntry(entry: ScriptedEvent): string {
  if (typeof entry === 'string') return entry;
  const data =
    typeof entry.data === 'string' ? entry.data : JSON.stringify(entry.data);
  let out = '';
  if (entry.event) out += `event: ${entry.event}\n`;
  if (entry.id !== undefined) out += `id: ${entry.id}\n`;
  for (const line of data.split(/\r\n|\r|\n/)) out += `data: ${line}\n`;
  return `${out}\n`;
}

/** Cuts `bytes` at each offset, in order, dropping empty pieces. */
function cut(bytes: Uint8Array, offsets: number[]): Uint8Array[] {
  const out: Uint8Array[] = [];
  let from = 0;
  for (const at of [...offsets, bytes.length]) {
    const to = Math.min(Math.max(at, from), bytes.length);
    if (to > from) out.push(bytes.slice(from, to));
    from = to;
  }
  return out;
}

/**
 * A `Response` whose body streams a script, for tests, stories, docs and
 * demos that run with no server and no key. A script of strings streams as
 * plain text; one with objects streams as server-sent events. The body can
 * be cut at any byte, even inside a character, and paced with a delay, and
 * it ends with an `AbortError` when `signal` aborts, as a real fetch's does.
 *
 * @function createScriptedResponse
 * @param script - The body: a string, or entries to write in order.
 * @param options - How to cut and pace it, and the response's status and
 * headers.
 * @returns A response to hand to the hook from an adapter's `fetch`.
 */
export function createScriptedResponse(
  script: string | ScriptedEvent[],
  options: ScriptedResponseOptions = {}
): Response {
  const entries = typeof script === 'string' ? [script] : script;
  const encoder = new TextEncoder();
  const pieces = entries.map(entry => encoder.encode(encodeEntry(entry)));
  const body = new Uint8Array(
    pieces.reduce((sum, piece) => sum + piece.length, 0)
  );
  let offset = 0;
  const natural: number[] = [];
  for (const piece of pieces) {
    body.set(piece, offset);
    offset += piece.length;
    natural.push(offset);
  }
  const step = options.chunkSize;
  const offsets =
    options.splitAt ??
    (step && step > 0
      ? Array.from(
          { length: Math.ceil(body.length / step) },
          (_, i) => (i + 1) * step
        )
      : natural);
  const chunks = cut(body, offsets);
  const { signal, delay = 0 } = options;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let next = 0;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          try {
            controller.error(abortError());
          } catch {
            // Already closed.
          }
        },
        { once: true }
      );
    },
    pull(controller) {
      if (signal?.aborted) {
        controller.error(abortError());
        return;
      }
      if (next >= chunks.length) {
        controller.close();
        return;
      }
      const chunk = chunks[next++];
      if (!delay) {
        controller.enqueue(chunk);
        return;
      }
      return new Promise<void>(resolve => {
        timer = setTimeout(() => {
          if (!signal?.aborted) controller.enqueue(chunk);
          resolve();
        }, delay);
      });
    },
    cancel() {
      clearTimeout(timer);
    },
  });
  const isEvents = entries.some(entry => typeof entry !== 'string');
  return new Response(stream, {
    status: options.status ?? 200,
    headers: {
      'Content-Type': isEvents
        ? 'text/event-stream'
        : 'text/plain; charset=utf-8',
      ...options.headers,
    },
  });
}

/** A chunk of the AI SDK's UI message stream, such as `{ type: 'text-delta' }`. */
export type ScriptedChunk = { type: string } & Record<string, unknown>;

/** Options for scriptedAdapter. */
export interface ScriptedAdapterOptions {
  /**
   * The reply to each request. A string is streamed word by word as text,
   * and an array is streamed as chunks of the AI SDK's UI message stream,
   * so a script can hold reasoning, tool calls, approvals, sources and data.
   * The request tells it the messages so far and what the request is for.
   */
  reply: (
    request: ChatRequestContext
  ) => string | ScriptedChunk[] | Promise<string | ScriptedChunk[]>;
  /**
   * Milliseconds between chunks, for a reply that types itself out.
   * @defaultValue 30
   */
  delay?: number;
}

/** A string reply as UI message stream chunks, one per word. */
function textChunks(text: string): ScriptedChunk[] {
  const id = createId();
  const words = text.match(/\s*\S+\s*/g) ?? [];
  return [
    { type: 'start' },
    { type: 'text-start', id },
    ...words.map(delta => ({ type: 'text-delta', id, delta })),
    { type: 'text-end', id },
    { type: 'finish' },
  ];
}

/**
 * An adapter that answers from a script instead of a server, so a chat runs
 * with no route and no key: in tests, stories, docs and a starter app. It
 * speaks the AI SDK's UI message stream, so a script can do anything a
 * server can, approvals included.
 *
 * @function scriptedAdapter
 * @param options - The reply to each request, and the pace.
 * @returns The adapter, for `useChat`'s `adapter` option.
 */
export function scriptedAdapter(options: ScriptedAdapterOptions): ChatAdapter {
  const { delay = 30 } = options;
  return {
    format: 'sse',
    sendsApprovals: true,
    buildRequest: context => ({
      url: 'scripted:',
      init: { method: 'POST', body: JSON.stringify(context) },
    }),
    createParser: createAiSdkParser,
    fetch: async (_url, init) => {
      const context = JSON.parse(String(init.body)) as ChatRequestContext;
      const reply = await options.reply(context);
      const chunks = typeof reply === 'string' ? textChunks(reply) : reply;
      return createScriptedResponse(
        [...chunks.map(data => ({ data })), { data: '[DONE]' }],
        { delay, signal: init.signal }
      );
    },
  };
}
