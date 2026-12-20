import { createEventStreamDecoder, createTextStreamDecoder } from '../sse';
import type { ChatStreamEvent } from '../types';
import {
  aiSdkFull,
  anthropicCitations,
  anthropicText,
  anthropicThinking,
  anthropicTool,
  openAITools,
} from './fixtures';
import { cutAt, encode, randomOffsets, seeded } from './helpers';

/** The events a body makes, cut into these chunks. */
function events(chunks: Uint8Array[]): ChatStreamEvent[] {
  const decoder = createEventStreamDecoder();
  const out: ChatStreamEvent[] = [];
  for (const chunk of chunks) out.push(...decoder.push(chunk));
  out.push(...decoder.end());
  return out;
}

const whole = (text: string) => events([encode(text)]);

describe('the event stream decoder', () => {
  it('reads an event per blank line, with its type, data and id', () => {
    expect(whole('event: add\ndata: one\nid: 7\n\ndata: two\n\n')).toEqual([
      { event: 'add', data: 'one', id: '7' },
      { event: 'message', data: 'two', id: '7' },
    ]);
  });

  it('ends a line at CRLF, LF or CR alike', () => {
    expect(whole('data: a\r\n\r\ndata: b\n\ndata: c\r\rdata: d\r\n\n')).toEqual(
      ['a', 'b', 'c', 'd'].map(data => ({ event: 'message', data, id: '' }))
    );
  });

  it('joins data lines with newlines', () => {
    expect(whole('data: one\ndata:two\ndata\n\n')).toEqual([
      { event: 'message', data: 'one\ntwo\n', id: '' },
    ]);
  });

  it('removes one space after the colon, and only one', () => {
    expect(whole('data:  two spaces\n\n')[0].data).toBe(' two spaces');
    expect(whole('data:none\n\n')[0].data).toBe('none');
  });

  it('ignores comments, retry and unknown fields', () => {
    expect(whole(': keep-alive\nretry: 10\nfoo: bar\ndata: x\n\n')).toEqual([
      { event: 'message', data: 'x', id: '' },
    ]);
  });

  it('dispatches an event with empty data, but not one with no data', () => {
    expect(whole('event: ping\n\ndata:\n\n')).toEqual([
      { event: 'message', data: '', id: '' },
    ]);
  });

  it('resets the type after each event', () => {
    expect(whole('event: a\ndata: 1\n\ndata: 2\n\n').map(e => e.event)).toEqual(
      ['a', 'message']
    );
  });

  it('keeps an id with no NULL, and ignores one with', () => {
    expect(whole('id: a\0b\ndata: x\n\n')[0].id).toBe('');
    expect(whole('id\ndata: x\n\n')[0].id).toBe('');
  });

  it('drops a byte order mark at the start', () => {
    expect(whole('﻿data: x\n\n')).toEqual([
      { event: 'message', data: 'x', id: '' },
    ]);
  });

  it('drops an event the body ends before finishing', () => {
    expect(whole('data: done\n\ndata: cut')).toEqual([
      { event: 'message', data: 'done', id: '' },
    ]);
    expect(whole('data: no blank line\n')).toEqual([]);
  });

  it('reads a CR ending one chunk and an LF starting the next as one line end', () => {
    expect(events(cutAt(encode('data: a\r\n\r\n'), [8]))).toEqual([
      { event: 'message', data: 'a', id: '' },
    ]);
    // An empty chunk between them changes nothing.
    expect(
      events([encode('data: a\r'), new Uint8Array(0), encode('\n\r\n')])
    ).toEqual([{ event: 'message', data: 'a', id: '' }]);
  });

  it('keeps a character whose bytes are split across chunks', () => {
    const body = encode('data: 👋 é\n\n');
    // The emoji is four bytes, starting at offset 6.
    expect(events(cutAt(body, [7, 8, 9, 11]))).toEqual([
      { event: 'message', data: '👋 é', id: '' },
    ]);
  });

  const fixtures = {
    anthropicText,
    anthropicThinking,
    anthropicTool,
    anthropicCitations,
    openAITools,
    aiSdkFull,
    crlf: anthropicText.replace(/\n/g, '\r\n'),
    cr: anthropicTool.replace(/\n/g, '\r'),
  };

  it.each(Object.entries(fixtures))(
    'gives %s the same events at every byte split as in one chunk',
    (_, text) => {
      const body = encode(text);
      const expected = events([body]);
      expect(expected.length).toBeGreaterThan(3);
      for (let at = 1; at < body.length; at++) {
        expect(events(cutAt(body, [at]))).toEqual(expected);
      }
    }
  );

  it.each(Object.entries(fixtures))(
    'gives %s the same events cut at random into many chunks',
    (name, text) => {
      const body = encode(text);
      const expected = events([body]);
      const random = seeded(name.length * 7919);
      for (let round = 0; round < 50; round++) {
        const offsets = randomOffsets(random, body.length, 1 + (round % 40));
        expect(events(cutAt(body, offsets))).toEqual(expected);
      }
      // A byte at a time.
      expect(
        events(
          cutAt(
            body,
            Array.from({ length: body.length - 1 }, (_, i) => i + 1)
          )
        )
      ).toEqual(expected);
    }
  );
});

describe('the text stream decoder', () => {
  it('keeps a character split across chunks whole', () => {
    const decoder = createTextStreamDecoder();
    const body = encode('a🎉b');
    const text = cutAt(body, [2, 3, 4])
      .map(chunk => decoder.push(chunk))
      .join('');
    expect(text + decoder.end()).toBe('a🎉b');
  });
});
