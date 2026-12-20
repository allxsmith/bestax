// What the adapters and the hook share. Of it, src/index.ts exports
// ChatError and the ChatRouteOptions type.
import type {
  ChatFilePart,
  ChatMessage,
  ChatPart,
  ChatRequestContext,
  ChatToolCallPart,
} from './types';

/**
 * Why a chat request failed, or why the hook refused one, with a stable
 * `code` an app can word or translate in its own way. The English `message`
 * is the default.
 *
 * - An HTTP status, such as `'401'`, `'429'` or `'503'`: the route answered
 *   with an error.
 * - `network`: the route couldn't be reached, or the connection closed
 *   before the reply finished.
 * - `timeout`: the route took longer than `idleTimeout` to answer, or the
 *   reply stopped arriving.
 * - `incomplete`: the stream ended before it said it was done.
 * - `stream`: the route sent an error in the stream, with no code of its
 *   own; one with a code keeps it, such as Anthropic's `overloaded_error`.
 * - `invalid-event`: the stream sent an event that isn't JSON.
 * - `file-refused`: the adapter can't carry a file of that type.
 * - `file-too-large`: a file is over 5 MB with no `upload`.
 * - `file-unreadable`: a file couldn't be read.
 * - `file-url`: a file's URL is one the provider can't fetch.
 * - `upload-failed`: `upload` threw or rejected.
 * - `unexpected`: code threw outside fetching and reading: building the
 *   request (the `body` option, say), handling the reply's stream (a
 *   parser of the app's own), or the app's callbacks (`generateId`, or an
 *   `onMessagesChange` that throws as a turn starts). Trying again won't
 *   help.
 */
export class ChatError extends Error {
  /** What went wrong, as one of the codes above. */
  readonly code: string;
  /** Whether trying again, with `regenerate`, may work. */
  readonly retryable: boolean;
  constructor(message: string, code: string, retryable: boolean) {
    super(message);
    this.name = 'ChatError';
    this.code = code;
    this.retryable = retryable;
  }
}

/**
 * A file's URL as a provider can fetch it: absolute `http(s):`, or `data:`.
 * Anything else, such as a relative path or a `blob:` URL, can't be sent,
 * and fails the request rather than drop the file.
 */
export function sendableUrl(file: ChatFilePart): string {
  if (/^(https?|data):/i.test(file.url)) return file.url;
  throw new ChatError(
    `${file.name ?? 'A file'} can't be sent: its URL must be an absolute https: URL or a data: URL.`,
    'file-url',
    false
  );
}

/** A file the adapter has no way to send, as the error that fails it. */
export function refusedFile(file: ChatFilePart): ChatError {
  return new ChatError(
    `${file.name ?? 'A file'} can't be sent: this chat doesn't take ${file.mediaType}.`,
    'file-refused',
    false
  );
}

let counter = 0;

/**
 * A new id, unique within the page: the time, a counter, and random bits.
 * Not `crypto.randomUUID`, which exists only in secure contexts.
 */
export function createId(): string {
  let random = '';
  const crypto = globalThis.crypto;
  if (crypto && typeof crypto.getRandomValues === 'function') {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    for (const byte of bytes) random += byte.toString(16).padStart(2, '0');
  } else {
    random = Math.floor(Math.random() * 2 ** 48)
      .toString(16)
      .padStart(12, '0');
  }
  counter = (counter + 1) % 1679616;
  return `${Date.now().toString(36)}${counter.toString(36).padStart(4, '0')}${random}`;
}

/** `JSON.parse`, or `undefined` instead of a throw. */
export function parseJson(text: string): { value: unknown } | undefined {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return undefined;
  }
}

/** A plain object, so its fields can be read. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A field that is a string, or `undefined`. */
export function stringField(value: unknown, field: string): string | undefined {
  const found = isRecord(value) ? value[field] : undefined;
  return typeof found === 'string' ? found : undefined;
}

/** The options every adapter takes for its request. */
export interface ChatRouteOptions {
  /**
   * Your own server route, which holds the provider's key. Never a
   * provider's URL: the key would have to be in the browser.
   * @defaultValue '/api/chat'
   */
  url?: string;
  /** Extra request headers, such as your app's own auth token. */
  headers?: Record<string, string> | (() => Record<string, string>);
  /** Whether the request sends cookies, as `fetch`'s option. */
  credentials?: RequestCredentials;
  /** Used in place of the global `fetch`. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

/** A JSON POST to the route, with `fields` beside the hook's `body`. */
export function jsonRequest(
  options: ChatRouteOptions,
  context: ChatRequestContext,
  fields: Record<string, unknown>
): { url: string; init: RequestInit } {
  const headers =
    typeof options.headers === 'function' ? options.headers() : options.headers;
  return {
    url: options.url ?? '/api/chat',
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ ...context.body, ...fields }),
      ...(options.credentials ? { credentials: options.credentials } : {}),
    },
  };
}

/** The messages a provider sees: no system messages, and no empty replies. */
export function sendable(messages: ChatMessage[]): ChatMessage[] {
  return messages.filter(
    message =>
      (message.role === 'user' || message.role === 'assistant') &&
      message.status !== 'pending'
  );
}

/**
 * A reply's parts split into steps, one per call to the model, at each
 * `step` part.
 */
export function steps(parts: ChatPart[]): ChatPart[][] {
  const out: ChatPart[][] = [[]];
  for (const part of parts) {
    if (part.type === 'step') out.push([]);
    else out[out.length - 1].push(part);
  }
  return out.filter(step => step.length > 0);
}

/** Whether a tool call's result goes back to the model from the browser. */
export function isClientResult(part: ChatToolCallPart): boolean {
  return (
    !part.providerExecuted &&
    part.input !== undefined &&
    (part.state === 'output-available' ||
      part.state === 'output-error' ||
      part.state === 'denied')
  );
}

/** What the model sees for a tool call the user denied. */
export function denialText(part: ChatToolCallPart): string {
  const note = part.approval?.note;
  return note
    ? `The user denied this tool call: ${note}`
    : 'The user denied this tool call.';
}

/** A tool's output as the text a provider takes. */
export function outputText(output: unknown): string {
  if (typeof output === 'string') return output;
  return JSON.stringify(output) ?? '';
}

/** A message's text parts, joined. */
export function textOf(message: ChatMessage): string {
  return message.parts
    .filter(part => part.type === 'text')
    .map(part => part.text)
    .join('');
}
