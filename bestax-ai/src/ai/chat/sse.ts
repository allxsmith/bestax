// INTERNAL: not exported from src/index.ts.
import type { ChatStreamEvent } from './types';

/** Turns the bytes of a response, in whatever chunks they come, into events. */
export interface EventStreamDecoder {
  /** The events the chunk completes. */
  push(bytes: Uint8Array): ChatStreamEvent[];
  /** The events the end of the body completes: none, by the spec. */
  end(): ChatStreamEvent[];
}

/**
 * The event-stream parser from the HTML Living Standard ("Server-sent
 * events", the event stream interpretation), run over the body of a `fetch`
 * response, since `EventSource` can only GET.
 *
 * - One `TextDecoder` in streaming mode decodes the whole body, so a
 *   character split across chunks survives, and a leading byte order mark is
 *   dropped.
 * - A line ends at CRLF, LF or CR. A CR that ends one chunk and an LF that
 *   starts the next are one line end.
 * - A line starting with `:` is a comment. A line with no colon is a field
 *   with an empty value. One space after the colon is removed.
 * - `data` lines join with newlines, `event` sets the type and `id` the last
 *   event id. `retry` and unknown fields are ignored: there is no reconnect.
 * - A blank line dispatches. An event with no data is not dispatched, and an
 *   event still open when the body ends is dropped.
 */
export function createEventStreamDecoder(): EventStreamDecoder {
  const decoder = new TextDecoder();
  let buffer = '';
  // A CR ended the last text seen, so an LF starting the next is its pair.
  let afterCR = false;
  let data: string[] = [];
  let type = '';
  let lastId = '';

  const line = (text: string, out: ChatStreamEvent[]) => {
    if (text === '') {
      if (data.length) {
        out.push({
          event: type || 'message',
          data: data.join('\n'),
          id: lastId,
        });
      }
      data = [];
      type = '';
      return;
    }
    if (text.charCodeAt(0) === 58 /* : */) return;
    const colon = text.indexOf(':');
    const field = colon < 0 ? text : text.slice(0, colon);
    let value = colon < 0 ? '' : text.slice(colon + 1);
    if (value.charCodeAt(0) === 32 /* space */) value = value.slice(1);
    if (field === 'data') data.push(value);
    else if (field === 'event') type = value;
    else if (field === 'id' && !value.includes('\0')) lastId = value;
  };

  const feed = (text: string) => {
    const out: ChatStreamEvent[] = [];
    // A chunk that ends mid-character decodes to nothing yet, and says
    // nothing about the CR before it.
    if (text === '') return out;
    if (afterCR && text.charCodeAt(0) === 10 /* LF */) text = text.slice(1);
    afterCR = false;
    buffer += text;
    let start = 0;
    for (let i = 0; i < buffer.length; i++) {
      const code = buffer.charCodeAt(i);
      if (code !== 10 && code !== 13) continue;
      line(buffer.slice(start, i), out);
      if (code === 13) {
        if (i + 1 === buffer.length) afterCR = true;
        else if (buffer.charCodeAt(i + 1) === 10) i++;
      }
      start = i + 1;
    }
    buffer = buffer.slice(start);
    return out;
  };

  return {
    push: bytes => feed(decoder.decode(bytes, { stream: true })),
    end: () => {
      const out = feed(decoder.decode());
      buffer = '';
      data = [];
      type = '';
      return out;
    },
  };
}

/**
 * Decodes the bytes of a text stream into text, keeping a character split
 * across chunks whole.
 */
export function createTextStreamDecoder() {
  const decoder = new TextDecoder();
  return {
    push: (bytes: Uint8Array) => decoder.decode(bytes, { stream: true }),
    end: () => decoder.decode(),
  };
}
