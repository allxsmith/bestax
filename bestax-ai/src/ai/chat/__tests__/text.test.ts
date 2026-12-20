import { sseAdapter, textAdapter, toPlainMessages } from '../text';
import type { ChatMessage } from '../types';
import { plainText } from './fixtures';
import { cutAt, encode, replyFrom } from './helpers';

describe('textAdapter', () => {
  const adapter = textAdapter();

  it('writes every chunk into one text part, and ends with the body', () => {
    expect(replyFrom(adapter, [encode(plainText)])).toMatchObject({
      status: 'done',
      finishReason: 'stop',
      parts: [{ type: 'text', text: plainText, state: 'done' }],
    });
  });

  it('gives the same reply at every byte split', () => {
    const body = encode(plainText);
    const expected = replyFrom(adapter, [body]);
    for (let at = 1; at < body.length; at++) {
      expect(replyFrom(adapter, cutAt(body, [at]))).toEqual(expected);
    }
  });

  it('finishes an empty body with no parts', () => {
    expect(replyFrom(adapter, [])).toMatchObject({ status: 'done', parts: [] });
  });

  it('posts each message as its role and text', () => {
    const { init, url } = adapter.buildRequest({
      messages: [
        {
          id: 'u',
          role: 'user',
          status: 'done',
          parts: [{ id: 'a', type: 'text', text: 'Hi', state: 'done' }],
        },
      ],
      trigger: 'send',
    });
    expect(url).toBe('/api/chat');
    expect(JSON.parse(String(init.body))).toEqual({
      messages: [{ role: 'user', content: 'Hi' }],
    });
  });
});

describe('sseAdapter', () => {
  it("reads each event's data as text, and [DONE] as the end", () => {
    const reply = replyFrom(sseAdapter(), [
      encode(
        'data: Hello\n\ndata:  world\n\ndata: [DONE]\n\ndata: ignored\n\n'
      ),
    ]);
    expect(reply).toMatchObject({
      status: 'done',
      parts: [{ type: 'text', text: 'Hello world', state: 'done' }],
    });
  });

  it('posts each message as its role and text, to its route', () => {
    const { url, init } = sseAdapter({ url: '/api/sse' }).buildRequest({
      messages: [],
      trigger: 'send',
      body: { a: 1 },
    });
    expect(url).toBe('/api/sse');
    expect(JSON.parse(String(init.body))).toEqual({ a: 1, messages: [] });
  });

  it('ends at the end of the body when there is no [DONE]', () => {
    expect(replyFrom(sseAdapter(), [encode('data: Hi\n\n')]).status).toBe(
      'done'
    );
  });

  it("maps events with the app's own parse, its updates and finish reason kept", () => {
    const adapter = sseAdapter({
      parse: ({ event, data }) => {
        if (event === 'token') return JSON.parse(data).t;
        if (event === 'cite')
          return [{ type: 'source', source: { url: data } }];
        if (event === 'stop')
          return [{ type: 'finish', reason: 'length' }, { type: 'end' }];
        return null;
      },
    });
    expect(
      replyFrom(adapter, [
        encode(
          'event: token\ndata: {"t":"Hi"}\n\nevent: token\ndata: {"t":""}\n\nevent: noise\ndata: x\n\n' +
            'event: cite\ndata: https://x.test\n\nevent: stop\ndata: \n\n'
        ),
      ])
    ).toMatchObject({
      status: 'done',
      finishReason: 'length',
      parts: [
        { type: 'text', text: 'Hi', state: 'done' },
        { type: 'source', url: 'https://x.test' },
      ],
    });
  });
});

describe('toPlainMessages', () => {
  it('sends text only, and leaves out messages with none', () => {
    const messages: ChatMessage[] = [
      {
        id: 'u',
        role: 'user',
        status: 'done',
        parts: [{ id: 'f', type: 'file', url: 'x', mediaType: 'image/png' }],
      },
      {
        id: 'r',
        role: 'assistant',
        status: 'done',
        parts: [
          { id: 'a', type: 'text', text: 'One ', state: 'done' },
          { id: 'b', type: 'reasoning', text: 'skip', state: 'done' },
          { id: 'c', type: 'text', text: 'two', state: 'done' },
        ],
      },
    ];
    expect(toPlainMessages(messages)).toEqual([
      { role: 'assistant', content: 'One two' },
    ]);
  });
});
