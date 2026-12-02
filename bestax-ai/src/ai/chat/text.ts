import type {
  ChatAdapter,
  ChatMessage,
  ChatStreamEvent,
  ChatStreamParser,
  ChatUpdate,
} from './types';
import { type ChatRouteOptions, jsonRequest, sendable, textOf } from './util';

/** A message as a text route takes it: who wrote it, and its text. */
export interface PlainMessage {
  /** Who wrote it. */
  role: 'user' | 'assistant';
  /** Its text. */
  content: string;
}

/** Messages as their role and text, for a route that only needs words. */
export function toPlainMessages(messages: ChatMessage[]): PlainMessage[] {
  return sendable(messages)
    .map(message => ({
      role: message.role as 'user' | 'assistant',
      content: textOf(message),
    }))
    .filter(message => message.content !== '');
}

/** Options for textAdapter. */
export type TextAdapterOptions = ChatRouteOptions;

/** Options for sseAdapter. */
export interface SseAdapterOptions extends ChatRouteOptions {
  /**
   * What each event means: a string is text to add to the reply, an array
   * is updates in the hook's own terms, and `null` or `undefined` is
   * nothing. Without it, each event's `data` is text, and `[DONE]` ends the
   * reply.
   */
  parse?: (event: ChatStreamEvent) => string | ChatUpdate[] | null | undefined;
}

const KEY = 'text';

/**
 * A parser that writes text into one text part and finishes the reply at
 * the end, or at an `end` update, whichever comes first.
 */
function textParser(
  parse: (event: ChatStreamEvent) => string | ChatUpdate[] | null | undefined
): ChatStreamParser {
  let open = false;
  let ended = false;
  let finished = false;
  const finish = (): ChatUpdate[] => {
    if (ended) return [];
    ended = true;
    const out: ChatUpdate[] = open ? [{ type: 'part-end', key: KEY }] : [];
    open = false;
    if (!finished) out.push({ type: 'finish', reason: 'stop' });
    out.push({ type: 'end' });
    return out;
  };
  const parser: ChatStreamParser = event => {
    if (ended) return [];
    const result = parse(event);
    if (typeof result === 'string') {
      if (!result) return [];
      const out: ChatUpdate[] = [];
      if (!open) {
        open = true;
        out.push(
          { type: 'start' },
          { type: 'part-start', key: KEY, kind: 'text' }
        );
      }
      out.push({ type: 'delta', key: KEY, text: result });
      return out;
    }
    if (!result) return [];
    const out: ChatUpdate[] = [];
    for (const update of result) {
      if (update.type === 'end') {
        out.push(...finish());
      } else {
        if (update.type === 'finish') finished = true;
        out.push(update);
      }
    }
    return out;
  };
  parser.end = finish;
  return parser;
}

/**
 * An adapter for a route that streams plain text: every chunk is more of
 * the reply, and the end of the body ends it. It sends
 * `{ messages: [{ role, content }] }`, each message's role and text, with
 * the fields of the hook's `body` beside them. It carries no files, so the
 * hook refuses one.
 *
 * @function textAdapter
 * @param options - Your route's URL (`/api/chat` by default), headers and
 * credentials.
 * @returns The adapter, for `useChat`'s `adapter` option.
 */
export function textAdapter(options: TextAdapterOptions = {}): ChatAdapter {
  return {
    format: 'text',
    buildRequest: context =>
      jsonRequest(options, context, {
        messages: toPlainMessages(context.messages),
      }),
    createParser: () => textParser(event => event.data),
    fetch: options.fetch,
    accept: [],
  };
}

/** Each event's data is text, and `[DONE]` ends the reply. */
const defaultParse = ({ data }: ChatStreamEvent): string | ChatUpdate[] =>
  data === '[DONE]' ? [{ type: 'end' }] : data;

/**
 * An adapter for a route that streams server-sent events of its own: by
 * default each event's `data` is more of the reply and `[DONE]` or the end
 * of the body ends it, and `parse` maps events of any other shape. It sends
 * `{ messages: [{ role, content }] }`, and no files, as `textAdapter` does.
 *
 * @function sseAdapter
 * @param options - Your route's URL (`/api/chat` by default), headers,
 * credentials, and how to read each event.
 * @returns The adapter, for `useChat`'s `adapter` option.
 */
export function sseAdapter(options: SseAdapterOptions = {}): ChatAdapter {
  const parse = options.parse ?? defaultParse;
  return {
    format: 'sse',
    buildRequest: context =>
      jsonRequest(options, context, {
        messages: toPlainMessages(context.messages),
      }),
    createParser: () => textParser(parse),
    fetch: options.fetch,
    accept: [],
  };
}
