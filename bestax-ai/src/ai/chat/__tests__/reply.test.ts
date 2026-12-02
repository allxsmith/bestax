import {
  applyUpdates,
  dropPending,
  isPending,
  settle,
  startRun,
  type ToolRoute,
} from '../reply';
import { toAiSdkMessages } from '../aiSdk';
import type { ChatMessage, ChatToolCallPart, ChatUpdate } from '../types';
import { clock, pendingReply, sequence } from './helpers';

function apply(updates: ChatUpdate[], message = pendingReply()) {
  const run = startRun(message);
  applyUpdates(run, updates, sequence(), clock());
  return run;
}

const call = (extra: Partial<ChatToolCallPart> = {}): ChatToolCallPart => ({
  id: 'p',
  type: 'tool-call',
  toolCallId: 'c',
  toolName: 'f',
  state: 'input-available',
  inputText: '{}',
  input: {},
  ...extra,
});

const withParts = (...parts: ChatMessage['parts']): ChatMessage => ({
  id: 'r',
  role: 'assistant',
  status: 'streaming',
  parts,
});

describe('applyUpdates', () => {
  it('changes nothing for no updates', () => {
    const message = pendingReply();
    const run = startRun(message);
    applyUpdates(run, [], sequence(), clock());
    expect(run.message).toBe(message);
    expect(run.received).toBe(false);
  });

  it('starts a text part for a delta with no start, and ignores an unknown end', () => {
    const { message } = apply([
      { type: 'delta', key: 'k', text: 'a' },
      { type: 'delta', key: 'k', text: 'b' },
      { type: 'part-end', key: 'nope' },
    ]);
    expect(message).toMatchObject({
      status: 'streaming',
      parts: [{ type: 'text', text: 'ab', state: 'streaming' }],
    });
  });

  it('keeps a tool call to its first start, its input once, its first approval and result', () => {
    const { message } = apply([
      { type: 'tool-start', toolCallId: 'c', toolName: 'f' },
      { type: 'tool-start', toolCallId: 'c', toolName: 'g' },
      { type: 'tool-delta', toolCallId: 'c', text: '{"a":1}' },
      { type: 'tool-input', toolCallId: 'c', input: { a: 1 } },
      { type: 'tool-input', toolCallId: 'c', input: { a: 2 } },
      { type: 'tool-delta', toolCallId: 'c', text: 'late' },
      { type: 'tool-approval', toolCallId: 'c', approvalId: 'x' },
      { type: 'tool-approval', toolCallId: 'c', approvalId: 'y', reason: 'r' },
      { type: 'tool-output', toolCallId: 'c', output: 1 },
      { type: 'tool-error', toolCallId: 'c', errorText: 'late' },
      { type: 'tool-input', toolCallId: 'unknown', input: {} },
      { type: 'tool-output', toolCallId: 'unknown', output: 1 },
      { type: 'tool-approval', toolCallId: 'unknown', approvalId: 'z' },
    ]);
    expect(message.parts).toEqual([
      expect.objectContaining({
        toolName: 'f',
        inputText: '{"a":1}',
        input: { a: 1 },
        approval: { id: 'x', fromServer: true },
        state: 'output-available',
        output: 1,
      }),
    ]);
  });

  it('marks a call provider-run when only its complete input says so', () => {
    const { message } = apply([
      { type: 'tool-start', toolCallId: 'c', toolName: 'search' },
      {
        type: 'tool-input',
        toolCallId: 'c',
        input: {},
        providerExecuted: true,
      },
      {
        type: 'tool-start',
        toolCallId: 'd',
        toolName: 'search',
        providerExecuted: true,
      },
      { type: 'tool-input', toolCallId: 'd', input: {} },
    ]);
    expect(message.parts).toMatchObject([
      { toolCallId: 'c', providerExecuted: true, state: 'input-available' },
      { toolCallId: 'd', providerExecuted: true, state: 'input-available' },
    ]);
  });

  it('writes the input text of a call whose input arrived whole', () => {
    const { message } = apply([
      {
        type: 'tool-input',
        toolCallId: 'c',
        toolName: 'f',
        input: { q: 'x' },
        providerExecuted: true,
      },
    ]);
    expect(message.parts[0]).toMatchObject({
      inputText: '{"q":"x"}',
      providerExecuted: true,
      state: 'input-available',
    });
  });

  it('records a denial on the approval, and the server confirming one', () => {
    const run = apply([
      { type: 'tool-start', toolCallId: 'c', toolName: 'f' },
      { type: 'tool-input', toolCallId: 'c', input: {} },
      { type: 'tool-approval', toolCallId: 'c', approvalId: 'a' },
      { type: 'tool-denied', toolCallId: 'c' },
    ]);
    expect(run.message.parts[0]).toMatchObject({
      state: 'denied',
      approval: { id: 'a', decision: 'denied' },
    });
    applyUpdates(
      run,
      [
        {
          type: 'tool-denied',
          toolCallId: 'c',
          providerData: { confirmed: true },
        },
        { type: 'tool-denied', toolCallId: 'c' },
      ],
      sequence(),
      clock()
    );
    expect(run.message.parts[0].providerData).toEqual({ confirmed: true });
    // With no approval, a denial is just the state.
    expect(
      apply([
        { type: 'tool-start', toolCallId: 'd', toolName: 'f' },
        { type: 'tool-denied', toolCallId: 'd' },
      ]).message.parts[0]
    ).not.toHaveProperty('approval');
  });

  it("adds a continuation's word on a call to what the first response said", () => {
    // The first response starts a dynamic tool and asks for an approval.
    const first = apply([
      {
        type: 'tool-start',
        toolCallId: 'c',
        toolName: 'mail',
        providerData: { aiSdk: { dynamic: true } },
      },
      {
        type: 'tool-input',
        toolCallId: 'c',
        input: {},
        providerData: { aiSdk: { dynamic: true } },
      },
      {
        type: 'tool-approval',
        toolCallId: 'c',
        approvalId: 'a',
        providerData: {
          aiSdk: { dynamic: true, approval: { descriptor: { scope: 's' } } },
        },
      },
    ]);
    // The user denied it; the continuation knows only that.
    const denied: ChatMessage = {
      ...first.message,
      parts: [
        {
          ...(first.message.parts[0] as ChatToolCallPart),
          state: 'denied',
          approval: { id: 'a', decision: 'denied', fromServer: true },
        },
      ],
    };
    const second = apply(
      [
        {
          type: 'tool-denied',
          toolCallId: 'c',
          providerData: { aiSdk: { outputDenied: true } },
        },
      ],
      denied
    );
    expect(second.message.parts[0].providerData).toEqual({
      aiSdk: {
        dynamic: true,
        approval: { descriptor: { scope: 's' } },
        outputDenied: true,
      },
    });
    expect(toAiSdkMessages([second.message])[0].parts[0]).toMatchObject({
      type: 'dynamic-tool',
      state: 'output-denied',
      approval: { id: 'a', approved: false, descriptor: { scope: 's' } },
    });
  });

  it('updates a data part by its id, and adds one without', () => {
    const { message } = apply([
      { type: 'data', name: 'tasks', id: 't', data: 1 },
      { type: 'data', name: 'tasks', id: 't', data: 2 },
      { type: 'data', name: 'other', id: 't', data: 3 },
      { type: 'data', name: 'tasks', data: 4 },
    ]);
    expect(
      message.parts.map(part => (part.type === 'data' ? part.data : null))
    ).toEqual([2, 3, 4]);
  });

  it('adds a step only between parts, and a reset removes back to it', () => {
    const { message } = apply([
      { type: 'step-start' },
      { type: 'delta', key: 'a', text: 'kept' },
      { type: 'step-start' },
      { type: 'step-start' },
      { type: 'delta', key: 'b', text: 'gone' },
      { type: 'step-reset' },
    ]);
    expect(message.parts.map(part => part.type)).toEqual(['text', 'step']);
    expect(
      apply([{ type: 'delta', key: 'a', text: 'x' }, { type: 'step-reset' }])
        .message.parts
    ).toEqual([]);
  });

  it('adds sources and files with their own ids, and ignores a citation of an unknown part', () => {
    const { message } = apply([
      {
        type: 'source',
        source: { id: 'mine', url: 'https://x.test' },
        citedBy: 'nope',
      },
      { type: 'file', file: { id: 'f', url: 'u', mediaType: 'image/png' } },
      { type: 'file', file: { url: 'v', mediaType: 'image/png' } },
    ]);
    expect(message.parts.map(part => part.id)).toEqual(['mine', 'f', 'id1']);
  });

  it('records the finish reason, errors, a server abort and the end', () => {
    const run = apply([
      { type: 'start' },
      { type: 'finish', reason: 'length' },
      { type: 'error', message: 'Bad' },
      { type: 'abort' },
      { type: 'end' },
    ]);
    expect(run.message.finishReason).toBe('length');
    expect(run.error).toEqual({ message: 'Bad', retryable: true });
    expect(run.aborted).toBe(true);
    expect(run.ended).toBe(true);
    expect(
      apply([{ type: 'error', message: 'x', code: 'c', retryable: false }])
        .error
    ).toEqual({
      message: 'x',
      code: 'c',
      retryable: false,
    });
  });

  it('keeps a message that was already streaming as it was', () => {
    expect(
      apply([{ type: 'start' }], { ...pendingReply(), status: 'streaming' })
        .message.status
    ).toBe('streaming');
  });
});

describe('settle', () => {
  const ids = sequence();
  const now = clock();
  const route = (to: ToolRoute) => () => to;

  it('closes open text and reasoning, and leaves closed ones', () => {
    const message = withParts(
      { id: 'a', type: 'text', text: 'x', state: 'streaming' },
      { id: 'b', type: 'reasoning', text: 'y', state: 'streaming' },
      { id: 'c', type: 'text', text: 'z', state: 'done' }
    );
    const settled = settle(message, 'complete', route('approval'), ids, now);
    expect(settled.status).toBe('done');
    expect(settled.parts).toMatchObject([
      { state: 'done' },
      { state: 'done', endedAt: expect.any(Number) },
      { state: 'done' },
    ]);
    expect(settled.parts[2]).toBe(message.parts[2]);
  });

  it('fails a call whose input never finished, saying why', () => {
    const streaming = withParts(
      call({ state: 'input-streaming', input: undefined })
    );
    expect(
      settle(streaming, 'complete', route('execute'), ids, now).parts[0]
    ).toMatchObject({
      state: 'output-error',
      errorText: "The tool call's input didn't finish.",
    });
    expect(
      settle(streaming, 'aborted', route('execute'), ids, now)
    ).toMatchObject({
      status: 'aborted',
      parts: [{ errorText: 'Stopped before the input finished.' }],
    });
    expect(
      settle(streaming, 'error', route('execute'), ids, now)
    ).toMatchObject({
      status: 'error',
      parts: [{ errorText: 'The reply failed before the input finished.' }],
    });
  });

  it('sends each complete call where the route says, failing closed on a server request', () => {
    const message = withParts(
      call({ toolCallId: 'a' }),
      call({ toolCallId: 'b', approval: { id: 'srv' } }),
      call({ toolCallId: 'c', providerExecuted: true }),
      call({ toolCallId: 'd', state: 'output-available', output: 1 })
    );
    expect(
      settle(message, 'complete', route('execute'), ids, now)
    ).toMatchObject({
      status: 'awaiting-action',
      parts: [
        { state: 'running' },
        { state: 'awaiting-approval', approval: { id: 'srv' } },
        { state: 'input-available' },
        { state: 'output-available' },
      ],
    });
    expect(
      settle(message, 'complete', route('output'), ids, now).parts[0].type
    ).toBe('tool-call');
    expect(
      (
        settle(message, 'complete', route('approval'), ids, now)
          .parts[0] as ChatToolCallPart
      ).approval?.id
    ).toEqual(expect.any(String));
  });

  it('fails calls still waiting when the reply stopped or failed', () => {
    const message = withParts(
      call({ state: 'awaiting-approval', approval: { id: 'a' } })
    );
    expect(
      settle(message, 'aborted', route('approval'), ids, now).parts[0]
    ).toMatchObject({
      state: 'output-error',
      errorText: 'Stopped before the tool ran.',
    });
    expect(
      settle(message, 'error', route('approval'), ids, now).parts[0]
    ).toMatchObject({
      errorText: 'The reply failed before the tool ran.',
    });
  });

  it('leaves a decided call as it is', () => {
    const decided = call({ approval: { id: 'a', decision: 'approved' } });
    expect(
      settle(withParts(decided), 'complete', route('approval'), ids, now)
        .parts[0]
    ).toBe(decided);
  });
});

describe('dropPending', () => {
  it('fails every waiting call, and marks the reply stopped', () => {
    const message = withParts(
      call({ toolCallId: 'a', state: 'awaiting-approval' }),
      call({ toolCallId: 'b', state: 'running' }),
      call({ toolCallId: 'c', state: 'output-available' })
    );
    expect(dropPending(message, clock())).toMatchObject({
      status: 'aborted',
      parts: [
        {
          state: 'output-error',
          errorText: 'Stopped before a decision was made.',
        },
        {
          state: 'output-error',
          errorText: 'Stopped before the tool finished.',
        },
        { state: 'output-available' },
      ],
    });
  });

  it('stops a reply whose calls had all settled, keeping them', () => {
    // About to go on when the user stopped it: it doesn't.
    const message = withParts(call({ state: 'output-available' }));
    expect(dropPending(message, clock())).toEqual({
      ...message,
      status: 'aborted',
    });
    expect(isPending(call({ providerExecuted: true }))).toBe(false);
  });
});
