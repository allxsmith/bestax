import { aiSdkAdapter, createAiSdkParser, toAiSdkMessages } from '../aiSdk';
import type { ChatMessage, ChatToolCallPart } from '../types';
import { aiSdkFull, aiSdkOutputs } from './fixtures';
import { cutAt, encode, replyFrom } from './helpers';

const adapter = aiSdkAdapter();
const reply = (text: string) => replyFrom(adapter, [encode(text)]);
const parse = (...chunks: unknown[]) => {
  const parser = createAiSdkParser();
  return chunks.flatMap(chunk =>
    parser({
      event: 'message',
      data: typeof chunk === 'string' ? chunk : JSON.stringify(chunk),
      id: '',
    })
  );
};

describe('the AI SDK stream parser', () => {
  it('reads reasoning, text, sources, files, data and an approval request', () => {
    const message = reply(aiSdkFull);
    expect(message.status).toBe('awaiting-action');
    expect(message.finishReason).toBe('tool-calls');
    expect(message.parts).toMatchObject([
      { type: 'reasoning', text: 'Plan: look it up.', state: 'done' },
      { type: 'text', text: 'Looking that up…', state: 'done' },
      { type: 'source', url: 'https://bulma.io/', title: 'Bulma' },
      { type: 'source', mediaType: 'application/pdf', title: 'Spec' },
      {
        type: 'file',
        url: 'https://example.com/chart.png',
        mediaType: 'image/png',
      },
      // The second chunk with the same id replaced the first's data.
      {
        type: 'data',
        id: 'tasks',
        name: 'tasks',
        data: [{ title: 'Read', done: true }],
      },
      {
        type: 'tool-call',
        toolCallId: 'call_1',
        toolName: 'deleteFile',
        inputText: '{"path":"a.txt"}',
        input: { path: 'a.txt' },
        state: 'awaiting-approval',
        approval: { id: 'appr_1', reason: 'Deletes a file' },
        providerData: {
          aiSdk: { approval: { descriptor: { scope: 'files:delete' } } },
        },
      },
    ]);
  });

  it('reads outputs, errors, dynamic tools, steps and a reset step', () => {
    const message = reply(aiSdkOutputs);
    expect(message.status).toBe('done');
    expect(message.finishReason).toBe('stop');
    expect(message.parts).toMatchObject([
      {
        type: 'tool-call',
        toolCallId: 'call_2',
        providerExecuted: true,
        state: 'output-available',
        output: { hits: 3 },
      },
      {
        type: 'tool-call',
        toolCallId: 'call_3',
        state: 'output-error',
        errorText: 'No server',
        providerData: { aiSdk: { dynamic: true } },
      },
      { type: 'step' },
      { type: 'text', text: 'Done.' },
    ]);
  });

  it('gives each fixture the same reply at every byte split', () => {
    for (const text of [aiSdkFull, aiSdkOutputs]) {
      const body = encode(text);
      const expected = replyFrom(adapter, [body]);
      for (let at = 1; at < body.length; at++) {
        expect(replyFrom(adapter, cutAt(body, [at]))).toEqual(expected);
      }
    }
  });

  it('reads error, abort, denial, input errors and provider metadata', () => {
    expect(
      parse(
        { type: 'error', errorText: 'Boom' },
        { type: 'error' },
        { type: 'abort', reason: 'user' },
        { type: 'tool-output-denied', toolCallId: 'c' },
        {
          type: 'tool-input-error',
          toolCallId: 'd',
          toolName: 'f',
          input: 1,
          errorText: 'Bad',
        },
        { type: 'tool-input-error', toolCallId: 'e', toolName: 'f', input: 1 },
        { type: 'tool-output-error', toolCallId: 'e' },
        {
          type: 'text-start',
          id: 'm',
          providerMetadata: { openai: { itemId: 'i' } },
        },
        {
          type: 'text-end',
          id: 'm',
          providerMetadata: { openai: { itemId: 'i' } },
        },
        { type: 'text-delta', id: 'm' },
        { type: 'tool-input-delta', toolCallId: 'd' },
        { type: 'file', url: 'x' },
        {
          type: 'file',
          url: 'https://x.test/a.txt',
          mediaType: 'text/plain',
          filename: 'a.txt',
        },
        {
          type: 'source-document',
          sourceId: 's',
          mediaType: 'text/plain',
          title: 'T',
          filename: 'f.txt',
        },
        { type: 'finish', finishReason: 'content-filter' },
        { type: 'finish', finishReason: 'unknown' },
        { type: 'message-metadata', messageMetadata: {} },
        { type: 'tool-approval-response', approvalId: 'a', approved: true },
        { type: 'finish-step' }
      )
    ).toEqual([
      { type: 'error', message: 'Boom' },
      { type: 'error', message: 'The server reported an error.' },
      { type: 'abort' },
      {
        type: 'tool-denied',
        toolCallId: 'c',
        providerData: { aiSdk: { outputDenied: true } },
      },
      {
        type: 'tool-input',
        toolCallId: 'd',
        toolName: 'f',
        input: 1,
        providerData: { aiSdk: {} },
      },
      { type: 'tool-error', toolCallId: 'd', errorText: 'Bad' },
      {
        type: 'tool-input',
        toolCallId: 'e',
        toolName: 'f',
        input: 1,
        providerData: { aiSdk: {} },
      },
      {
        type: 'tool-error',
        toolCallId: 'e',
        errorText: 'The input is not valid.',
      },
      {
        type: 'tool-error',
        toolCallId: 'e',
        errorText: 'The tool call failed.',
      },
      {
        type: 'part-start',
        key: 'm',
        kind: 'text',
        providerData: {
          aiSdk: { providerMetadata: { openai: { itemId: 'i' } } },
        },
      },
      {
        type: 'part-end',
        key: 'm',
        providerData: {
          aiSdk: { providerMetadata: { openai: { itemId: 'i' } } },
        },
      },
      {
        type: 'file',
        file: {
          url: 'https://x.test/a.txt',
          mediaType: 'text/plain',
          name: 'a.txt',
        },
      },
      {
        type: 'source',
        source: {
          url: undefined,
          title: 'T',
          mediaType: 'text/plain',
          providerData: { aiSdk: { sourceId: 's', filename: 'f.txt' } },
        },
      },
      { type: 'finish', reason: 'content-filter' },
      { type: 'finish', reason: 'other' },
      { type: 'metadata', metadata: {} },
    ]);
  });

  it("keeps the message's metadata, from the start, on its own and at the finish, and sends it back", () => {
    const sse = (chunk: unknown) => `data: ${JSON.stringify(chunk)}\n\n`;
    const message = reply(
      sse({
        type: 'start',
        messageId: 'm',
        messageMetadata: { model: 'm1', usage: { input: 1 } },
      }) +
        sse({ type: 'text-start', id: 't' }) +
        sse({ type: 'text-delta', id: 't', delta: 'Hi' }) +
        sse({ type: 'text-end', id: 't' }) +
        sse({
          type: 'message-metadata',
          messageMetadata: { usage: { output: 2 } },
        }) +
        sse({
          type: 'finish',
          finishReason: 'stop',
          messageMetadata: { done: true },
        }) +
        'data: [DONE]\n\n'
    );
    expect(message.metadata).toEqual({
      model: 'm1',
      usage: { input: 1, output: 2 },
      done: true,
    });
    expect(toAiSdkMessages([message])[0].metadata).toEqual(message.metadata);
    // A field named like a setter stays a field, and comes back as it went.
    const odd = reply(
      sse({ type: 'start', messageId: 'm', messageMetadata: { a: 1 } }) +
        '' +
        `data: {"type":"message-metadata","messageMetadata":{"__proto__":{"x":1}}}\n\n` +
        sse({ type: 'finish', finishReason: 'stop' }) +
        'data: [DONE]\n\n'
    );
    expect(Object.getPrototypeOf(odd.metadata)).toBe(Object.prototype);
    expect(JSON.stringify(odd.metadata)).toBe('{"a":1,"__proto__":{"x":1}}');
    expect(JSON.stringify(toAiSdkMessages([odd])[0].metadata)).toBe(
      '{"a":1,"__proto__":{"x":1}}'
    );
    // A value that isn't an object replaces what was there.
    expect(
      parse({ type: 'message-metadata', messageMetadata: 'note' })
    ).toEqual([{ type: 'metadata', metadata: 'note' }]);
  });

  it('leaves a preliminary output for the final one', () => {
    expect(
      parse(
        {
          type: 'tool-output-available',
          toolCallId: 'c',
          output: 1,
          preliminary: true,
        },
        { type: 'tool-output-available', toolCallId: 'c', output: 2 }
      )
    ).toEqual([{ type: 'tool-output', toolCallId: 'c', output: 2 }]);
  });

  it('asks nothing for an automatic decision, or a request with no id', () => {
    expect(
      parse(
        {
          type: 'tool-approval-request',
          toolCallId: 'c',
          approvalId: 'a',
          isAutomatic: true,
        },
        { type: 'tool-approval-request', toolCallId: 'c' }
      )
    ).toEqual([]);
    expect(
      parse({
        type: 'tool-approval-request',
        toolCallId: 'c',
        approvalId: 'a',
        signature: 'sig',
      })
    ).toEqual([
      {
        type: 'tool-approval',
        toolCallId: 'c',
        approvalId: 'a',
        reason: undefined,
        providerData: { aiSdk: { approval: { signature: 'sig' } } },
      },
    ]);
  });

  it('reports a chunk that is not JSON, and ends a stream with no [DONE] once finished', () => {
    expect(parse('nope')).toEqual([
      expect.objectContaining({ type: 'error', code: 'invalid-event' }),
    ]);
    expect(reply(aiSdkOutputs.replace('data: [DONE]\n\n', '')).status).toBe(
      'done'
    );
    expect(
      reply(
        aiSdkOutputs.slice(0, aiSdkOutputs.indexOf('{"type":"finish"}') - 6)
      ).status
    ).toBe('error');
  });
});

describe('toAiSdkMessages', () => {
  const call = (extra: Partial<ChatToolCallPart>): ChatToolCallPart => ({
    id: 'p',
    type: 'tool-call',
    toolCallId: 'c',
    toolName: 'deleteFile',
    state: 'input-available',
    inputText: '{"path":"a"}',
    input: { path: 'a' },
    ...extra,
  });
  const assistant = (...parts: ChatMessage['parts']): ChatMessage => ({
    id: 'r',
    role: 'assistant',
    status: 'done',
    parts,
  });
  const partsOf = (message: ChatMessage) => toAiSdkMessages([message])[0].parts;

  it('sends tool calls in the states the SDK defines, decisions included', () => {
    const descriptor = {
      aiSdk: { approval: { descriptor: { scope: 's' }, signature: 'sig' } },
    };
    expect(
      partsOf(
        assistant(
          // Stopped before its input finished: it can't go back.
          call({
            state: 'output-error',
            input: undefined,
            errorText: 'Stopped before the input finished.',
          }),
          call({ state: 'input-available' }),
          call({
            state: 'awaiting-approval',
            approval: { id: 'a', reason: 'Why', fromServer: true },
            providerData: descriptor,
          }),
          call({
            state: 'running',
            approval: {
              id: 'a',
              decision: 'approved',
              reason: 'Why',
              fromServer: true,
            },
            providerData: descriptor,
          }),
          call({
            state: 'denied',
            approval: {
              id: 'b',
              decision: 'denied',
              note: 'No',
              fromServer: true,
            },
          }),
          call({
            state: 'denied',
            approval: { id: 'b', decision: 'denied', fromServer: true },
            providerData: { aiSdk: { outputDenied: true } },
          }),
          call({
            state: 'output-available',
            output: 1,
            approval: { id: 'c', decision: 'approved', fromServer: true },
          }),
          call({
            state: 'output-available',
            output: 2,
            providerExecuted: true,
          }),
          call({
            state: 'output-error',
            errorText: 'Bad',
            providerData: { aiSdk: { dynamic: true } },
          }),
          call({ state: 'output-error' })
        )
      )
    ).toEqual([
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'input-available',
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'approval-requested',
        approval: {
          id: 'a',
          requestReason: 'Why',
          descriptor: { scope: 's' },
          signature: 'sig',
        },
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'approval-responded',
        approval: {
          id: 'a',
          approved: true,
          requestReason: 'Why',
          descriptor: { scope: 's' },
          signature: 'sig',
        },
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'approval-responded',
        approval: { id: 'b', approved: false, reason: 'No' },
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'output-denied',
        approval: { id: 'b', approved: false },
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'output-available',
        output: 1,
        approval: { id: 'c', approved: true },
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        providerExecuted: true,
        input: { path: 'a' },
        state: 'output-available',
        output: 2,
      },
      {
        type: 'dynamic-tool',
        toolName: 'deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'output-error',
        errorText: 'Bad',
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'output-error',
        errorText: 'The tool call failed.',
      },
    ]);
  });

  it('sends a decision the browser asked for as no approval the server issued', () => {
    // An unlisted tool, or needsApproval, with no server approval request.
    expect(
      partsOf(
        assistant(
          call({ state: 'awaiting-approval', approval: { id: 'local' } }),
          call({
            state: 'running',
            approval: { id: 'local', decision: 'approved' },
          }),
          call({
            state: 'denied',
            approval: { id: 'local', decision: 'denied', note: 'No' },
          }),
          call({
            state: 'output-available',
            output: 1,
            approval: { id: 'local', decision: 'approved' },
          })
        )
      )
    ).toEqual([
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'input-available',
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'input-available',
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'output-error',
        errorText: 'The user denied this tool call: No',
      },
      {
        type: 'tool-deleteFile',
        toolCallId: 'c',
        input: { path: 'a' },
        state: 'output-available',
        output: 1,
      },
    ]);
  });

  it('sends the other parts in their UI message shapes', () => {
    expect(
      partsOf(
        assistant(
          {
            id: '1',
            type: 'text',
            text: 'Hi',
            state: 'done',
            providerData: { aiSdk: { providerMetadata: { x: { y: 1 } } } },
          },
          { id: '2', type: 'reasoning', text: 'Hm', state: 'done' },
          { id: '3', type: 'step' },
          {
            id: '4',
            type: 'source',
            url: 'https://x.test',
            title: 'X',
            providerData: { aiSdk: { sourceId: 'src' } },
          },
          { id: '5', type: 'source', url: 'https://y.test' },
          {
            id: '6',
            type: 'source',
            title: 'Doc',
            mediaType: 'application/pdf',
            providerData: { aiSdk: { filename: 'd.pdf' } },
          },
          { id: '7', type: 'source' },
          {
            id: '8',
            type: 'file',
            url: 'https://x.test/a.png',
            mediaType: 'image/png',
            name: 'a.png',
          },
          {
            id: '9',
            type: 'file',
            url: 'https://x.test/b.png',
            mediaType: 'image/png',
          },
          { id: '10', type: 'data', name: 'tasks', data: [] }
        )
      )
    ).toEqual([
      {
        type: 'text',
        text: 'Hi',
        state: 'done',
        providerMetadata: { x: { y: 1 } },
      },
      { type: 'reasoning', text: 'Hm', state: 'done' },
      { type: 'step-start' },
      {
        type: 'source-url',
        sourceId: 'src',
        url: 'https://x.test',
        title: 'X',
      },
      { type: 'source-url', sourceId: '5', url: 'https://y.test' },
      {
        type: 'source-document',
        sourceId: '6',
        mediaType: 'application/pdf',
        title: 'Doc',
        filename: 'd.pdf',
      },
      {
        type: 'source-document',
        sourceId: '7',
        mediaType: 'text/plain',
        title: '',
      },
      {
        type: 'file',
        mediaType: 'image/png',
        url: 'https://x.test/a.png',
        filename: 'a.png',
      },
      { type: 'file', mediaType: 'image/png', url: 'https://x.test/b.png' },
      { type: 'data-tasks', id: '10', data: [] },
    ]);
  });

  it('sends user messages with their ids and metadata, and leaves out system ones', () => {
    expect(
      toAiSdkMessages([
        { id: 's', role: 'system', status: 'done', parts: [] },
        {
          id: 'u',
          role: 'user',
          status: 'done',
          metadata: { from: 'web' },
          parts: [{ id: 'p', type: 'text', text: 'Hi', state: 'done' }],
        },
      ])
    ).toEqual([
      {
        id: 'u',
        role: 'user',
        parts: [{ type: 'text', text: 'Hi' }],
        metadata: { from: 'web' },
      },
    ]);
  });
});

describe('aiSdkAdapter', () => {
  it('sends the trigger and the replaced message, as the SDK does', () => {
    const body = (
      trigger: 'send' | 'regenerate' | 'continue',
      messageId?: string
    ) =>
      JSON.parse(
        String(
          adapter.buildRequest({
            messages: [],
            trigger,
            messageId,
            body: { id: 'chat' },
          }).init.body
        )
      );
    expect(body('send')).toEqual({
      id: 'chat',
      messages: [],
      trigger: 'submit-message',
    });
    expect(body('continue')).toEqual({
      id: 'chat',
      messages: [],
      trigger: 'submit-message',
    });
    expect(body('regenerate', 'r1')).toEqual({
      id: 'chat',
      messages: [],
      trigger: 'regenerate-message',
      messageId: 'r1',
    });
    expect(adapter.sendsApprovals).toBe(true);
  });
});
