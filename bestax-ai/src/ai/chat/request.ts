// INTERNAL: not exported from src/index.ts.
import { createEventStreamDecoder, createTextStreamDecoder } from './sse';
import type {
  ChatAdapter,
  ChatRequestContext,
  ChatStreamEvent,
  ChatUpdate,
} from './types';
import { ChatError, isRecord, parseJson, stringField } from './util';

/** The error a stopped request rejects with. */
export function abortError(): Error {
  const error = new Error('The request was stopped.');
  error.name = 'AbortError';
  return error;
}

/** Options for runRequest. */
export interface RunRequestOptions {
  /** The adapter, for its fetch and its parser. */
  adapter: ChatAdapter;
  /** The request its `buildRequest` built. */
  request: { url: string; init: RequestInit };
  /** What the request is for: a `continue` is never tried again. */
  trigger: ChatRequestContext['trigger'];
  signal: AbortSignal;
  /** How many times to try again before the first byte. */
  maxRetries: number;
  /** Milliseconds with no bytes before the reply fails, or `0` for no limit. */
  idleTimeout: number;
  /** Takes each event's updates. Returning `false` stops reading. */
  onUpdates: (updates: ChatUpdate[]) => boolean;
}

/** The longest wait before a retry that's worth making, in ms. */
const LONGEST_WAIT = 30_000;

/** The wait before retry number `attempt` (from 0), with no server hint. */
const backoff = (attempt: number) => Math.min(500 * 2 ** attempt, 8000);

/** A `Retry-After` header's wait in ms: seconds, or an HTTP date. */
export function retryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const value = header.trim();
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(at - Date.now(), 0);
}

/** Waits `ms`, or rejects as soon as the signal aborts. */
function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** A promise raced against the idle timer, failing with `said`. */
type Idle = <T>(promise: Promise<T>, said: string) => Promise<T>;

/**
 * For a cancel whose promise rejects: the stream has already failed or
 * ended, which is the point of cancelling it.
 */
const ignore = () => {};

/** How much of an error body to keep, in characters. */
const ERROR_TEXT = 500;

/**
 * What an error response says, in a sentence: a JSON body's error message
 * when it has one, or the start of its text.
 */
async function errorText(response: Response, idle: Idle): Promise<string> {
  let text = '';
  const reader = response.body?.getReader();
  try {
    if (reader) {
      const decoder = new TextDecoder();
      while (text.length < ERROR_TEXT * 4) {
        const { done, value } = await idle(
          reader.read(),
          'The error response stopped arriving.'
        );
        if (done) break;
        text += decoder.decode(value, { stream: true });
      }
    }
  } catch (error) {
    // A body that stalls times out like any other; one that breaks off
    // has said enough.
    if (error instanceof ChatError) throw error;
  } finally {
    reader?.cancel().catch(ignore);
  }
  const parsed = parseJson(text);
  const json = parsed?.value;
  const message =
    stringField(isRecord(json) ? json.error : undefined, 'message') ??
    stringField(json, 'error') ??
    stringField(json, 'message');
  const said = (message ?? text).trim().slice(0, ERROR_TEXT);
  return said || `The server answered ${response.status}.`;
}

/**
 * Sends one request and reads its reply, passing each event's updates on.
 * It tries again on a network failure, a 408, a 429 or a 5xx, honoring
 * `Retry-After`, but only before the first byte, and never for a `continue`
 * request: that one carries decisions and tool results, which a server may
 * have acted on before the failure. Once a reply has started, trying again
 * is the user's choice. `idleTimeout` covers the wait for the response as
 * well as each read. It reads the body in a loop rather than with
 * `for await`, which older Safari lacks.
 */
export async function runRequest(options: RunRequestOptions): Promise<void> {
  const { adapter, request, signal, idleTimeout, onUpdates } = options;
  const maxRetries = options.trigger === 'continue' ? 0 : options.maxRetries;
  const { url, init } = request;
  const send = adapter.fetch ?? ((u: string, i: RequestInit) => fetch(u, i));
  // Aborted by the caller's signal and by the idle timer, so a timeout
  // stops the fetch or the body the way a stop does.
  const local = new AbortController();
  const onAbort = () => local.abort();
  signal.addEventListener('abort', onAbort, { once: true });
  /** `promise`, unless `idleTimeout` passes first. */
  const idle: Idle = <T>(promise: Promise<T>, said: string): Promise<T> => {
    if (!idleTimeout) return promise;
    let timer: ReturnType<typeof setTimeout> | undefined;
    return Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          // Failed first, then stopped: stopping can end the wait on its own,
          // a read that a cancel ends as done, say, and the timeout is why.
          reject(new ChatError(said, 'timeout', true));
          local.abort();
        }, idleTimeout);
      }),
    ]).finally(() => clearTimeout(timer));
  };
  try {
    let response: Response;
    for (let attempt = 0; ; attempt++) {
      // Nothing goes out once the request is stopped, before the first try
      // or while waiting for the next.
      if (signal.aborted) throw abortError();
      let sent: Promise<Response>;
      try {
        sent = send(url, { ...init, signal: local.signal });
      } catch (error) {
        // `fetch` never throws as it's called, so this is the app's own
        // fetch: one that stopped the request and then threw has its own
        // error go on. Otherwise it's handled as a failed fetch.
        if (signal.aborted) throw error;
        sent = Promise.reject(error);
      }
      try {
        response = await idle(sent, "The server didn't answer.");
      } catch (error) {
        if (signal.aborted) throw abortError();
        if (error instanceof ChatError) throw error;
        if (attempt < maxRetries) {
          await wait(backoff(attempt), signal);
          continue;
        }
        throw new ChatError(
          `Couldn't reach the server: ${(error as Error)?.message ?? error}`,
          'network',
          true
        );
      }
      // A fetch that ignores its signal can answer after a stop: nothing of
      // its answer is read, and no parser is made for it.
      if (signal.aborted) {
        response.body?.cancel().catch(ignore);
        throw abortError();
      }
      if (response.ok) break;
      const { status } = response;
      const retryable = status === 408 || status === 429 || status >= 500;
      const delay =
        retryAfter(response.headers.get('retry-after')) ?? backoff(attempt);
      if (retryable && attempt < maxRetries && delay <= LONGEST_WAIT) {
        response.body?.cancel().catch(ignore);
        await wait(delay, signal);
        continue;
      }
      const said = await errorText(response, idle);
      // Reading the error stops when the request does, and a stopped
      // request reports the stop, not the server's error.
      if (signal.aborted) throw abortError();
      throw new ChatError(said, String(status), retryable);
    }
    // A stop aborts `local` too, so reading throws when the caller stops.
    await read(response, adapter, local.signal, idle, onUpdates);
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}

/** Reads a response's body into updates, until it ends or reading stops. */
async function read(
  response: Response,
  adapter: ChatAdapter,
  signal: AbortSignal,
  idle: Idle,
  onUpdates: (updates: ChatUpdate[]) => boolean
) {
  const parser = adapter.createParser();
  // Making the parser can be the app's code, and stop the reply before a
  // byte of it is read.
  if (signal.aborted) {
    response.body?.cancel().catch(ignore);
    throw abortError();
  }
  // The parser can be the app's code, and one call of it can stop the
  // reply: none runs once the signal has, though a chunk read before the
  // stop may hold more events.
  const parse = (event: ChatStreamEvent) => {
    if (signal.aborted) throw abortError();
    return parser(event);
  };
  let stopped = false;
  const deliver = (updates: ChatUpdate[]) => {
    if (stopped || !updates.length) return;
    // An error, a stop or the end is the last thing a reply says: a route that
    // keeps the connection open after it, with keep-alive pings, say,
    // doesn't keep the reply waiting.
    if (
      !onUpdates(updates) ||
      updates.some(
        update =>
          update.type === 'error' ||
          update.type === 'abort' ||
          update.type === 'end'
      )
    ) {
      stopped = true;
    }
  };
  const sse = adapter.format === 'sse' ? createEventStreamDecoder() : undefined;
  const text = sse ? undefined : createTextStreamDecoder();
  const take = (chunk: string) => {
    if (chunk) deliver(parse({ event: 'message', data: chunk, id: '' }));
  };

  const reader = response.body?.getReader();
  if (reader) {
    // A fetch that ignores its signal still stops when its reader does.
    const onAbort = () => {
      reader.cancel().catch(ignore);
    };
    signal.addEventListener('abort', onAbort, { once: true });
    // Only reading is the network's: an error the updates' own handling
    // throws, the app's code among it, goes on as it is.
    const next = async () => {
      try {
        return await idle(reader.read(), 'The reply stopped arriving.');
      } catch (error) {
        if (error instanceof ChatError) throw error;
        if (signal.aborted) throw abortError();
        throw new ChatError(
          'The connection closed before the reply finished.',
          'network',
          true
        );
      }
    };
    try {
      while (!stopped) {
        const result = await next();
        if (result.done) break;
        if (sse) {
          for (const event of sse.push(result.value)) {
            deliver(parse(event));
            if (stopped) break;
          }
        } else {
          take(text!.push(result.value));
        }
      }
    } catch (error) {
      reader.cancel().catch(ignore);
      throw error;
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
    if (signal.aborted) throw abortError();
    if (stopped) {
      reader.cancel().catch(ignore);
      return;
    }
  }
  if (sse) for (const event of sse.end()) deliver(parse(event));
  else take(text!.end());
  if (parser.end) {
    if (signal.aborted) throw abortError();
    deliver(parser.end());
  }
}
