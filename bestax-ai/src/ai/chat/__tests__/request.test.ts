import { aiSdkAdapter } from '../aiSdk';
import { anthropicAdapter } from '../anthropic';
import { retryAfter, runRequest } from '../request';
import { ChatError } from '../util';
import { createScriptedResponse } from '../scripted';
import { sseAdapter, textAdapter } from '../text';
import type { ChatAdapter, ChatStreamParser, ChatUpdate } from '../types';
import { anthropicText } from './fixtures';

/** A body that sends `first`, then fails as a dropped connection does. */
const broken = (first: string) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(first));
      },
      pull(controller) {
        controller.error(new TypeError('network error'));
      },
    })
  );

/** The request an adapter builds for an empty history. */
const built = (adapter: ChatAdapter) =>
  adapter.buildRequest({ messages: [], trigger: 'send' });

function run(
  adapter: ChatAdapter,
  options: Partial<Parameters<typeof runRequest>[0]> = {}
) {
  const updates: ChatUpdate[] = [];
  const controller = new AbortController();
  const promise = runRequest({
    adapter,
    request: built(adapter),
    trigger: 'send',
    signal: controller.signal,
    maxRetries: 2,
    idleTimeout: 0,
    onUpdates: batch => {
      updates.push(...batch);
      return true;
    },
    ...options,
  });
  return { updates, controller, promise };
}

afterEach(() => {
  vi.useRealTimers();
  // A spy on the global fetch goes back even when its test failed.
  vi.restoreAllMocks();
});

describe('runRequest', () => {
  it("passes each event's updates on, and the parser's end", async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) =>
      createScriptedResponse(anthropicText, {
        chunkSize: 7,
        signal: init.signal,
      })
    );
    const { updates, promise } = run(anthropicAdapter({ fetch }));
    await promise;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(updates[0]).toEqual({ type: 'start' });
    expect(updates[updates.length - 1]).toEqual({ type: 'end' });
  });

  it('uses the global fetch without one of its own', async () => {
    const global = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(createScriptedResponse('Hi'));
    const { updates, promise } = run(textAdapter());
    await promise;
    expect(global).toHaveBeenCalledWith(
      '/api/chat',
      expect.objectContaining({ method: 'POST' })
    );
    expect(updates).toContainEqual({ type: 'delta', key: 'text', text: 'Hi' });
  });

  it('tries again after a network failure, with a backoff', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(createScriptedResponse('Back'));
    const { updates, promise } = run(textAdapter({ fetch }));
    await vi.advanceTimersByTimeAsync(499);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await promise;
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(updates).toContainEqual({
      type: 'delta',
      key: 'text',
      text: 'Back',
    });
  });

  it('honors Retry-After on a 429', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createScriptedResponse('slow down', {
          status: 429,
          headers: { 'Retry-After': '2' },
        })
      )
      .mockResolvedValueOnce(createScriptedResponse('ok'));
    const { promise } = run(textAdapter({ fetch }));
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await promise;
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('gives up after its retries, with what the server said', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(async () =>
      createScriptedResponse(
        JSON.stringify({ error: { message: 'Upstream down' } }),
        {
          status: 503,
        }
      )
    );
    const { promise } = run(textAdapter({ fetch }));
    const failed = expect(promise).rejects.toMatchObject({
      name: 'ChatError',
      message: 'Upstream down',
      code: '503',
      retryable: true,
    });
    await vi.advanceTimersByTimeAsync(5000);
    await failed;
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not try again on a 401, or after a network failure with no retries left', async () => {
    const fetch = vi.fn(async () =>
      createScriptedResponse('Sign in first.', { status: 401 })
    );
    await expect(run(textAdapter({ fetch })).promise).rejects.toMatchObject({
      message: 'Sign in first.',
      code: '401',
      retryable: false,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    const offline = vi.fn().mockRejectedValue(new TypeError('offline'));
    await expect(
      run(textAdapter({ fetch: offline }), { maxRetries: 0 }).promise
    ).rejects.toMatchObject({
      code: 'network',
      message: "Couldn't reach the server: offline",
    });
  });

  it('does not wait longer than it is worth', async () => {
    const fetch = vi.fn(async () =>
      createScriptedResponse('', {
        status: 429,
        headers: { 'Retry-After': '3600' },
      })
    );
    await expect(run(textAdapter({ fetch })).promise).rejects.toMatchObject({
      code: '429',
      message: 'The server answered 429.',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reads an error body as JSON or text, and keeps only its start', async () => {
    const reject = (body: string) =>
      run(
        textAdapter({
          fetch: async () => createScriptedResponse(body, { status: 400 }),
        })
      ).promise.catch((error: ChatError) => error.message);
    expect(await reject('{"error":"Bad input"}')).toBe('Bad input');
    expect(await reject('{"message":"Too long"}')).toBe('Too long');
    expect(await reject('x'.repeat(5000))).toHaveLength(500);
    expect(
      await run(
        textAdapter({ fetch: async () => new Response(null, { status: 418 }) })
      ).promise.catch((error: ChatError) => error.message)
    ).toBe('The server answered 418.');
  });

  it('never tries again once a reply has started', async () => {
    const fetch = vi.fn(async () => broken('Half a '));
    const { updates, promise } = run(textAdapter({ fetch }));
    await expect(promise).rejects.toMatchObject({
      message: 'The connection closed before the reply finished.',
      code: 'network',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(updates).toContainEqual({
      type: 'delta',
      key: 'text',
      text: 'Half a ',
    });
  });

  it('fails a reply that stops arriving', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) =>
      createScriptedResponse(['a', 'b'], { delay: 50, signal: init.signal })
    );
    await expect(
      run(textAdapter({ fetch }), { idleTimeout: 10 }).promise
    ).rejects.toMatchObject({
      code: 'timeout',
      message: 'The reply stopped arriving.',
    });
  });

  it('keeps reading while chunks arrive inside the idle limit', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) =>
      createScriptedResponse(['a', 'b'], { delay: 5, signal: init.signal })
    );
    const { updates, promise } = run(textAdapter({ fetch }), {
      idleTimeout: 1000,
    });
    await promise;
    expect(updates.filter(update => update.type === 'delta')).toHaveLength(2);
  });

  it('stops with an AbortError while fetching, waiting or reading', async () => {
    const hanging = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new Error('aborted'))
          );
        })
    );
    const first = run(textAdapter({ fetch: hanging }));
    first.controller.abort();
    await expect(first.promise).rejects.toMatchObject({ name: 'AbortError' });

    const waiting = run(
      textAdapter({
        fetch: async () => createScriptedResponse('', { status: 500 }),
      })
    );
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 0));
    waiting.controller.abort();
    await expect(waiting.promise).rejects.toMatchObject({ name: 'AbortError' });

    const reading = run(
      textAdapter({
        fetch: async (_url, init) =>
          createScriptedResponse(['a', 'b', 'c'], {
            delay: 20,
            signal: init.signal,
          }),
      })
    );
    setTimeout(() => reading.controller.abort(), 30);
    await expect(reading.promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(reading.updates.length).toBeGreaterThan(0);
  });

  it('stops waiting to try again, and tries nothing more, when stopped', async () => {
    const fetch = vi.fn(async () =>
      createScriptedResponse('', {
        status: 503,
        headers: { 'Retry-After': '1' },
      })
    );
    const request = run(textAdapter({ fetch }), { maxRetries: 2 });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    await new Promise(resolve => setTimeout(resolve, 0));
    request.controller.abort();
    await expect(request.promise).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('sends nothing for a request already stopped', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetch = vi.fn(async () => createScriptedResponse('Hi'));
    const promise = runRequest({
      adapter: textAdapter({ fetch }),
      request: { url: '/api/chat', init: {} },
      trigger: 'send',
      signal: controller.signal,
      maxRetries: 1,
      idleTimeout: 0,
      onUpdates: () => true,
    });
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("passes on the error of a fetch of the app's that stopped the request, then threw", async () => {
    const failure = new Error('The app failed.');
    const controller = new AbortController();
    const promise = runRequest({
      adapter: textAdapter({
        fetch: () => {
          controller.abort();
          throw failure;
        },
      }),
      request: { url: '/api/chat', init: {} },
      trigger: 'send',
      signal: controller.signal,
      maxRetries: 0,
      idleTimeout: 0,
      onUpdates: () => true,
    });
    await expect(promise).rejects.toBe(failure);
  });

  it("fails a fetch of the app's that throws as it is called, unstopped, as a failed fetch", async () => {
    const fetch = vi.fn(() => {
      throw new TypeError('offline');
    });
    await expect(
      run(textAdapter({ fetch }), { maxRetries: 0 }).promise
    ).rejects.toMatchObject({
      code: 'network',
      message: "Couldn't reach the server: offline",
    });
  });

  it('reads nothing a fetch that ignores its signal answers after a stop', async () => {
    let cancelled = false;
    const base = textAdapter({
      fetch: async () => {
        controller.abort();
        return new Response(
          new ReadableStream<Uint8Array>({
            cancel() {
              cancelled = true;
            },
          })
        );
      },
    });
    const createParser = vi.fn(base.createParser);
    const controller = new AbortController();
    const promise = runRequest({
      adapter: { ...base, createParser },
      request: { url: '/api/chat', init: {} },
      trigger: 'send',
      signal: controller.signal,
      maxRetries: 0,
      idleTimeout: 0,
      onUpdates: () => true,
    });
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(createParser).not.toHaveBeenCalled();
    expect(cancelled).toBe(true);
  });

  it('reads nothing once making the parser stopped the request', async () => {
    let cancelled = false;
    // A body that sends nothing and ignores the signal: only a cancel
    // lets go of it.
    const base = textAdapter({
      fetch: async () =>
        new Response(
          new ReadableStream<Uint8Array>({
            cancel() {
              cancelled = true;
            },
          })
        ),
    });
    const controller = new AbortController();
    const updates: ChatUpdate[] = [];
    const promise = runRequest({
      adapter: {
        ...base,
        createParser: () => {
          controller.abort();
          return base.createParser();
        },
      },
      request: { url: '/api/chat', init: {} },
      trigger: 'send',
      signal: controller.signal,
      maxRetries: 0,
      idleTimeout: 0,
      onUpdates: batch => {
        updates.push(...batch);
        return true;
      },
    });
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(updates).toEqual([]);
    expect(cancelled).toBe(true);
  });

  it('reports a stop, not the error, when stopped reading an error response', async () => {
    let body!: ReadableStreamDefaultController<Uint8Array>;
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      init.signal?.addEventListener('abort', () => {
        const error = new Error('aborted');
        error.name = 'AbortError';
        body.error(error);
      });
      return new Response(
        new ReadableStream<Uint8Array>({
          start(c) {
            body = c;
            c.enqueue(new TextEncoder().encode('{"error":'));
          },
        }),
        { status: 500 }
      );
    });
    const request = run(textAdapter({ fetch }), { maxRetries: 0 });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 0));
    request.controller.abort();
    await expect(request.promise).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it('times out a read whose cancel ends it, rather than report the cancel', async () => {
    // A same-realm reader, which a cancel ends as done before the timer's
    // own rejection would otherwise land.
    let finish = (_: ReadableStreamReadResult<Uint8Array>) => {};
    const reader = {
      read: () =>
        new Promise<ReadableStreamReadResult<Uint8Array>>(resolve => {
          finish = resolve;
        }),
      cancel: () => {
        finish({ done: true, value: undefined });
        return Promise.resolve();
      },
    };
    const response = {
      ok: true,
      status: 200,
      headers: new Headers(),
      body: { getReader: () => reader, cancel: reader.cancel },
    } as unknown as Response;
    await expect(
      run(textAdapter({ fetch: async () => response }), { idleTimeout: 10 })
        .promise
    ).rejects.toMatchObject({
      code: 'timeout',
      message: 'The reply stopped arriving.',
    });
  });

  it('stops reading after an error update, or when told to', async () => {
    const errorFirst = run(
      anthropicAdapter({
        fetch: async () =>
          createScriptedResponse([
            {
              event: 'error',
              data: {
                type: 'error',
                error: { type: 'api_error', message: 'x' },
              },
            },
            { data: { type: 'message_stop' } },
          ]),
      })
    );
    await errorFirst.promise;
    expect(errorFirst.updates.map(update => update.type)).toEqual(['error']);

    const told = runRequest({
      adapter: textAdapter({
        fetch: async () => createScriptedResponse(['a', 'b']),
      }),
      request: { url: '/api/chat', init: {} },
      trigger: 'send',
      signal: new AbortController().signal,
      maxRetries: 0,
      idleTimeout: 0,
      onUpdates: () => false,
    });
    await expect(told).resolves.toBeUndefined();
  });

  it("passes an error the updates' handling throws on as it is, not as the network's", async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) =>
      createScriptedResponse(anthropicText, { signal: init.signal })
    );
    const thrown = new Error('The app failed.');
    // The parser's own code, and the code the updates go to.
    const parsing = run(
      sseAdapter({
        fetch,
        parse: () => {
          throw thrown;
        },
      })
    );
    await expect(parsing.promise).rejects.toBe(thrown);
    const handling = run(anthropicAdapter({ fetch }), {
      onUpdates: () => {
        throw thrown;
      },
    });
    await expect(handling.promise).rejects.toBe(thrown);
    // A connection that drops is still the network's.
    const dropped = run(
      anthropicAdapter({
        fetch: async () => broken('event: ping\ndata: {}\n\n'),
      })
    );
    await expect(dropped.promise).rejects.toMatchObject({ code: 'network' });
  });

  it('runs no parser once one of its calls has stopped the reply', async () => {
    const seen: string[] = [];
    let stop = () => {};
    // A text stream cut inside a character: the decoder's last flush is
    // a parser call of its own, after the body ends.
    const adapter: ChatAdapter = {
      format: 'text',
      buildRequest: () => ({ url: '/api/chat', init: {} }),
      fetch: async () =>
        new Response(new Uint8Array([0x6f, 0x6e, 0x65, 0xe2, 0x82])),
      createParser: () => {
        const parser: ChatStreamParser = event => {
          seen.push(event.data);
          if (seen.length === 2) stop();
          return [];
        };
        parser.end = () => {
          seen.push('end');
          return [];
        };
        return parser;
      },
    };
    const { promise, controller } = run(adapter);
    stop = () => controller.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(seen).toEqual(['one', '\uFFFD']);
  });

  it('ends a response with no body', async () => {
    const { updates, promise } = run(
      textAdapter({ fetch: async () => new Response(null, { status: 200 }) })
    );
    await promise;
    expect(updates).toEqual([
      { type: 'finish', reason: 'stop' },
      { type: 'end' },
    ]);
  });
});

describe('runRequest, carrying tool results', () => {
  it('never tries a continue request again, which a server may have acted on', async () => {
    const fetch = vi.fn(async () =>
      createScriptedResponse('Busy', { status: 503 })
    );
    await expect(
      run(textAdapter({ fetch }), {
        trigger: 'continue',
      }).promise
    ).rejects.toMatchObject({ code: '503' });
    expect(fetch).toHaveBeenCalledTimes(1);
    const offline = vi.fn().mockRejectedValue(new TypeError('offline'));
    await expect(
      run(textAdapter({ fetch: offline }), {
        trigger: 'continue',
      }).promise
    ).rejects.toMatchObject({ code: 'network' });
    expect(offline).toHaveBeenCalledTimes(1);
  });
});

describe('runRequest, waiting for an answer', () => {
  it('times out a server that never answers, and stops its fetch', async () => {
    let signal!: AbortSignal;
    const fetch = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>(() => {
          signal = init.signal!;
        })
    );
    await expect(
      run(textAdapter({ fetch }), { idleTimeout: 10 }).promise
    ).rejects.toMatchObject({
      code: 'timeout',
      message: "The server didn't answer.",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(signal.aborted).toBe(true);
  });
});

describe('runRequest, at the end of a reply', () => {
  it('stops reading at the end, though the route keeps the connection open', async () => {
    let cancelled = false;
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode('data: Hi\n\ndata: [DONE]\n\n: ping\n\n')
          );
        },
        cancel() {
          cancelled = true;
        },
      })
    );
    const { updates, promise } = run(
      sseAdapter({ fetch: async () => response })
    );
    await promise;
    expect(cancelled).toBe(true);
    expect(updates[updates.length - 1]).toEqual({ type: 'end' });
  });

  it('stops reading at a stop, as at the end', async () => {
    let cancelled = false;
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(
              'data: {"type":"abort","reason":"server"}\n\n: ping\n\n'
            )
          );
        },
        cancel() {
          cancelled = true;
        },
      })
    );
    const { updates, promise } = run(
      aiSdkAdapter({ fetch: async () => response })
    );
    await promise;
    expect(cancelled).toBe(true);
    expect(updates).toEqual([{ type: 'abort' }]);
  });

  it('times out an error response whose body stalls', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(new ReadableStream<Uint8Array>(), { status: 502 })
    );
    await expect(
      run(textAdapter({ fetch }), { idleTimeout: 10, maxRetries: 0 }).promise
    ).rejects.toMatchObject({
      code: 'timeout',
      message: 'The error response stopped arriving.',
    });
  });
});

describe('runRequest, with odd failures', () => {
  it('says what a fetch that rejects with a string said', async () => {
    const fetch = vi.fn().mockRejectedValue('offline');
    await expect(
      run(textAdapter({ fetch }), { maxRetries: 0 }).promise
    ).rejects.toMatchObject({ message: "Couldn't reach the server: offline" });
  });

  it('reads a parser with no end hook', async () => {
    const adapter: ChatAdapter = {
      ...textAdapter({ fetch: async () => createScriptedResponse('x') }),
      createParser: () => event => [
        { type: 'delta', key: 'k', text: event.data },
      ],
    };
    const { updates, promise } = run(adapter);
    await promise;
    expect(updates).toEqual([{ type: 'delta', key: 'k', text: 'x' }]);
  });

  it('ignores a cancel that rejects', async () => {
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('a'));
        },
        cancel() {
          throw new Error('already gone');
        },
      })
    );
    const told = runRequest({
      adapter: textAdapter({ fetch: async () => response }),
      request: { url: '/api/chat', init: {} },
      trigger: 'send',
      signal: new AbortController().signal,
      maxRetries: 0,
      idleTimeout: 0,
      onUpdates: () => false,
    });
    await expect(told).resolves.toBeUndefined();
  });
});

describe('retryAfter', () => {
  it('reads seconds and HTTP dates', () => {
    expect(retryAfter(null)).toBeUndefined();
    expect(retryAfter('3')).toBe(3000);
    expect(retryAfter('soon')).toBeUndefined();
    const later = new Date(Date.now() + 60_000).toUTCString();
    expect(retryAfter(later)).toBeGreaterThan(50_000);
    expect(retryAfter(new Date(0).toUTCString())).toBe(0);
  });
});
