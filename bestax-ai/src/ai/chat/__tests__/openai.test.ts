import { createOpenAIParser, openAIAdapter, toOpenAIMessages } from '../openai';
import type { ChatMessage, ChatToolCallPart } from '../types';
import {
  openAIReasoning,
  openAIRefusal,
  openAIText,
  openAITools,
} from './fixtures';
import { cutAt, encode, replyFrom } from './helpers';

const adapter = openAIAdapter();
const deepseek = openAIAdapter({ reasoningField: 'reasoning_content' });
const reply = (text: string, using = adapter) =>
  replyFrom(using, [encode(text)]);
const parse = (...data: unknown[]) => {
  const parser = createOpenAIParser();
  return data.flatMap(entry =>
    parser({
      event: 'message',
      data: typeof entry === 'string' ? entry : JSON.stringify(entry),
      id: '',
    })
  );
};

describe('the OpenAI-compatible parser', () => {
  it('streams content as text, finishes, and skips the usage chunk', () => {
    expect(reply(openAIText)).toMatchObject({
      status: 'done',
      finishReason: 'stop',
      parts: [{ type: 'text', text: 'Hi — ünïcode ✓', state: 'done' }],
    });
  });

  it('builds parallel tool calls from fragments keyed by index', () => {
    const message = reply(openAITools);
    expect(message.finishReason).toBe('tool-calls');
    expect(message.status).toBe('awaiting-action');
    expect(message.parts).toMatchObject([
      {
        toolCallId: 'call_a',
        toolName: 'get_weather',
        inputText: '{"city":"Oslo"}',
        input: { city: 'Oslo' },
        state: 'awaiting-approval',
      },
      {
        toolCallId: 'call_b',
        toolName: 'get_time',
        inputText: '{"zone":"CET"}',
        input: { zone: 'CET' },
      },
    ]);
  });

  it('reads reasoning from the field a provider names', () => {
    expect(reply(openAIReasoning, deepseek).parts).toMatchObject([
      { type: 'reasoning', text: 'Thinking.', state: 'done' },
      { type: 'text', text: 'Answer.' },
    ]);
    // Without the option the field means nothing.
    expect(reply(openAIReasoning).parts).toMatchObject([
      { type: 'text', text: 'Answer.' },
    ]);
  });

  it('streams a refusal as text, and finishes as a refusal', () => {
    expect(reply(openAIRefusal)).toMatchObject({
      finishReason: 'refusal',
      parts: [
        {
          type: 'text',
          text: "I can't help with that.",
          providerData: { openai: { refusal: true } },
        },
      ],
    });
  });

  it('gives every fixture the same reply at every byte split', () => {
    for (const text of [openAIText, openAITools, openAIRefusal]) {
      const body = encode(text);
      const expected = replyFrom(adapter, [body]);
      for (let at = 1; at < body.length; at++) {
        expect(replyFrom(adapter, cutAt(body, [at]))).toEqual(expected);
      }
    }
    const body = encode(openAIReasoning);
    const expected = replyFrom(deepseek, [body]);
    for (let at = 1; at < body.length; at++) {
      expect(replyFrom(deepseek, cutAt(body, [at]))).toEqual(expected);
    }
  });

  it('ends a stream with no [DONE] once it has finished, and fails one cut before', () => {
    expect(reply(openAIText.replace('data: [DONE]\n\n', '')).status).toBe(
      'done'
    );
    expect(
      reply(
        openAIText.slice(0, openAIText.indexOf('"finish_reason":"stop"') - 60)
      ).status
    ).toBe('error');
  });

  it('reads an error chunk, and a chunk that is not JSON', () => {
    expect(
      parse({ error: { message: 'Rate limited', code: 'rate_limit' } })
    ).toEqual([{ type: 'error', message: 'Rate limited', code: 'rate_limit' }]);
    expect(parse({ error: { type: 'server_error' } })).toEqual([
      {
        type: 'error',
        message: 'The provider reported an error.',
        code: 'server_error',
      },
    ]);
    expect(parse('not json')).toEqual([
      expect.objectContaining({ type: 'error', code: 'invalid-event' }),
    ]);
    expect(parse({ choices: [] }, { choices: ['odd'] })).toEqual([]);
  });

  it('fails a call whose arguments are not a JSON object, and takes none as empty', () => {
    const updates = parse(
      {
        choices: [
          {
            delta: {
              tool_calls: [
                { index: 0, id: 'x', function: { name: 'f', arguments: '[' } },
              ],
            },
          },
        ],
      },
      {
        choices: [
          {
            delta: {
              tool_calls: [null, {}, { index: 1, function: { name: 'g' } }],
            },
          },
        ],
      },
      { choices: [{ delta: {}, finish_reason: 'function_call' }] }
    );
    expect(updates).toContainEqual({
      type: 'tool-error',
      toolCallId: 'x',
      errorText: "The tool call's arguments aren't a JSON object.",
    });
    expect(updates).toContainEqual(
      expect.objectContaining({ type: 'tool-input', input: {} })
    );
    expect(updates.pop()).toEqual({ type: 'finish', reason: 'tool-calls' });
  });

  it('goes back to a call its id names again, when a provider leaves out the index', () => {
    const fragment = (fragment: Record<string, unknown>) => ({
      choices: [{ delta: { tool_calls: [fragment] } }],
    });
    const updates = parse(
      fragment({ id: 'a', function: { name: 'f', arguments: '{"x":' } }),
      fragment({ id: 'b', function: { name: 'g', arguments: '{"y":2}' } }),
      fragment({ id: 'a', function: { arguments: '1' } }),
      // With no id, a fragment goes on with the call named last.
      fragment({ function: { arguments: '}' } }),
      { choices: [{ delta: {}, finish_reason: 'tool_calls' }] }
    );
    expect(updates.filter(update => update.type === 'tool-start').length).toBe(
      2
    );
    expect(
      updates.filter(
        update => update.type === 'tool-input' || update.type === 'tool-error'
      )
    ).toEqual([
      { type: 'tool-input', toolCallId: 'a', input: { x: 1 } },
      { type: 'tool-input', toolCallId: 'b', input: { y: 2 } },
    ]);
  });

  it('keeps each call to its own fragments when indexes and ids mix', () => {
    const fragment = (fragment: Record<string, unknown>) => ({
      choices: [{ delta: { tool_calls: [fragment] } }],
    });
    const updates = parse(
      fragment({
        index: 0,
        id: 'a',
        function: { name: 'f', arguments: '{"x":' },
      }),
      fragment({
        index: 1,
        id: 'b',
        function: { name: 'g', arguments: '{"y":' },
      }),
      // An id alone, then an index alone.
      fragment({ id: 'b', function: { arguments: '2}' } }),
      fragment({ index: 0, function: { arguments: '1}' } }),
      { choices: [{ delta: {}, finish_reason: 'tool_calls' }] }
    );
    expect(
      updates.filter(
        update => update.type === 'tool-input' || update.type === 'tool-error'
      )
    ).toEqual([
      { type: 'tool-input', toolCallId: 'a', input: { x: 1 } },
      { type: 'tool-input', toolCallId: 'b', input: { y: 2 } },
    ]);
  });

  it('starts a new call for a new id, when a provider leaves out the index', () => {
    const updates = parse(
      {
        choices: [
          {
            delta: {
              tool_calls: [
                { id: 'a', function: { name: 'f', arguments: '{"x":1}' } },
              ],
            },
          },
        ],
      },
      {
        choices: [
          {
            delta: {
              tool_calls: [
                { id: 'b', function: { name: 'g', arguments: '{"y":2}' } },
              ],
            },
          },
        ],
      },
      {
        choices: [{ delta: { tool_calls: [{ function: { arguments: '' } }] } }],
      },
      { choices: [{ delta: {}, finish_reason: 'tool_calls' }] }
    );
    expect(updates.filter(update => update.type === 'tool-input')).toEqual([
      { type: 'tool-input', toolCallId: 'a', input: { x: 1 } },
      { type: 'tool-input', toolCallId: 'b', input: { y: 2 } },
    ]);
  });

  it('fails a call the token limit cut short, making up no input', () => {
    const updates = parse(
      {
        choices: [
          {
            delta: {
              tool_calls: [
                {
                  index: 0,
                  id: 'done',
                  function: { name: 'f', arguments: '{"a":1}' },
                },
                { index: 1, id: 'cut', function: { name: 'g' } },
              ],
            },
          },
        ],
      },
      { choices: [{ delta: {}, finish_reason: 'length' }] }
    );
    expect(updates).toContainEqual({
      type: 'tool-input',
      toolCallId: 'done',
      input: { a: 1 },
    });
    expect(updates).toContainEqual({
      type: 'tool-error',
      toolCallId: 'cut',
      errorText:
        "The reply ran out of tokens before the call's arguments finished.",
    });
    expect(updates.pop()).toEqual({ type: 'finish', reason: 'length' });
  });

  it('maps the other finish reasons', () => {
    const finish = (reason: string) =>
      parse({ choices: [{ delta: {}, finish_reason: reason }] }).pop();
    expect(finish('length')).toEqual({ type: 'finish', reason: 'length' });
    expect(finish('content_filter')).toEqual({
      type: 'finish',
      reason: 'content-filter',
    });
    expect(finish('something_new')).toEqual({
      type: 'finish',
      reason: 'other',
    });
  });

  it('starts a new text part when content follows a tool call', () => {
    const updates = parse(
      { choices: [{ delta: { content: 'a' } }] },
      {
        choices: [
          {
            delta: {
              tool_calls: [{ index: 0, id: 'c', function: { name: 'f' } }],
            },
          },
        ],
      },
      { choices: [{ delta: { content: 'b' } }] }
    );
    expect(updates.filter(update => update.type === 'part-start')).toHaveLength(
      2
    );
  });
});

describe('toOpenAIMessages', () => {
  it('sends a reply step by step, arguments as streamed, then each result', () => {
    const streamed = reply(openAITools);
    const [first, second] = streamed.parts as ChatToolCallPart[];
    const message: ChatMessage = {
      ...streamed,
      parts: [
        { id: 't', type: 'text', text: 'Let me check.', state: 'done' },
        { ...first, state: 'output-available', output: { temp: 3 } },
        {
          ...second,
          state: 'denied',
          approval: { id: 'a', decision: 'denied', note: 'No' },
        },
        { id: 's', type: 'step' },
        { id: 'u', type: 'text', text: 'It is 3°.', state: 'done' },
      ],
    };
    expect(
      toOpenAIMessages([
        {
          id: 'q',
          role: 'user',
          status: 'done',
          parts: [{ id: 'p', type: 'text', text: 'Oslo?', state: 'done' }],
        },
        message,
      ])
    ).toEqual([
      { role: 'user', content: 'Oslo?' },
      {
        role: 'assistant',
        content: 'Let me check.',
        tool_calls: [
          {
            id: 'call_a',
            type: 'function',
            function: { name: 'get_weather', arguments: '{"city":"Oslo"}' },
          },
          {
            id: 'call_b',
            type: 'function',
            function: { name: 'get_time', arguments: '{"zone":"CET"}' },
          },
        ],
      },
      { role: 'tool', tool_call_id: 'call_a', content: '{"temp":3}' },
      {
        role: 'tool',
        tool_call_id: 'call_b',
        content: 'The user denied this tool call: No',
      },
      { role: 'assistant', content: 'It is 3°.' },
    ]);
  });

  it('sends a failed call as its error, and builds arguments it never streamed', () => {
    const message: ChatMessage = {
      id: 'r',
      role: 'assistant',
      status: 'done',
      parts: [
        {
          id: '1',
          type: 'tool-call',
          toolCallId: 'c',
          toolName: 'f',
          state: 'output-error',
          inputText: '',
          input: { a: 1 },
        },
        {
          id: '2',
          type: 'tool-call',
          toolCallId: 'd',
          toolName: 'g',
          state: 'output-error',
          inputText: '',
          input: {},
          errorText: 'Nope',
        },
      ],
    };
    expect(toOpenAIMessages([message])).toEqual([
      {
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            id: 'c',
            type: 'function',
            function: { name: 'f', arguments: '{"a":1}' },
          },
          {
            id: 'd',
            type: 'function',
            function: { name: 'g', arguments: '{}' },
          },
        ],
      },
      { role: 'tool', tool_call_id: 'c', content: 'The tool call failed.' },
      { role: 'tool', tool_call_id: 'd', content: 'Nope' },
    ]);
  });

  it('sends a refusal in its own field, and reasoning when asked', () => {
    expect(toOpenAIMessages([reply(openAIRefusal)])).toEqual([
      { role: 'assistant', content: null, refusal: "I can't help with that." },
    ]);
    expect(
      toOpenAIMessages([reply(openAIReasoning, deepseek)], 'reasoning_content')
    ).toEqual([
      { role: 'assistant', content: 'Answer.', reasoning_content: 'Thinking.' },
    ]);
    expect(toOpenAIMessages([reply(openAIReasoning, deepseek)])).toEqual([
      { role: 'assistant', content: 'Answer.' },
    ]);
  });

  it('sends images as content parts, and fails on any other file', () => {
    const withFile = (url: string, mediaType: string): ChatMessage[] => [
      {
        id: 'u',
        role: 'user',
        status: 'done',
        parts: [
          { id: '1', type: 'text', text: 'See', state: 'done' },
          { id: '2', type: 'file', url, mediaType, name: 'f' },
        ],
      },
    ];
    expect(
      toOpenAIMessages(withFile('https://x.test/a.png', 'image/png'))
    ).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'See' },
          { type: 'image_url', image_url: { url: 'https://x.test/a.png' } },
        ],
      },
    ]);
    // A media type takes any case.
    expect(
      toOpenAIMessages(withFile('https://x.test/a.png', 'IMAGE/PNG'))[0].content
    ).toContainEqual({
      type: 'image_url',
      image_url: { url: 'https://x.test/a.png' },
    });
    expect(() =>
      toOpenAIMessages(
        withFile('data:application/pdf;base64,JVBE', 'application/pdf')
      )
    ).toThrow(expect.objectContaining({ code: 'file-refused' }));
    expect(() => toOpenAIMessages(withFile('/a.png', 'image/png'))).toThrow(
      expect.objectContaining({ code: 'file-url' })
    );
    expect(openAIAdapter().accept).toEqual([
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
    ]);
  });
  it('leaves out a call that has no result yet', () => {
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
          state: 'input-available',
          inputText: '{}',
          input: {},
        },
      ],
    };
    expect(toOpenAIMessages([message])).toEqual([
      { role: 'assistant', content: 'Checking.' },
    ]);
  });

  it('leaves out empty messages, system messages and empty steps', () => {
    expect(
      toOpenAIMessages([
        { id: 'u', role: 'user', status: 'done', parts: [] },
        {
          id: 's',
          role: 'system',
          status: 'done',
          parts: [{ id: 'x', type: 'text', text: 'Rules', state: 'done' }],
        },
        {
          id: 'r',
          role: 'assistant',
          status: 'error',
          parts: [{ id: 'y', type: 'reasoning', text: 'hm', state: 'done' }],
        },
      ])
    ).toEqual([]);
  });
});

describe('openAIAdapter', () => {
  it('posts the messages, with the reasoning field when asked', () => {
    const { init } = deepseek.buildRequest({
      messages: [reply(openAIReasoning, deepseek)],
      trigger: 'continue',
    });
    expect(JSON.parse(String(init.body))).toEqual({
      messages: [
        {
          role: 'assistant',
          content: 'Answer.',
          reasoning_content: 'Thinking.',
        },
      ],
    });
  });
});
