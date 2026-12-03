import {
  ANTHROPIC_BLOCK,
  anthropicAdapter,
  createAnthropicParser,
  toAnthropicMessages,
} from '../anthropic';
import type { ChatMessage, ChatToolCallPart } from '../types';
import {
  anthropicCitations,
  anthropicError,
  anthropicText,
  anthropicThinking,
  anthropicTool,
} from './fixtures';
import { cutAt, encode, randomOffsets, replyFrom, seeded } from './helpers';

const adapter = anthropicAdapter();
const reply = (text: string) => replyFrom(adapter, [encode(text)]);
const parse = (...data: unknown[]) => {
  const parser = createAnthropicParser();
  return data.flatMap(entry =>
    parser({
      event: 'message',
      data: typeof entry === 'string' ? entry : JSON.stringify(entry),
      id: '',
    })
  );
};

describe('the Anthropic parser', () => {
  it('streams text into one part, and finishes on the stop reason', () => {
    const message = reply(anthropicText);
    expect(message).toMatchObject({
      status: 'done',
      finishReason: 'stop',
      parts: [
        {
          type: 'text',
          text: 'Hello there! ¿Qué tal? 👋',
          state: 'done',
          providerData: { anthropic: { type: 'text', text: '' } },
        },
      ],
    });
  });

  it('keeps thinking with its signature, redacted thinking whole, and empty thinking', () => {
    const { parts } = reply(anthropicThinking);
    expect(parts.map(part => part.type)).toEqual([
      'reasoning',
      'reasoning',
      'reasoning',
      'text',
    ]);
    expect(parts[0]).toMatchObject({
      text: 'Add the two: 2 + 2 = 4.',
      state: 'done',
      providerData: {
        anthropic: {
          type: 'thinking',
          thinking: '',
          signature: 'c2lnLW9uZQ==',
        },
      },
    });
    expect(parts[0]).toHaveProperty('startedAt');
    expect(parts[0]).toHaveProperty('endedAt');
    expect(parts[1]).toMatchObject({
      redacted: true,
      text: '',
      providerData: {
        anthropic: { type: 'redacted_thinking', data: 'ZW5jcnlwdGVk' },
      },
    });
    expect(parts[2]).toMatchObject({
      text: '',
      providerData: { anthropic: { signature: 'c2lnLXR3bw==' } },
    });
  });

  it('builds a tool call from its JSON deltas, and leaves it waiting', () => {
    const message = reply(anthropicTool);
    expect(message.status).toBe('awaiting-action');
    expect(message.finishReason).toBe('tool-calls');
    expect(message.parts[1]).toMatchObject({
      type: 'tool-call',
      toolCallId: 'toolu_01',
      toolName: 'get_weather',
      state: 'awaiting-approval',
      inputText: '{"city": "Zürich"}',
      input: { city: 'Zürich' },
    });
  });

  it('reads server tools, their results, sources and citations', () => {
    const { parts } = reply(anthropicCitations);
    expect(parts.map(part => part.type)).toEqual([
      'tool-call',
      'data',
      'source',
      'text',
      'source',
      'text',
      'source',
    ]);
    const [call, block, found, text, cited] = parts;
    expect(call).toMatchObject({
      providerExecuted: true,
      state: 'output-available',
      input: { query: 'bulma' },
    });
    expect((call as ChatToolCallPart).output).toEqual([
      expect.objectContaining({ url: 'https://bulma.io/' }),
    ]);
    expect(block).toMatchObject({ name: ANTHROPIC_BLOCK });
    expect(found).toMatchObject({ url: 'https://bulma.io/', title: 'Bulma' });
    expect(cited).toMatchObject({
      url: 'https://bulma.io/',
      quote: 'Bulma is a free, open source CSS framework',
    });
    expect(text).toMatchObject({ citations: [cited.id] });
    expect(parts[6]).toMatchObject({
      title: 'Notes',
      quote: 'Bulma is modular.',
    });
  });

  it('keeps the text of a reply an error event cuts off, and marks it', () => {
    const message = reply(anthropicError);
    expect(message).toMatchObject({
      status: 'error',
      error: {
        message: 'Overloaded',
        code: 'overloaded_error',
        retryable: true,
      },
      parts: [{ type: 'text', text: 'Partial', state: 'done' }],
    });
  });

  it('gives every fixture the same reply at every byte split', () => {
    for (const text of [
      anthropicText,
      anthropicThinking,
      anthropicTool,
      anthropicCitations,
      anthropicError,
    ]) {
      const body = encode(text);
      const expected = replyFrom(adapter, [body]);
      for (let at = 1; at < body.length; at++) {
        expect(replyFrom(adapter, cutAt(body, [at]))).toEqual(expected);
      }
      const random = seeded(body.length);
      for (let round = 0; round < 20; round++) {
        const offsets = randomOffsets(random, body.length, 2 + round * 3);
        expect(replyFrom(adapter, cutAt(body, offsets))).toEqual(expected);
      }
    }
  });

  it("reads a paused turn its route resumed as one reply, as the docs' route sends it", () => {
    const event = (data: Record<string, unknown>) =>
      `event: ${String(data.type)}\ndata: ${JSON.stringify(data)}\n\n`;
    const body =
      event({ type: 'message_start', message: { id: 'm', content: [] } }) +
      event({
        type: 'content_block_start',
        index: 0,
        content_block: {
          type: 'server_tool_use',
          id: 'srv',
          name: 'web_search',
          input: {},
        },
      }) +
      event({
        type: 'content_block_delta',
        index: 0,
        delta: { type: 'input_json_delta', partial_json: '{"query":"bulma"}' },
      }) +
      event({ type: 'content_block_stop', index: 0 }) +
      event({ type: 'message_delta', delta: { stop_reason: 'pause_turn' } }) +
      // The route leaves out this message's stop and the next one's start,
      // and the next message's blocks count from 0 again.
      event({
        type: 'content_block_start',
        index: 0,
        content_block: {
          type: 'web_search_tool_result',
          tool_use_id: 'srv',
          content: [
            {
              type: 'web_search_result',
              url: 'https://bulma.io/',
              title: 'Bulma',
            },
          ],
        },
      }) +
      event({ type: 'content_block_stop', index: 0 }) +
      event({
        type: 'content_block_start',
        index: 1,
        content_block: { type: 'text', text: '' },
      }) +
      event({
        type: 'content_block_delta',
        index: 1,
        delta: { type: 'text_delta', text: 'Found it.' },
      }) +
      event({ type: 'content_block_stop', index: 1 }) +
      event({ type: 'message_delta', delta: { stop_reason: 'end_turn' } }) +
      event({ type: 'message_stop' });
    const message = reply(body);
    expect(message).toMatchObject({ status: 'done', finishReason: 'stop' });
    expect(message.parts.map(part => part.type)).toEqual([
      'tool-call',
      'data',
      'source',
      'text',
    ]);
    expect(
      toAnthropicMessages([message])[0].content.map(block => block.type)
    ).toEqual(['server_tool_use', 'web_search_tool_result', 'text']);
    // With no route to resume it, the reply says it paused.
    const paused = reply(
      body.slice(
        0,
        body.indexOf('event: content_block_start', body.indexOf('pause_turn'))
      )
    );
    expect(paused).toMatchObject({ status: 'done', finishReason: 'paused' });
    // Cut once the resumed turn has started, the reply is cut short.
    const cut = reply(body.slice(0, body.lastIndexOf('event: message_delta')));
    expect(cut.status).toBe('error');
  });

  it('ends a stream cut after the stop reason, but not one cut before', () => {
    const cut = anthropicText.slice(
      0,
      anthropicText.indexOf('event: message_stop')
    );
    expect(reply(cut).status).toBe('done');
    const early = anthropicText.slice(
      0,
      anthropicText.indexOf('event: message_delta')
    );
    expect(reply(early).status).toBe('error');
  });

  it('reports an event that is not JSON', () => {
    expect(parse('{nope')).toEqual([
      expect.objectContaining({ type: 'error', code: 'invalid-event' }),
    ]);
  });

  it('ignores pings, unknown events and unknown deltas', () => {
    expect(
      parse(
        { type: 'ping' },
        { type: 'mystery' },
        {
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'text', text: '' },
        },
        { type: 'content_block_delta', index: 0, delta: { type: 'new_delta' } },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'text_delta', text: '' },
        },
        {
          type: 'content_block_delta',
          index: 9,
          delta: { type: 'text_delta', text: 'x' },
        },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'citations_delta' },
        },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'signature_delta' },
        },
        { type: 'content_block_start', index: 1 },
        { type: 'content_block_stop', index: 7 },
        { type: 'message_delta', delta: {} }
      )
    ).toEqual([{ type: 'part-start', key: '0', kind: 'text' }]);
  });

  it('keeps an unknown block whole, in its place', () => {
    expect(
      parse(
        {
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'fallback', from: 'a' },
        },
        { type: 'content_block_stop', index: 0 }
      )
    ).toEqual([
      {
        type: 'data',
        name: ANTHROPIC_BLOCK,
        data: { type: 'fallback', from: 'a' },
      },
    ]);
  });

  it('completes a compaction block with its summary, in its place, and sends it back', () => {
    const event = (data: Record<string, unknown>) =>
      `event: ${String(data.type)}\ndata: ${JSON.stringify(data)}\n\n`;
    const message = reply(
      event({ type: 'message_start', message: { id: 'm', content: [] } }) +
        event({
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'compaction', content: null },
        }) +
        event({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'compaction_delta', content: 'Summary: ' },
        }) +
        event({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'compaction_delta', content: 'a scraper.' },
        }) +
        event({ type: 'content_block_stop', index: 0 }) +
        event({
          type: 'content_block_start',
          index: 1,
          content_block: { type: 'text', text: '' },
        }) +
        event({
          type: 'content_block_delta',
          index: 1,
          delta: { type: 'text_delta', text: 'Next.' },
        }) +
        event({ type: 'content_block_stop', index: 1 }) +
        event({ type: 'message_delta', delta: { stop_reason: 'end_turn' } }) +
        event({ type: 'message_stop' })
    );
    expect(message.parts.map(part => part.type)).toEqual(['data', 'text']);
    expect(toAnthropicMessages([message])[0].content).toEqual([
      { type: 'compaction', content: 'Summary: a scraper.' },
      { type: 'text', text: 'Next.' },
    ]);
    // A block with no deltas stays as it came.
    expect(
      parse(
        {
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'compaction', content: 'Given whole.' },
        },
        { type: 'content_block_stop', index: 0 }
      )
    ).toEqual([
      {
        type: 'data',
        name: ANTHROPIC_BLOCK,
        data: { type: 'compaction', content: 'Given whole.' },
      },
    ]);
  });

  it('fails a tool call whose input is not a JSON object', () => {
    expect(
      parse(
        {
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'tool_use', id: 't', name: 'n', input: {} },
        },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'input_json_delta', partial_json: '[1' },
        },
        { type: 'content_block_stop', index: 0 }
      ).pop()
    ).toEqual({
      type: 'tool-error',
      toolCallId: 't',
      errorText: "The tool call's input isn't a JSON object.",
    });
  });

  describe('a tool call with no input deltas', () => {
    const inputless = [
      {
        type: 'content_block_start',
        index: 0,
        content_block: { type: 'tool_use', id: 't', name: 'n', input: {} },
      },
      { type: 'content_block_stop', index: 0 },
    ];

    it('waits for the stop reason, then takes an empty input', () => {
      const parser = createAnthropicParser();
      const feed = (event: unknown) =>
        parser({ event: 'message', data: JSON.stringify(event), id: '' });
      // Nothing settles the call at its block's end.
      expect(inputless.flatMap(feed).map(update => update.type)).toEqual([
        'tool-start',
      ]);
      expect(
        feed({ type: 'message_delta', delta: { stop_reason: 'tool_use' } })
      ).toEqual([
        {
          type: 'tool-input',
          toolCallId: 't',
          input: {},
          providerData: { anthropic: inputless[0].content_block },
        },
        { type: 'finish', reason: 'tool-calls' },
      ]);
    });

    it('fails it, with no input made up, when the token limit cut it short', () => {
      const updates = parse(...inputless, {
        type: 'message_delta',
        delta: { stop_reason: 'max_tokens' },
      });
      expect(updates.filter(update => update.type === 'tool-input')).toEqual(
        []
      );
      expect(updates.slice(-2)).toEqual([
        {
          type: 'tool-error',
          toolCallId: 't',
          errorText:
            "The reply ran out of tokens before the call's input finished.",
        },
        { type: 'finish', reason: 'length' },
      ]);
    });

    it("takes a server tool's input as whole once its result arrives", () => {
      const updates = parse(
        {
          type: 'content_block_start',
          index: 0,
          content_block: {
            type: 'server_tool_use',
            id: 'srv',
            name: 'web_fetch',
            input: {},
          },
        },
        { type: 'content_block_stop', index: 0 },
        {
          type: 'content_block_start',
          index: 1,
          content_block: {
            type: 'web_fetch_tool_result',
            tool_use_id: 'srv',
            content: { type: 'web_fetch_result' },
          },
        },
        { type: 'content_block_stop', index: 1 },
        { type: 'message_delta', delta: { stop_reason: 'max_tokens' } }
      );
      expect(
        updates
          .filter(update => update.type.startsWith('tool-'))
          .map(update => update.type)
      ).toEqual(['tool-start', 'tool-input', 'tool-output']);
    });
  });

  it("fails an MCP tool whose result says it's an error, and keeps one that isn't", () => {
    const mcp = (isError: boolean, content: unknown) =>
      parse(
        {
          type: 'content_block_start',
          index: 0,
          content_block: {
            type: 'mcp_tool_use',
            id: 'mcp',
            name: 'lookup',
            server_name: 'docs',
            input: {},
          },
        },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'input_json_delta', partial_json: '{"q":"x"}' },
        },
        { type: 'content_block_stop', index: 0 },
        {
          type: 'content_block_start',
          index: 1,
          content_block: {
            type: 'mcp_tool_result',
            tool_use_id: 'mcp',
            is_error: isError,
            content,
          },
        },
        { type: 'content_block_stop', index: 1 }
      ).filter(update => update.type.startsWith('tool-'));
    expect(mcp(true, [{ type: 'text', text: 'Server down.' }]).pop()).toEqual({
      type: 'tool-error',
      toolCallId: 'mcp',
      errorText: 'Server down.',
    });
    expect(mcp(true, []).pop()).toEqual({
      type: 'tool-error',
      toolCallId: 'mcp',
      errorText: 'The tool call failed.',
    });
    expect(mcp(true, 'Bad input.').pop()).toMatchObject({
      errorText: 'Bad input.',
    });
    expect(mcp(true, {}).pop()).toMatchObject({
      errorText: 'The tool call failed.',
    });
    expect(mcp(false, [{ type: 'text', text: 'Found.' }]).pop()).toEqual({
      type: 'tool-output',
      toolCallId: 'mcp',
      output: [{ type: 'text', text: 'Found.' }],
    });
    expect(mcp(false, 'Found.').pop()).toEqual({
      type: 'tool-output',
      toolCallId: 'mcp',
      output: 'Found.',
    });
  });

  it('takes the page web fetch read as a source', () => {
    const updates = parse(
      {
        type: 'content_block_start',
        index: 0,
        content_block: {
          type: 'web_fetch_tool_result',
          tool_use_id: 'srv',
          content: {
            type: 'web_fetch_result',
            url: 'https://x.test/a',
            content: {
              type: 'document',
              source: { type: 'text', media_type: 'text/plain', data: 'Hi' },
              title: 'A page',
            },
          },
        },
      },
      { type: 'content_block_stop', index: 0 }
    );
    expect(updates).toContainEqual({
      type: 'source',
      source: { url: 'https://x.test/a', title: 'A page' },
    });
    expect(updates).toContainEqual(
      expect.objectContaining({ type: 'tool-output', toolCallId: 'srv' })
    );
  });

  it('fails a server tool whose result is an error', () => {
    expect(
      parse(
        {
          type: 'content_block_start',
          index: 1,
          content_block: {
            type: 'web_search_tool_result',
            tool_use_id: 'srv',
            content: {
              type: 'web_search_tool_result_error',
              error_code: 'max_uses_exceeded',
            },
          },
        },
        { type: 'content_block_stop', index: 1 }
      )
    ).toContainEqual({
      type: 'tool-error',
      toolCallId: 'srv',
      errorText: 'max_uses_exceeded',
    });
  });

  it('maps every stop reason', () => {
    const reasons = (stop: string) =>
      parse({ type: 'message_delta', delta: { stop_reason: stop } });
    expect(reasons('stop_sequence')).toEqual([
      { type: 'finish', reason: 'stop' },
    ]);
    expect(reasons('model_context_window_exceeded')).toEqual([
      { type: 'finish', reason: 'length' },
    ]);
    expect(reasons('refusal')).toEqual([{ type: 'finish', reason: 'refusal' }]);
    expect(reasons('pause_turn')).toEqual([
      { type: 'finish', reason: 'paused' },
    ]);
    expect(reasons('something_new')).toEqual([
      { type: 'finish', reason: 'other' },
    ]);
  });

  it('marks an error that a retry will not fix', () => {
    expect(
      parse({
        type: 'error',
        error: { type: 'invalid_request_error', message: 'Bad' },
      })
    ).toEqual([
      {
        type: 'error',
        message: 'Bad',
        code: 'invalid_request_error',
        retryable: false,
      },
    ]);
    expect(parse({ type: 'error' })).toEqual([
      {
        type: 'error',
        message: 'The provider reported an error.',
        code: undefined,
        retryable: false,
      },
    ]);
  });
});

describe('toAnthropicMessages', () => {
  const user = (
    text: string,
    extra: Partial<ChatMessage> = {}
  ): ChatMessage => ({
    id: `u-${text}`,
    role: 'user',
    status: 'done',
    parts: [{ id: 'p', type: 'text', text, state: 'done' }],
    ...extra,
  });

  it('rebuilds a streamed reply into exactly the assistant turn the API sent', () => {
    const streamed = reply(anthropicThinking);
    // The final Message's content, as the Messages API returns it for this
    // stream: each block as it started, with its deltas applied.
    expect(toAnthropicMessages([user('2 + 2?'), streamed])).toEqual([
      { role: 'user', content: [{ type: 'text', text: '2 + 2?' }] },
      {
        role: 'assistant',
        content: [
          {
            type: 'thinking',
            thinking: 'Add the two: 2 + 2 = 4.',
            signature: 'c2lnLW9uZQ==',
          },
          { type: 'redacted_thinking', data: 'ZW5jcnlwdGVk' },
          { type: 'thinking', thinking: '', signature: 'c2lnLXR3bw==' },
          { type: 'text', text: 'It’s **4**.' },
        ],
      },
    ]);
  });

  it('rebuilds server tools, their results and citations in stream order', () => {
    const [, assistant] = toAnthropicMessages([
      user('q'),
      reply(anthropicCitations),
    ]);
    expect(assistant.content).toEqual([
      {
        type: 'server_tool_use',
        id: 'srvtoolu_01',
        name: 'web_search',
        input: { query: 'bulma' },
      },
      {
        type: 'web_search_tool_result',
        tool_use_id: 'srvtoolu_01',
        content: [
          {
            type: 'web_search_result',
            title: 'Bulma',
            url: 'https://bulma.io/',
            encrypted_content: 'ZW5j',
            page_age: null,
          },
        ],
      },
      {
        type: 'text',
        text: 'Bulma is a CSS framework.',
        citations: [
          {
            type: 'web_search_result_location',
            url: 'https://bulma.io/',
            title: 'Bulma',
            encrypted_index: 'aWR4',
            cited_text: 'Bulma is a free, open source CSS framework',
          },
        ],
      },
      {
        type: 'text',
        text: ' The doc agrees.',
        citations: [
          {
            type: 'char_location',
            cited_text: 'Bulma is modular.',
            document_index: 0,
            document_title: 'Notes',
            start_char_index: 0,
            end_char_index: 17,
          },
        ],
      },
    ]);
  });

  it('follows a tool call with its result, and sends the model input, not the edit', () => {
    const streamed = reply(anthropicTool);
    const call = streamed.parts[1] as ChatToolCallPart;
    const done: ChatMessage = {
      ...streamed,
      parts: [
        streamed.parts[0],
        {
          ...call,
          state: 'output-available',
          output: { temp: 21 },
          approval: { id: 'a', decision: 'approved', input: { city: 'Bern' } },
        },
      ],
    };
    expect(toAnthropicMessages([user('weather?'), done]).slice(1)).toEqual([
      {
        role: 'assistant',
        content: [
          { type: 'text', text: 'Checking the weather.' },
          {
            type: 'tool_use',
            id: 'toolu_01',
            name: 'get_weather',
            input: { city: 'Zürich' },
          },
        ],
      },
      {
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: 'toolu_01',
            content: '{"temp":21}',
          },
        ],
      },
    ]);
  });

  it('sends a denial and an error as error results the model reads', () => {
    const call = (
      id: string,
      extra: Partial<ChatToolCallPart>
    ): ChatToolCallPart => ({
      id,
      type: 'tool-call',
      toolCallId: id,
      toolName: 'run',
      state: 'denied',
      inputText: '{}',
      input: {},
      ...extra,
    });
    const message: ChatMessage = {
      id: 'r',
      role: 'assistant',
      status: 'done',
      parts: [
        call('a', { approval: { id: 'x', decision: 'denied' } }),
        call('b', {
          approval: { id: 'y', decision: 'denied', note: 'Not today' },
        }),
        call('c', { state: 'output-error', errorText: 'Timed out' }),
        call('d', { state: 'output-error' }),
        call('e', { state: 'output-available', output: 'plain' }),
        call('f', { state: 'output-error', input: undefined }),
      ],
    };
    const [, results] = toAnthropicMessages([message]);
    expect(results.content).toEqual([
      {
        type: 'tool_result',
        tool_use_id: 'a',
        content: 'The user denied this tool call.',
        is_error: true,
      },
      {
        type: 'tool_result',
        tool_use_id: 'b',
        content: 'The user denied this tool call: Not today',
        is_error: true,
      },
      {
        type: 'tool_result',
        tool_use_id: 'c',
        content: 'Timed out',
        is_error: true,
      },
      {
        type: 'tool_result',
        tool_use_id: 'd',
        content: 'The tool call failed.',
        is_error: true,
      },
      { type: 'tool_result', tool_use_id: 'e', content: 'plain' },
    ]);
  });

  it('leaves out what the API cannot take back, and what the browser keeps', () => {
    const message: ChatMessage = {
      id: 'r',
      role: 'assistant',
      status: 'aborted',
      parts: [
        { id: '1', type: 'reasoning', text: 'cut', state: 'done' },
        { id: '2', type: 'text', text: '', state: 'done' },
        {
          id: '3',
          type: 'tool-call',
          toolCallId: 't',
          toolName: 'n',
          state: 'output-error',
          inputText: '{"a',
        },
        { id: '4', type: 'reasoning', text: '', state: 'done', redacted: true },
        { id: '5', type: 'source', url: 'https://x.test' },
        { id: '6', type: 'data', name: 'tasks', data: [] },
        { id: '7', type: 'data', name: ANTHROPIC_BLOCK, data: 'not a block' },
        { id: '8', type: 'text', text: 'Kept', state: 'done' },
      ],
    };
    expect(
      toAnthropicMessages([
        {
          id: 's',
          role: 'system',
          status: 'done',
          parts: [{ id: 'x', type: 'text', text: 'Be nice', state: 'done' }],
        },
        user(''),
        message,
        { id: 'p', role: 'assistant', status: 'pending', parts: [] },
      ])
    ).toEqual([
      { role: 'assistant', content: [{ type: 'text', text: 'Kept' }] },
    ]);
  });

  it('writes a tool call it never saw start from the part', () => {
    const message: ChatMessage = {
      id: 'r',
      role: 'assistant',
      status: 'done',
      parts: [
        {
          id: '1',
          type: 'tool-call',
          toolCallId: 's',
          toolName: 'web_search',
          providerExecuted: true,
          state: 'input-available',
          inputText: '{}',
          input: { q: 1 },
        },
        {
          id: '3',
          type: 'data',
          name: ANTHROPIC_BLOCK,
          data: { type: 'web_search_tool_result', tool_use_id: 's' },
        },
        {
          id: '2',
          type: 'tool-call',
          toolCallId: 'c',
          toolName: 'calc',
          state: 'output-available',
          inputText: '{}',
          input: {},
          output: 4,
        },
      ],
    };
    expect(toAnthropicMessages([message])[0].content).toEqual([
      { type: 'server_tool_use', id: 's', name: 'web_search', input: { q: 1 } },
      { type: 'web_search_tool_result', tool_use_id: 's' },
      { type: 'tool_use', id: 'c', name: 'calc', input: {} },
    ]);
  });

  it('sends a server call with no result only where the request goes on from it', () => {
    const event = (data: Record<string, unknown>) =>
      `event: ${String(data.type)}\ndata: ${JSON.stringify(data)}\n\n`;
    // A route that passes the pause on rather than resuming it.
    const paused = reply(
      event({ type: 'message_start', message: { id: 'm', content: [] } }) +
        event({
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'text', text: '' },
        }) +
        event({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'text_delta', text: 'Searching.' },
        }) +
        event({ type: 'content_block_stop', index: 0 }) +
        event({
          type: 'content_block_start',
          index: 1,
          content_block: {
            type: 'server_tool_use',
            id: 'srv',
            name: 'web_search',
            input: {},
          },
        }) +
        event({
          type: 'content_block_delta',
          index: 1,
          delta: {
            type: 'input_json_delta',
            partial_json: '{"query":"bulma"}',
          },
        }) +
        event({ type: 'content_block_stop', index: 1 }) +
        event({ type: 'message_delta', delta: { stop_reason: 'pause_turn' } }) +
        event({ type: 'message_stop' })
    );
    expect(paused).toMatchObject({ status: 'done', finishReason: 'paused' });
    const types = (messages: ChatMessage[]) =>
      toAnthropicMessages(messages).map(entry =>
        entry.content.map(block => block.type)
      );
    // At the end, it's the turn to resume.
    expect(types([user('q'), paused])).toEqual([
      ['text'],
      ['text', 'server_tool_use'],
    ]);
    // Before a new question, it's a call with no result, which the API
    // refuses.
    expect(types([user('q'), paused, user('next')])).toEqual([
      ['text'],
      ['text'],
      ['text'],
    ]);
    // Before the browser's own results for the same turn, the API runs it
    // once it has them.
    const withResults: ChatMessage = {
      id: 'r',
      role: 'assistant',
      status: 'done',
      parts: [
        {
          id: '1',
          type: 'tool-call',
          toolCallId: 's',
          toolName: 'web_search',
          providerExecuted: true,
          state: 'input-available',
          inputText: '{}',
          input: { q: 1 },
        },
        {
          id: '2',
          type: 'tool-call',
          toolCallId: 'c',
          toolName: 'calc',
          state: 'output-available',
          inputText: '{}',
          input: {},
          output: 4,
        },
      ],
    };
    expect(types([withResults])).toEqual([
      ['server_tool_use', 'tool_use'],
      ['tool_result'],
    ]);
    // With a new question after the results, the turn is over.
    expect(types([withResults, user('next')])).toEqual([
      ['tool_use'],
      ['tool_result'],
      ['text'],
    ]);
    // Nor in a step that a later one follows.
    const [serverCall] = withResults.parts;
    const earlier: ChatMessage = {
      ...withResults,
      parts: [
        serverCall,
        { id: 's2', type: 'step' },
        { id: 't', type: 'text', text: 'Done.', state: 'done' },
      ],
    };
    expect(types([earlier])).toEqual([['text']]);
    // A call whose result came back goes back with it either way.
    expect(
      types([user('q'), reply(anthropicCitations), user('next')])[1]
    ).toContain('server_tool_use');
  });

  it('leaves out a client call that has no result, as a pair', () => {
    // Restored while it waited: a tool_use with no tool_result is refused.
    const message: ChatMessage = {
      id: 'r',
      role: 'assistant',
      status: 'done',
      parts: [
        { id: 't', type: 'text', text: 'Checking.', state: 'done' },
        {
          id: '1',
          type: 'tool-call',
          toolCallId: 'waiting',
          toolName: 'calc',
          state: 'awaiting-approval',
          inputText: '{}',
          input: {},
          approval: { id: 'a' },
        },
        {
          id: '2',
          type: 'tool-call',
          toolCallId: 'running',
          toolName: 'calc',
          state: 'input-available',
          inputText: '{}',
          input: {},
        },
      ],
    };
    expect(toAnthropicMessages([message])).toEqual([
      { role: 'assistant', content: [{ type: 'text', text: 'Checking.' }] },
    ]);
  });

  it('sends images and PDFs, inline or by URL', () => {
    const message: ChatMessage = {
      id: 'u',
      role: 'user',
      status: 'done',
      parts: [
        {
          id: '1',
          type: 'file',
          url: 'data:image/png;base64,iVBO',
          mediaType: 'image/png',
        },
        {
          id: '2',
          type: 'file',
          url: 'https://x.test/a.pdf',
          mediaType: 'application/pdf',
        },
        {
          id: '3',
          type: 'file',
          url: 'data:application/pdf;name=a.pdf;base64,JVBE',
          mediaType: 'application/pdf',
        },
        // A URL's scheme and parameters take any case.
        {
          id: '4',
          type: 'file',
          url: 'DATA:IMAGE/PNG;BASE64,iVBO',
          mediaType: 'image/png',
        },
        { id: '6', type: 'text', text: 'Look', state: 'done' },
      ],
    };
    expect(toAnthropicMessages([message])[0].content).toEqual([
      {
        type: 'image',
        source: { type: 'base64', media_type: 'image/png', data: 'iVBO' },
      },
      {
        type: 'document',
        source: { type: 'url', url: 'https://x.test/a.pdf' },
      },
      {
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: 'JVBE' },
      },
      {
        type: 'image',
        source: { type: 'base64', media_type: 'image/png', data: 'iVBO' },
      },
      { type: 'text', text: 'Look' },
    ]);
  });

  it('fails on a file it cannot send, rather than leave it out', () => {
    const withFile = (
      url: string,
      mediaType: string,
      name?: string
    ): ChatMessage[] => [
      {
        id: 'u',
        role: 'user',
        status: 'done',
        parts: [
          { id: 'f', type: 'file', url, mediaType, ...(name ? { name } : {}) },
        ],
      },
    ];
    expect(() =>
      toAnthropicMessages(withFile('/uploads/a.png', 'image/png', 'a.png'))
    ).toThrow(
      expect.objectContaining({
        code: 'file-url',
        retryable: false,
        message:
          "a.png can't be sent: its URL must be an absolute https: URL or a data: URL.",
      })
    );
    expect(() =>
      toAnthropicMessages(withFile('blob:abc', 'application/pdf'))
    ).toThrow(expect.objectContaining({ code: 'file-url' }));
    // A data: URL that isn't base64 isn't sent as an address to fetch.
    expect(() =>
      toAnthropicMessages(
        withFile('data:image/svg+xml,%3Csvg%3E', 'image/png', 'a.svg')
      )
    ).toThrow(
      expect.objectContaining({
        code: 'file-url',
        message: "a.svg can't be sent: its data: URL must be base64.",
      })
    );
    expect(() =>
      toAnthropicMessages(withFile('data:image/png,x', 'image/png'))
    ).toThrow(
      expect.objectContaining({
        message: "A file can't be sent: its data: URL must be base64.",
      })
    );
    // A media type takes any case.
    const blocks = (mediaType: string) =>
      toAnthropicMessages(withFile('https://x.test/f', mediaType)).flatMap(
        message =>
          (message.content as { type: string }[]).map(block => block.type)
      );
    expect(blocks('Image/PNG')).toEqual(['image']);
    expect(blocks('Application/PDF')).toEqual(['document']);
    expect(() =>
      toAnthropicMessages(
        withFile('https://x.test/a.zip', 'application/zip', 'a.zip')
      )
    ).toThrow(
      expect.objectContaining({
        code: 'file-refused',
        message: "a.zip can't be sent: this chat doesn't take application/zip.",
      })
    );
  });
});

describe('anthropicAdapter', () => {
  it("posts the messages to your route, beside the hook's body", () => {
    const request = anthropicAdapter({
      url: '/api/claude',
      headers: () => ({ 'X-Token': 't' }),
      credentials: 'include',
    }).buildRequest({
      messages: [
        {
          id: 'u',
          role: 'user',
          status: 'done',
          parts: [{ id: 'p', type: 'text', text: 'Hi', state: 'done' }],
        },
      ],
      trigger: 'send',
      body: { conversationId: 'c1', messages: 'overridden' },
    });
    expect(request.url).toBe('/api/claude');
    expect(request.init).toMatchObject({
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Token': 't' },
    });
    expect(JSON.parse(String(request.init.body))).toEqual({
      conversationId: 'c1',
      messages: [{ role: 'user', content: [{ type: 'text', text: 'Hi' }] }],
    });
  });

  it('defaults to /api/chat, and to the global fetch', () => {
    const plain = anthropicAdapter();
    expect(plain.buildRequest({ messages: [], trigger: 'send' }).url).toBe(
      '/api/chat'
    );
    expect(plain.fetch).toBeUndefined();
    expect(plain.format).toBe('sse');
  });
});
