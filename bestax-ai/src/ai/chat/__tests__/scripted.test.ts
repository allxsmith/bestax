import { createScriptedResponse, scriptedAdapter } from '../scripted';
import type { ChatRequestContext } from '../types';
import { updatesFrom } from './helpers';

/** Each chunk a response's body gives, as bytes. */
async function chunksOf(response: Response): Promise<Uint8Array[]> {
  const reader = response.body!.getReader();
  const out: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out;
    out.push(value);
  }
}

const decode = (chunks: Uint8Array[]) =>
  chunks.map(chunk => new TextDecoder().decode(chunk));

describe('createScriptedResponse', () => {
  it('streams a string as plain text, in one chunk', async () => {
    const response = createScriptedResponse('Hello');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe(
      'text/plain; charset=utf-8'
    );
    expect(decode(await chunksOf(response))).toEqual(['Hello']);
  });

  it('writes objects as events, a chunk each, with multi-line data', async () => {
    const response = createScriptedResponse([
      { event: 'add', id: '1', data: { n: 1 } },
      { data: 'two\nlines' },
      ': raw comment\n\n',
    ]);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(decode(await chunksOf(response))).toEqual([
      'event: add\nid: 1\ndata: {"n":1}\n\n',
      'data: two\ndata: lines\n\n',
      ': raw comment\n\n',
    ]);
  });

  it('cuts the body by size or at given offsets, even inside a character', async () => {
    expect(
      decode(
        await chunksOf(createScriptedResponse('abcdefg', { chunkSize: 3 }))
      )
    ).toEqual(['abc', 'def', 'g']);
    const bytes = await chunksOf(
      createScriptedResponse('a👋', { splitAt: [2, 2, 99] })
    );
    expect(bytes.map(chunk => chunk.length)).toEqual([2, 3]);
  });

  it('takes a status and headers', () => {
    const response = createScriptedResponse('no', {
      status: 503,
      headers: { 'Retry-After': '1' },
    });
    expect(response.status).toBe(503);
    expect(response.headers.get('retry-after')).toBe('1');
  });

  it('paces chunks, and errors with an AbortError when stopped', async () => {
    const controller = new AbortController();
    const response = createScriptedResponse(['a', 'b', 'c'], {
      delay: 10,
      signal: controller.signal,
    });
    const reader = response.body!.getReader();
    expect(new TextDecoder().decode((await reader.read()).value)).toBe('a');
    controller.abort();
    await expect(reader.read()).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('errors at once on an aborted signal, and stops its timer when cancelled', async () => {
    const controller = new AbortController();
    controller.abort();
    const reader = createScriptedResponse('x', {
      signal: controller.signal,
    }).body!.getReader();
    await expect(reader.read()).rejects.toMatchObject({ name: 'AbortError' });

    const paced = createScriptedResponse(['a', 'b'], {
      delay: 1000,
    }).body!.getReader();
    const pending = paced.read();
    await paced.cancel();
    await expect(pending).resolves.toMatchObject({ done: true });
  });

  it('keeps quiet when aborted after it has closed', async () => {
    const controller = new AbortController();
    const response = createScriptedResponse('done', {
      signal: controller.signal,
    });
    await chunksOf(response);
    expect(() => controller.abort()).not.toThrow();
  });
});

describe('scriptedAdapter', () => {
  const context: ChatRequestContext = {
    messages: [
      {
        id: 'u',
        role: 'user',
        status: 'done',
        parts: [{ id: 'p', type: 'text', text: 'Hi', state: 'done' }],
      },
    ],
    trigger: 'send',
    body: { mode: 'demo' },
  };

  it('answers a string reply word by word, as text', async () => {
    const reply = vi.fn(() => 'Hello there, friend.');
    const adapter = scriptedAdapter({ reply, delay: 0 });
    const { url, init } = adapter.buildRequest(context);
    const response = await adapter.fetch!(url, init);
    const chunks = await chunksOf(response);
    expect(reply).toHaveBeenCalledWith(context);
    const updates = updatesFrom(adapter, chunks);
    expect(
      updates
        .filter(update => update.type === 'delta')
        .map(update => update.text)
    ).toEqual(['Hello ', 'there, ', 'friend.']);
    expect(updates[updates.length - 1]).toEqual({ type: 'end' });
  });

  it('streams an array reply as UI message stream chunks', async () => {
    const adapter = scriptedAdapter({
      reply: async () => [
        {
          type: 'tool-input-available',
          toolCallId: 'c',
          toolName: 'f',
          input: {},
        },
        { type: 'finish' },
      ],
    });
    const { url, init } = adapter.buildRequest(context);
    const updates = updatesFrom(
      adapter,
      await chunksOf(await adapter.fetch!(url, init))
    );
    expect(updates.map(update => update.type)).toEqual([
      'tool-input',
      'finish',
      'end',
    ]);
    expect(adapter.sendsApprovals).toBe(true);
  });

  it('handles an empty string reply', async () => {
    const adapter = scriptedAdapter({ reply: () => '', delay: 0 });
    const { url, init } = adapter.buildRequest(context);
    const updates = updatesFrom(
      adapter,
      await chunksOf(await adapter.fetch!(url, init))
    );
    expect(updates.map(update => update.type)).toEqual([
      'start',
      'part-start',
      'part-end',
      'finish',
      'end',
    ]);
  });
});
