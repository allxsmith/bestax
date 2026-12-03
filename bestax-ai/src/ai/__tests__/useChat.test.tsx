import {
  StrictMode,
  Suspense,
  startTransition,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { act, render, renderHook, waitFor } from '@testing-library/react';
import { aiSdkAdapter } from '../chat/aiSdk';
import { anthropicAdapter } from '../chat/anthropic';
import { createScriptedResponse, scriptedAdapter } from '../chat/scripted';
import { parentsOf } from '../chat/tree';
import { sseAdapter, textAdapter } from '../chat/text';
import type {
  ChatAdapter,
  ChatMessage,
  ChatRequestContext,
  ChatStreamEvent,
  ChatStreamParser,
  ChatToolCallPart,
} from '../chat/types';
import {
  anthropicError,
  anthropicText,
  anthropicTool,
  anthropicTwoTools,
  openAIText,
  openAITools,
} from '../chat/__tests__/fixtures';
import { openAIAdapter } from '../chat/openai';
import { useChat, type UseChatOptions, type UseChatResult } from '../useChat';

/** A response body the test writes to, a chunk at a time. */
function manualBody() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
  });
  return {
    response: new Response(stream),
    push: (text: string) => controller.enqueue(new TextEncoder().encode(text)),
    close: () => controller.close(),
    fail: () => controller.error(new TypeError('network')),
  };
}

/**
 * A route that answers each request with a body the test writes, and keeps
 * each request's parsed body and signal.
 */
function route() {
  const bodies: ReturnType<typeof manualBody>[] = [];
  const requests: {
    url: string;
    body: Record<string, unknown>;
    signal: AbortSignal;
  }[] = [];
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    const body = manualBody();
    bodies.push(body);
    requests.push({
      url,
      body: JSON.parse(String(init.body)),
      signal: init.signal!,
    });
    return body.response;
  });
  return { fetch, bodies, requests, last: () => bodies[bodies.length - 1] };
}

/** A route that answers each request with a fixed, scripted body. */
const answering = (...bodies: string[]) => {
  let n = 0;
  return vi.fn(async (_url: string, init: RequestInit) =>
    createScriptedResponse(bodies[Math.min(n++, bodies.length - 1)], {
      signal: init.signal,
    })
  );
};

/** An adapter that lets any file through, for the hook's own file handling. */
const takesFiles = (adapter: ChatAdapter): ChatAdapter => ({
  ...adapter,
  accept: undefined,
});

const ids = () => {
  let n = 0;
  return () => `m${++n}`;
};

function renderChat<T = unknown>(
  options: Partial<UseChatOptions<T>> & { adapter: ChatAdapter }
) {
  const onMessagesChange = vi.fn();
  const generateId = ids();
  const hook = renderHook(
    (props: Partial<UseChatOptions<T>>) =>
      useChat<T>({
        generateId,
        onMessagesChange,
        ...options,
        ...props,
      } as UseChatOptions<T>),
    { initialProps: {} }
  );
  return {
    ...hook,
    onMessagesChange,
    latest: () => onMessagesChange.mock.lastCall?.[0] as ChatMessage[],
  };
}

const text = (message: ChatMessage | undefined) =>
  message?.parts
    .filter(part => part.type === 'text')
    .map(part => part.text)
    .join('');

/** The tool call in the last message on screen. */
const callOf = (result: { current: UseChatResult }) => {
  const { messages } = result.current;
  return messages[messages.length - 1].parts.find(
    part => part.type === 'tool-call'
  ) as ChatToolCallPart;
};

/** A message with a text part, for a history given up front. */
const said = (
  id: string,
  role: ChatMessage['role'],
  extra: Partial<ChatMessage> = {}
): ChatMessage => ({
  id,
  role,
  status: 'done',
  parts: [{ id: `${id}-text`, type: 'text', text: id, state: 'done' }],
  ...extra,
});

/**
 * A page whose chat holds its own history, with a search box and a view
 * that suspends while a route loads, so a change made in a transition
 * waits while the search box renders first. `typing` renders a keystroke,
 * then runs `then` before React tries the transition again.
 */
function transitionChat(defaultMessages: ChatMessage[]) {
  let release = () => {};
  const loading = new Promise<void>(resolve => {
    release = resolve;
  });
  let loaded = false;
  void loading.then(() => {
    loaded = true;
  });
  function Route() {
    if (!loaded) throw loading;
    return null;
  }
  const page = {
    chat: undefined as unknown as UseChatResult,
    search: (_query: string) => {},
    open: (_open: boolean) => {},
    /** The visible messages' ids, as the last commit left them. */
    shown: () => view.getByRole('list').textContent,
    typing: (then: () => void) =>
      act(() => {
        // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the keystroke must commit before React tries the transition again
        flushSync(() => page.search('pl'));
        then();
      }),
    release: async () => {
      release();
      await loading;
    },
  };
  function Page() {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    page.search = setQuery;
    page.open = setOpen;
    page.chat = useChat({
      adapter: textAdapter({ fetch: answering('Hello') }),
      defaultMessages,
    });
    return (
      <>
        <p>{query}</p>
        <ul>
          {page.chat.messages.map(message => (
            <li key={message.id}>{message.id}</li>
          ))}
        </ul>
        <Suspense fallback={null}>{open && <Route />}</Suspense>
      </>
    );
  }
  const view = render(<Page />);
  return page;
}

describe('useChat', () => {
  it('sends a message and streams the reply into the visible messages', async () => {
    const onFinish = vi.fn();
    const { result, onMessagesChange } = renderChat({
      adapter: textAdapter({ fetch: answering('Hello there') }),
      onFinish,
    });
    expect(result.current.status).toBe('idle');
    await act(() => result.current.send('Hi'));
    expect(result.current.status).toBe('idle');
    expect(result.current.messages).toMatchObject([
      {
        id: 'm1',
        role: 'user',
        status: 'done',
        parts: [{ type: 'text', text: 'Hi' }],
      },
      { id: 'm3', role: 'assistant', status: 'done', finishReason: 'stop' },
    ]);
    expect(text(result.current.messages[1])).toBe('Hello there');
    expect(result.current.messages[1]).not.toHaveProperty('parentId');
    expect(onFinish).toHaveBeenCalledWith(result.current.messages[1]);
    expect(onMessagesChange).toHaveBeenLastCalledWith(result.current.messages);
  });

  it('ignores an empty send', async () => {
    const fetch = answering('x');
    const { result } = renderChat({ adapter: textAdapter({ fetch }) });
    await act(() => result.current.send({ text: '  ' }));
    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it('adds both messages at once, before the reply arrives', async () => {
    const server = route();
    const { result } = renderChat({
      adapter: textAdapter({ fetch: server.fetch }),
    });
    let sent!: Promise<void>;
    act(() => {
      sent = result.current.send('Hi');
    });
    await waitFor(() => expect(server.fetch).toHaveBeenCalled());
    expect(result.current.status).toBe('submitted');
    expect(result.current.messages.map(m => [m.role, m.status])).toEqual([
      ['user', 'done'],
      ['assistant', 'pending'],
    ]);
    await act(async () => {
      server.last().push('Hey');
    });
    await waitFor(() => expect(text(result.current.messages[1])).toBe('Hey'));
    expect(result.current.status).toBe('streaming');
    expect(result.current.messages[1].status).toBe('streaming');
    await act(async () => {
      server.last().close();
      await sent;
    });
    expect(result.current.messages[1].status).toBe('done');
  });

  describe('stopping', () => {
    it('stops before the response: the reply is aborted, with nothing in it', async () => {
      const fetch = vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise<Response>((_, reject) =>
            init.signal!.addEventListener('abort', () =>
              reject(
                Object.assign(new Error('aborted'), { name: 'AbortError' })
              )
            )
          )
      );
      const { result } = renderChat({ adapter: textAdapter({ fetch }) });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      await act(async () => {
        result.current.stop();
        await sent;
      });
      expect(result.current.status).toBe('idle');
      expect(result.current.messages[1]).toMatchObject({
        status: 'aborted',
        parts: [],
      });
    });

    it('stops mid-text: what arrived stays, closed', async () => {
      const server = route();
      const { result, onMessagesChange } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(async () => server.last().push('Half'));
      await waitFor(() =>
        expect(text(result.current.messages[1])).toBe('Half')
      );
      await act(async () => {
        result.current.stop();
        await sent;
      });
      expect(server.requests[0].signal.aborted).toBe(true);
      expect(result.current.messages[1]).toMatchObject({
        status: 'aborted',
        parts: [{ type: 'text', text: 'Half', state: 'done' }],
      });
      const calls = onMessagesChange.mock.calls.length;
      expect(() => server.last().push('more')).toThrow();
      expect(onMessagesChange).toHaveBeenCalledTimes(calls);
    });

    it('stops mid-tool-input: the call fails, so nothing half-written waits', async () => {
      const server = route();
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Weather?');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      const cut = anthropicTool.indexOf('" \\"Zürich\\""');
      await act(async () => server.last().push(anthropicTool.slice(0, cut)));
      await waitFor(() =>
        expect(callOf(result)?.state).toBe('input-streaming')
      );
      // A decision now would be on input that hasn't arrived.
      act(() => result.current.respond('toolu_01', { approved: true }));
      expect(callOf(result).state).toBe('input-streaming');
      await act(async () => {
        result.current.stop();
        await sent;
      });
      expect(callOf(result)).toMatchObject({
        state: 'output-error',
        errorText: 'Stopped before the input finished.',
      });
    });
  });

  describe('errors', () => {
    it('marks the reply, keeps its text, and reports an error event mid-stream', async () => {
      const onError = vi.fn();
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicError) }),
        onError,
      });
      await act(() => result.current.send('Hi'));
      expect(result.current.status).toBe('error');
      expect(result.current.error).toMatchObject({
        message: 'Overloaded',
        code: 'overloaded_error',
      });
      expect(onError).toHaveBeenCalledWith(result.current.error);
      expect(result.current.messages[1]).toMatchObject({
        status: 'error',
        error: {
          message: 'Overloaded',
          code: 'overloaded_error',
          retryable: true,
        },
        parts: [{ type: 'text', text: 'Partial', state: 'done' }],
      });
      act(() => result.current.clearError());
      expect(result.current.error).toBeUndefined();
      expect(result.current.status).toBe('idle');
    });

    it('reports an HTTP error once, with no retry', async () => {
      const fetch = vi.fn(async () =>
        createScriptedResponse('Sign in.', { status: 401 })
      );
      const { result } = renderChat({ adapter: textAdapter({ fetch }) });
      await act(() => result.current.send('Hi'));
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages[1]).toMatchObject({
        status: 'error',
        error: { message: 'Sign in.', code: '401', retryable: false },
        parts: [],
      });
    });

    it('marks a reply the stream cut short, and a dropped connection', async () => {
      const { result } = renderChat({
        adapter: anthropicAdapter({
          fetch: answering(anthropicText.slice(0, 300)),
        }),
      });
      await act(() => result.current.send('Hi'));
      expect(result.current.messages[1].error).toMatchObject({
        code: 'incomplete',
      });

      const server = route();
      const dropped = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = dropped.result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(async () => {
        server.last().push('Some');
        await Promise.resolve();
        server.last().fail();
        await sent;
      });
      expect(dropped.result.current.messages[1]).toMatchObject({
        status: 'error',
        error: { code: 'network', retryable: true },
        parts: [{ text: 'Some' }],
      });
    });

    it('reports an adapter that throws', async () => {
      const adapter: ChatAdapter = {
        ...textAdapter(),
        buildRequest: () => {
          throw 'broken';
        },
      };
      const { result } = renderChat({ adapter });
      await act(() => result.current.send('Hi'));
      // A programming error isn't the network's, and no retry fixes it.
      expect(result.current.error).toMatchObject({
        message: 'broken',
        code: 'unexpected',
        retryable: false,
      });
      expect(result.current.messages[1].error).toEqual({
        message: 'broken',
        code: 'unexpected',
        retryable: false,
      });

      const body = renderChat({
        adapter: textAdapter({ fetch: answering('x') }),
        body: () => {
          throw new Error('No session');
        },
      });
      await act(() => body.result.current.send('Hi'));
      expect(body.result.current.error).toMatchObject({
        message: 'No session',
        code: 'unexpected',
      });
    });
  });

  describe('branches', () => {
    it('regenerates a reply beside the old one, and switches between them', async () => {
      const fetch = answering('First', 'Second');
      const { result } = renderChat({ adapter: textAdapter({ fetch }) });
      await act(() => result.current.send('Hi'));
      const first = result.current.messages[1];
      await act(() => result.current.regenerate());
      const second = result.current.messages[1];
      expect(text(second)).toBe('Second');
      expect(second).toMatchObject({ parentId: 'm1' });
      expect(result.current.getBranches(second.id)).toEqual({
        index: 1,
        count: 2,
      });
      expect(result.current.getBranches(first.id)).toEqual({
        index: 0,
        count: 2,
      });
      expect(result.current.getBranches('nope')).toEqual({
        index: -1,
        count: 0,
      });
      // The request ended at the question, and said what it replaces.
      expect(JSON.parse(String(fetch.mock.calls[1][1].body))).toEqual({
        messages: [{ role: 'user', content: 'Hi' }],
      });
      act(() => result.current.switchBranch(second.id, 0));
      expect(result.current.messages[1]).toBe(first);
      act(() => result.current.switchBranch(first.id, 9));
      expect(result.current.messages[1]).toBe(second);
      act(() => result.current.switchBranch('nope', 0));
      expect(result.current.messages[1]).toBe(second);
    });

    it('regenerates the reply to a given user message, or nothing without one', async () => {
      const fetch = answering('A', 'B');
      const { result } = renderChat({ adapter: textAdapter({ fetch }) });
      await act(() => result.current.regenerate());
      expect(fetch).not.toHaveBeenCalled();
      await act(() => result.current.send('Q'));
      await act(() => result.current.regenerate('m1'));
      expect(
        result.current.getBranches(result.current.messages[1].id).count
      ).toBe(2);
      await act(() => result.current.regenerate('missing'));
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('tells the AI SDK which reply it regenerates', async () => {
      const fetch = vi.fn(async (_url: string, init: RequestInit) =>
        createScriptedResponse(
          'data: {"type":"text-start","id":"t"}\n\ndata: {"type":"text-delta","id":"t","delta":"x"}\n\ndata: {"type":"finish"}\n\ndata: [DONE]\n\n',
          { signal: init.signal }
        )
      );
      const { result } = renderChat({ adapter: aiSdkAdapter({ fetch }) });
      await act(() => result.current.send('Q'));
      await act(() => result.current.regenerate());
      expect(JSON.parse(String(fetch.mock.calls[1][1].body))).toMatchObject({
        trigger: 'regenerate-message',
        messageId: 'm3',
      });
    });

    it('edits a question as a branch, keeping the original thread', async () => {
      const fetch = answering('Original answer', 'Edited answer');
      const { result, latest } = renderChat({
        adapter: textAdapter({ fetch }),
      });
      await act(() =>
        result.current.send({ text: 'Frist', metadata: { n: 1 } })
      );
      const original = result.current.messages[0];
      await act(() => result.current.edit(original.id, 'First'));
      const [question, answer] = result.current.messages;
      expect(question).toMatchObject({
        role: 'user',
        parentId: null,
        metadata: { n: 1 },
        parts: [{ type: 'text', text: 'First' }],
      });
      expect(text(answer)).toBe('Edited answer');
      expect(result.current.getBranches(question.id)).toEqual({
        index: 1,
        count: 2,
      });
      expect(latest()).toHaveLength(4);
      act(() => result.current.switchBranch(question.id, 0));
      expect(result.current.messages.map(text)).toEqual([
        'Frist',
        'Original answer',
      ]);
      await act(() => result.current.edit('missing', 'x'));
      await act(() => result.current.edit(answer.id, 'not a question'));
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('edits a later question with its files carried over', async () => {
      const upload = vi.fn(async (file: File) => ({
        url: `https://files.test/${file.name}`,
        mediaType: file.type,
        name: file.name,
      }));
      const { result } = renderChat({
        adapter: takesFiles(
          textAdapter({ fetch: answering('one', 'two', 'three') })
        ),
        upload,
      });
      await act(() => result.current.send('Hi'));
      await act(() =>
        result.current.send({
          text: 'See',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        })
      );
      const question = result.current.messages[2];
      await act(() => result.current.edit(question.id, { text: '' }));
      expect(result.current.messages[2]).toMatchObject({
        parentId: result.current.messages[1].id,
        parts: [{ type: 'file', url: 'https://files.test/a.png' }],
      });
      await act(() =>
        result.current.edit(question.id, {
          text: 'New',
          files: [new File(['y'], 'b.png', { type: 'image/png' })],
        })
      );
      expect(result.current.messages[2].parts).toMatchObject([
        { type: 'text', text: 'New' },
        { type: 'file', url: 'https://files.test/b.png' },
      ]);
    });
  });

  describe('approvals', () => {
    it('makes an unlisted tool wait, and sends nothing until a decision', async () => {
      const fetch = answering(anthropicTool);
      const { result } = renderChat({ adapter: anthropicAdapter({ fetch }) });
      await act(() => result.current.send('Weather?'));
      expect(result.current.status).toBe('awaiting-action');
      expect(result.current.messages[1].status).toBe('awaiting-action');
      expect(callOf(result)).toMatchObject({
        state: 'awaiting-approval',
        approval: { id: expect.any(String) },
      });
      expect(callOf(result).approval).not.toHaveProperty('decision');
      expect(fetch).toHaveBeenCalledTimes(1);
      // An output can't stand in for the decision.
      act(() => result.current.addToolOutput('toolu_01', { output: 'sunny' }));
      expect(callOf(result).state).toBe('awaiting-approval');
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('runs the approved edit, keeps the model input, and takes a decision once', async () => {
      const execute = vi.fn(async (input: unknown) => ({
        temp: 18,
        for: input,
      }));
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: { get_weather: { execute } },
      });
      await act(() => result.current.send('Weather?'));
      expect(callOf(result).state).toBe('awaiting-approval');
      await act(async () => {
        result.current.respond('toolu_01', {
          approved: true,
          input: { city: 'Bern' },
        });
        result.current.respond('toolu_01', { approved: false });
      });
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(execute).toHaveBeenCalledTimes(1);
      expect(execute).toHaveBeenCalledWith(
        { city: 'Bern' },
        { signal: expect.any(AbortSignal) }
      );
      const reply = result.current.messages[1];
      expect(reply.parts.map(part => part.type)).toEqual([
        'text',
        'tool-call',
        'step',
        'text',
      ]);
      expect(reply.parts[1]).toMatchObject({
        input: { city: 'Zürich' },
        state: 'output-available',
        output: { temp: 18, for: { city: 'Bern' } },
        approval: { decision: 'approved', input: { city: 'Bern' } },
      });
      // The continue request sent the model's call and the tool's result.
      const sent = JSON.parse(String(fetch.mock.calls[1][1].body));
      expect(sent.messages.slice(1)).toEqual([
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
              content: '{"temp":18,"for":{"city":"Bern"}}',
            },
          ],
        },
      ]);
      act(() => result.current.respond('toolu_01', { approved: true }));
      expect(execute).toHaveBeenCalledTimes(1);
    });

    it('sends a denial, with its note, for the model to read', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({ adapter: anthropicAdapter({ fetch }) });
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        result.current.respond('toolu_01', {
          approved: false,
          note: 'Not now',
          input: { x: 1 },
        });
      });
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1].parts[1]).toMatchObject({
        state: 'denied',
        approval: { decision: 'denied', note: 'Not now' },
      });
      expect(
        (result.current.messages[1].parts[1] as ChatToolCallPart).approval
      ).not.toHaveProperty('input');
      const sent = JSON.parse(String(fetch.mock.calls[1][1].body));
      expect(sent.messages[2].content[0]).toEqual({
        type: 'tool_result',
        tool_use_id: 'toolu_01',
        content: 'The user denied this tool call: Not now',
        is_error: true,
      });
    });

    it('runs a tool that needs no approval, and goes on by itself', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: {
          get_weather: { needsApproval: false, execute: async () => 'sunny' },
        },
      });
      await act(() => result.current.send('Weather?'));
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1].parts[1]).toMatchObject({
        state: 'output-available',
        output: 'sunny',
      });
    });

    it('fails closed when needsApproval throws, or says anything but false', async () => {
      for (const needsApproval of [
        () => {
          throw new Error('bug');
        },
        () => undefined as unknown as boolean,
        (input: unknown) => (input as { city: string }).city === 'Zürich',
      ]) {
        const execute = vi.fn(async () => 'x');
        const { result } = renderChat({
          adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
          tools: { get_weather: { needsApproval, execute } },
        });
        await act(() => result.current.send('Weather?'));
        expect(callOf(result).state).toBe('awaiting-approval');
        expect(execute).not.toHaveBeenCalled();
      }
    });

    it('records a failed tool as an error, and goes on', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: {
          get_weather: {
            needsApproval: () => false,
            execute: async () => {
              throw new Error('Offline');
            },
          },
        },
      });
      await act(() => result.current.send('Weather?'));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1].parts[1]).toMatchObject({
        state: 'output-error',
        errorText: 'Offline',
      });
    });

    it('waits for addToolOutput on a tool with no execute, once', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: { get_weather: { needsApproval: false } },
      });
      await act(() => result.current.send('Weather?'));
      expect(callOf(result).state).toBe('input-available');
      expect(result.current.status).toBe('awaiting-action');
      // It asked for no decision, so a decision changes nothing.
      act(() => result.current.respond('toolu_01', { approved: true }));
      expect(callOf(result).state).toBe('input-available');
      expect(callOf(result)).not.toHaveProperty('approval');
      await act(async () => {
        result.current.addToolOutput('toolu_01', { errorText: 'No GPS' });
        result.current.addToolOutput('toolu_01', { output: 'late' });
        result.current.addToolOutput('unknown', { output: 1 });
      });
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1].parts[1]).toMatchObject({
        state: 'output-error',
        errorText: 'No GPS',
      });
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('waits for addToolOutput on an approved tool with no execute', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({ adapter: anthropicAdapter({ fetch }) });
      await act(() => result.current.send('Weather?'));
      act(() => result.current.respond('toolu_01', { approved: true }));
      expect(callOf(result)).toMatchObject({ state: 'running' });
      expect(fetch).toHaveBeenCalledTimes(1);
      await act(async () =>
        result.current.addToolOutput('toolu_01', { output: 'rain' })
      );
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    });

    it('takes the output the app adds over a tool still running', async () => {
      let finish!: (value: unknown) => void;
      const execute = vi.fn(
        (_input: unknown, { signal }: { signal: AbortSignal }) =>
          new Promise(resolve => {
            finish = resolve;
            expect(signal.aborted).toBe(false);
          })
      );
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: { get_weather: { execute } },
      });
      await act(() => result.current.send('Weather?'));
      act(() => result.current.respond('toolu_01', { approved: true }));
      await waitFor(() => expect(execute).toHaveBeenCalled());
      expect(callOf(result).state).toBe('running');
      expect(execute.mock.calls[0][1].signal.aborted).toBe(false);
      await act(async () =>
        result.current.addToolOutput('toolu_01', { output: 'manual' })
      );
      expect(execute.mock.calls[0][1].signal.aborted).toBe(true);
      await act(async () => finish('ignored'));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1].parts[1]).toMatchObject({
        output: 'manual',
      });
    });

    it('drops a pending approval when stopped, or when the user sends again', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({ adapter: anthropicAdapter({ fetch }) });
      await act(() => result.current.send('Weather?'));
      act(() => result.current.stop());
      expect(result.current.messages[1]).toMatchObject({ status: 'aborted' });
      expect(callOf(result)).toMatchObject({
        state: 'output-error',
        errorText: 'Stopped before a decision was made.',
      });
      act(() => result.current.respond('toolu_01', { approved: true }));
      expect(callOf(result).state).toBe('output-error');

      const again = renderChat({
        adapter: anthropicAdapter({
          fetch: answering(anthropicTool, anthropicText),
        }),
      });
      await act(() => again.result.current.send('Weather?'));
      await act(() => again.result.current.send('Never mind'));
      expect(again.result.current.messages.map(m => m.status)).toEqual([
        'done',
        'aborted',
        'done',
        'done',
      ]);
    });

    it('stops a tool running in the browser when stopped', async () => {
      const execute = vi.fn(
        (_input: unknown, { signal }: { signal: AbortSignal }) =>
          new Promise((_, reject) =>
            signal.addEventListener('abort', () => reject(new Error('stopped')))
          )
      );
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
      });
      await act(() => result.current.send('Weather?'));
      await waitFor(() => expect(execute).toHaveBeenCalled());
      await act(async () => result.current.stop());
      expect(execute.mock.calls[0][1].signal.aborted).toBe(true);
      expect(callOf(result)).toMatchObject({
        state: 'output-error',
        errorText: 'Stopped before the tool finished.',
      });
    });

    it('hands an approval to an AI SDK server, which runs the tool and goes on', async () => {
      const replies = [
        [
          { type: 'start' },
          {
            type: 'tool-input-available',
            toolCallId: 'c1',
            toolName: 'deleteFile',
            input: { path: 'a' },
          },
          {
            type: 'tool-approval-request',
            toolCallId: 'c1',
            approvalId: 'ap1',
          },
          { type: 'finish' },
        ],
        [
          { type: 'start-step' },
          {
            type: 'tool-output-available',
            toolCallId: 'c1',
            output: 'deleted',
          },
          { type: 'text-start', id: 't' },
          { type: 'text-delta', id: 't', delta: 'Done.' },
          { type: 'text-end', id: 't' },
          { type: 'finish' },
        ],
      ];
      const reply = vi.fn((_request: ChatRequestContext) => replies.shift()!);
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
      });
      await act(() => result.current.send('Delete a'));
      expect(callOf(result)).toMatchObject({
        state: 'awaiting-approval',
        approval: { id: 'ap1' },
      });
      await act(async () => result.current.respond('c1', { approved: true }));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(reply).toHaveBeenCalledTimes(2);
      expect(reply.mock.calls[1][0]).toMatchObject({
        trigger: 'continue',
        messages: [
          { role: 'user' },
          {
            role: 'assistant',
            status: 'awaiting-action',
            parts: [
              {
                state: 'running',
                approval: { id: 'ap1', decision: 'approved' },
              },
            ],
          },
        ],
      });
      expect(result.current.messages[1].parts).toMatchObject([
        { state: 'output-available', output: 'deleted' },
        { type: 'step' },
        { type: 'text', text: 'Done.' },
      ]);
    });

    it('keeps an edited AI SDK call waiting for addToolOutput, since the server would run the original', async () => {
      const reply = vi.fn(() => [
        {
          type: 'tool-input-available',
          toolCallId: 'c1',
          toolName: 'f',
          input: { n: 1 },
        },
        { type: 'tool-approval-request', toolCallId: 'c1', approvalId: 'ap1' },
        { type: 'finish' },
      ]);
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
      });
      await act(() => result.current.send('Go'));
      await act(async () =>
        result.current.respond('c1', { approved: true, input: { n: 2 } })
      );
      expect(callOf(result)).toMatchObject({
        state: 'running',
        approval: { input: { n: 2 } },
      });
      expect(reply).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('awaiting-action');
    });
  });

  describe('history', () => {
    it('starts from defaultMessages and replaces them with setMessages', async () => {
      const start: ChatMessage[] = [
        {
          id: 'a',
          role: 'user',
          status: 'done',
          parts: [{ id: 'p', type: 'text', text: 'Old', state: 'done' }],
        },
      ];
      const { result, onMessagesChange } = renderChat({
        adapter: textAdapter({ fetch: answering('x') }),
        defaultMessages: start,
      });
      expect(result.current.messages).toEqual(start);
      act(() =>
        result.current.setMessages(previous => [
          ...previous,
          { ...start[0], id: 'b' },
        ])
      );
      expect(result.current.messages.map(m => m.id)).toEqual(['a', 'b']);
      act(() => result.current.setMessages([]));
      expect(result.current.messages).toEqual([]);
      expect(onMessagesChange).toHaveBeenLastCalledWith([]);
    });

    it('shows the messages its caller holds, and reports each change', async () => {
      const seen: ChatMessage[][] = [];
      let api!: UseChatResult;
      function Chat({ follow }: { follow: boolean }) {
        const [messages, setMessages] = useState<ChatMessage[]>([]);
        const [generateId] = useState(ids);
        api = useChat({
          adapter: textAdapter({ fetch: answering('Reply') }),
          messages,
          onMessagesChange: next => {
            seen.push(next);
            if (follow) setMessages(next);
          },
          generateId,
        });
        return null;
      }
      const followed = render(<Chat follow />);
      await act(() => api.send('Hi'));
      expect(api.messages.map(text)).toEqual(['Hi', 'Reply']);
      followed.unmount();

      seen.length = 0;
      render(<Chat follow={false} />);
      await act(() => api.send('Hi'));
      // Held by a caller that ignores the changes, nothing shows.
      expect(api.messages).toEqual([]);
      expect(seen[seen.length - 1].map(text)).toEqual(['Hi', 'Reply']);
    });

    it('adopts a list its caller changes, while a reply streams into it', async () => {
      const server = route();
      const extra: ChatMessage = {
        id: 'x',
        role: 'system',
        status: 'done',
        parts: [],
        parentId: null,
      };
      const { result, rerender, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      rerender({ messages: [extra, ...latest()] });
      await act(async () => server.last().push('Streamed'));
      await waitFor(() => expect(latest()[0]).toBe(extra));
      await act(async () => {
        server.last().close();
        await sent;
      });
      expect(latest().map(m => m.id)).toEqual(['x', 'm1', 'm3']);
    });

    it('stops a reply its caller removes', async () => {
      const server = route();
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(async () => {
        result.current.setMessages(previous => previous.slice(0, 1));
        await sent;
      });
      expect(server.requests[0].signal.aborted).toBe(true);
      expect(result.current.status).toBe('idle');
      expect(result.current.messages).toHaveLength(1);
    });

    it('stops at once a reply the caller took and then dropped', async () => {
      const server = route();
      const { result, rerender, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      // No byte has arrived, and no idle timeout would end the wait.
      rerender({ messages: latest().slice(0, 1) });
      expect(server.requests[0].signal.aborted).toBe(true);
      await act(() => sent);
      expect(result.current.status).toBe('idle');
    });

    it('stops a streaming reply the history marks as settled, and keeps it so', async () => {
      const frames: FrameRequestCallback[] = [];
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
        frames.push(callback)
      );
      vi.stubGlobal('cancelAnimationFrame', (id: number) => {
        frames[id - 1] = () => {};
      });
      try {
        const server = route();
        const { result } = renderChat({
          adapter: textAdapter({ fetch: server.fetch }),
        });
        let sent!: Promise<void>;
        act(() => {
          sent = result.current.send('Hi');
        });
        await waitFor(() => expect(server.fetch).toHaveBeenCalled());
        await act(async () => server.last().push('Hel'));
        act(() => frames[0](0));
        expect(text(result.current.messages[1])).toBe('Hel');
        // Read, and waiting for the next frame to show.
        await act(async () => server.last().push('lo'));
        expect(frames).toHaveLength(2);
        // Marked stopped in place, not removed.
        act(() =>
          result.current.setMessages(messages =>
            messages.map(message =>
              message.role === 'assistant'
                ? { ...message, status: 'aborted' }
                : message
            )
          )
        );
        expect(server.requests[0].signal.aborted).toBe(true);
        await act(() => sent);
        act(() => frames[1](0));
        expect(result.current.messages[1]).toMatchObject({
          status: 'aborted',
        });
        expect(text(result.current.messages[1])).toBe('Hel');
        expect(result.current.status).toBe('idle');
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('stops a reply dropped after the caller takes over the history as it was', async () => {
      const server = route();
      const { result, rerender, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      // The very list the hook held, then the same without the reply.
      rerender({ messages: latest() });
      expect(server.requests[0].signal.aborted).toBe(false);
      rerender({ messages: latest().slice(0, 1) });
      expect(server.requests[0].signal.aborted).toBe(true);
      await act(() => sent);
      expect(result.current.status).toBe('idle');
    });
  });

  it('batches a streamed reply to one update a frame', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback)
    );
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames[id - 1] = () => {};
    });
    try {
      const server = route();
      const { result, onMessagesChange } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      const before = onMessagesChange.mock.calls.length;
      const events = anthropicText.split('\n\n').filter(Boolean);
      for (const event of events.slice(0, 5)) {
        await act(async () => server.last().push(`${event}\n\n`));
      }
      expect(onMessagesChange).toHaveBeenCalledTimes(before);
      expect(frames).toHaveLength(1);
      act(() => frames[0](0));
      expect(onMessagesChange).toHaveBeenCalledTimes(before + 1);
      expect(text(result.current.messages[1])).toBe(
        'Hello there! ¿Qué tal? 👋'
      );
      await act(async () => {
        server.last().push(`${events.slice(5).join('\n\n')}\n\n`);
        server.last().close();
        await sent;
      });
      // The end commits at once, and the frame it asked for is cancelled.
      expect(onMessagesChange).toHaveBeenCalledTimes(before + 2);
      expect(result.current.messages[1].status).toBe('done');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('falls back to a timer where there are no frames', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    try {
      const server = route();
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(async () => server.last().push('Hey'));
      await waitFor(() => expect(text(result.current.messages[1])).toBe('Hey'));
      await act(async () => {
        server.last().close();
        await sent;
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('gives the same reply however the bytes are cut', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(5);
    try {
      const replies: ChatMessage[] = [];
      for (const chunkSize of [0, 1, 3, 17]) {
        const fetch = vi.fn(async (_url: string, init: RequestInit) =>
          createScriptedResponse(anthropicTool, {
            chunkSize,
            signal: init.signal,
          })
        );
        const { result } = renderChat({ adapter: anthropicAdapter({ fetch }) });
        await act(() => result.current.send('Weather?'));
        replies.push(result.current.messages[1]);
      }
      for (const reply of replies) expect(reply).toEqual(replies[0]);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('changes nothing after it unmounts, and stops the request', async () => {
    const server = route();
    const { result, unmount, onMessagesChange } = renderChat({
      adapter: textAdapter({ fetch: server.fetch }),
    });
    let sent!: Promise<void>;
    act(() => {
      sent = result.current.send('Hi');
    });
    await waitFor(() => expect(server.fetch).toHaveBeenCalled());
    const calls = onMessagesChange.mock.calls.length;
    unmount();
    expect(server.requests[0].signal.aborted).toBe(true);
    await sent;
    expect(onMessagesChange).toHaveBeenCalledTimes(calls);
  });

  it('stops tools and uploads in flight when it unmounts', async () => {
    let signal!: AbortSignal;
    const upload = vi.fn(
      (_file: File, options: { signal: AbortSignal }) =>
        new Promise<never>(() => {
          signal = options.signal;
        })
    );
    const { result, unmount } = renderChat({
      adapter: takesFiles(textAdapter({ fetch: answering('x') })),
      upload,
    });
    act(() => {
      void result.current.send({
        text: 'Hi',
        files: [new File(['a'], 'a.txt')],
      });
    });
    await waitFor(() => expect(upload).toHaveBeenCalled());
    unmount();
    expect(signal.aborted).toBe(true);

    const execute = vi.fn(
      (_input: unknown, options: { signal: AbortSignal }) =>
        new Promise(() => {
          signal = options.signal;
        })
    );
    const tools = renderChat({
      adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
      tools: { get_weather: { needsApproval: false, execute } },
    });
    await act(() => tools.result.current.send('Weather?'));
    await waitFor(() => expect(execute).toHaveBeenCalled());
    tools.unmount();
    expect(signal.aborted).toBe(true);
  });

  describe('files and request bodies', () => {
    it('reads a file into a data URL without upload', async () => {
      const fetch = answering('Nice');
      const { result } = renderChat({ adapter: anthropicAdapter({ fetch }) });
      await act(() =>
        result.current.send({
          text: '',
          files: [new File(['hi'], 'a.png', { type: 'image/png' })],
        })
      );
      expect(result.current.messages[0].parts).toEqual([
        {
          id: expect.any(String),
          type: 'file',
          url: 'data:image/png;base64,aGk=',
          mediaType: 'image/png',
          name: 'a.png',
          size: 2,
        },
      ]);
      expect(
        JSON.parse(String(fetch.mock.calls[0][1].body)).messages[0].content
      ).toEqual([
        {
          type: 'image',
          source: { type: 'base64', media_type: 'image/png', data: 'aGk=' },
        },
      ]);
      const untyped = renderChat({
        adapter: takesFiles(textAdapter({ fetch: answering('x') })),
      });
      await act(() =>
        untyped.result.current.send({
          text: 'x',
          files: [new File(['y'], 'b')],
        })
      );
      expect(untyped.result.current.messages[0].parts[1]).toMatchObject({
        mediaType: 'application/octet-stream',
      });
    });

    it("refuses a file the adapter can't carry, before anything stops", async () => {
      const onError = vi.fn();
      const server = route();
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
        onError,
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(() =>
        result.current.send({
          text: '',
          files: [new File(['x'], 'notes.zip', { type: 'application/zip' })],
        })
      );
      expect(result.current.error?.message).toBe(
        "notes.zip can't be sent: this chat takes image/jpeg, image/png, image/gif, image/webp, application/pdf."
      );
      expect(result.current.error?.code).toBe('file-refused');
      expect(onError).toHaveBeenCalledWith(result.current.error);
      // The reply streaming already goes on, and no turn was added.
      expect(server.requests[0].signal.aborted).toBe(false);
      expect(result.current.status).toBe('submitted');
      expect(result.current.messages).toHaveLength(2);
      await act(async () => {
        server.last().close();
        await sent;
      });

      const text = renderChat({
        adapter: textAdapter({ fetch: answering('x') }),
      });
      await act(() =>
        text.result.current.send({
          text: 'See',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        })
      );
      expect(text.result.current.error?.message).toBe(
        "a.png can't be sent: this chat takes no files."
      );
      expect(text.result.current.status).toBe('error');
      expect(text.result.current.messages).toEqual([]);
    });

    it('refuses a large file without upload, and reports a failed upload', async () => {
      const onError = vi.fn();
      const fetch = answering('x');
      const { result } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        onError,
      });
      const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.bin');
      await act(() => result.current.send({ text: 'Here', files: [big] }));
      expect(fetch).not.toHaveBeenCalled();
      expect(result.current.status).toBe('error');
      expect(result.current.error?.message).toMatch(/big\.bin is over 5 MB/);
      expect(result.current.error?.code).toBe('file-too-large');
      expect(onError).toHaveBeenCalled();

      const failing = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        upload: async () => {
          throw 'no space';
        },
      });
      await act(() =>
        failing.result.current.send({
          text: 'Here',
          files: [new File(['a'], 'a.txt')],
        })
      );
      expect(failing.result.current.error).toMatchObject({
        message: 'no space',
        code: 'upload-failed',
        retryable: true,
      });
    });

    it('drops a send whose upload is stopped', async () => {
      const fetch = answering('x');
      const upload = vi.fn(
        (_file: File, { signal }: { signal: AbortSignal }) =>
          new Promise<never>((_, reject) =>
            signal.addEventListener('abort', () =>
              reject(
                Object.assign(new Error('stopped'), { name: 'AbortError' })
              )
            )
          )
      );
      const { result } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        upload,
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send({
          text: 'Hi',
          files: [new File(['a'], 'a.txt')],
        });
      });
      await waitFor(() => expect(upload).toHaveBeenCalled());
      await act(async () => {
        result.current.stop();
        await sent;
      });
      expect(fetch).not.toHaveBeenCalled();
      expect(result.current.messages).toEqual([]);
      expect(result.current.error).toBeUndefined();
    });

    it('drops a send whose upload resolves after a stop', async () => {
      let finish!: (file: { url: string; mediaType: string }) => void;
      const upload = vi.fn(
        () =>
          new Promise<{ url: string; mediaType: string }>(
            resolve => (finish = resolve)
          )
      );
      const fetch = answering('x');
      const { result } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        upload,
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send({
          text: 'Hi',
          files: [new File(['a'], 'a.txt')],
        });
      });
      await waitFor(() => expect(upload).toHaveBeenCalled());
      await act(async () => {
        result.current.stop();
        finish({ url: 'u', mediaType: 'text/plain' });
        await sent;
      });
      expect(fetch).not.toHaveBeenCalled();
    });

    it("adds the body option's fields, read when the request is made", async () => {
      let n = 0;
      const fetch = answering('a', 'b');
      const { result, rerender } = renderChat({
        adapter: textAdapter({ fetch }),
        body: () => ({ turn: ++n }),
      });
      await act(() => result.current.send('One'));
      rerender({ body: { fixed: true } });
      await act(() => result.current.send('Two'));
      expect(JSON.parse(String(fetch.mock.calls[0][1].body))).toMatchObject({
        turn: 1,
      });
      expect(JSON.parse(String(fetch.mock.calls[1][1].body))).toMatchObject({
        fixed: true,
      });
    });
  });

  it('works under StrictMode', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <StrictMode>{children}</StrictMode>
    );
    const { result } = renderHook(
      () => useChat({ adapter: textAdapter({ fetch: answering('Strict') }) }),
      { wrapper }
    );
    await act(() => result.current.send('Hi'));
    expect(text(result.current.messages[1])).toBe('Strict');
    expect(result.current.messages[0].id).toEqual(expect.any(String));
  });

  describe('edges', () => {
    it('drops what a response sends after it was stopped', async () => {
      let stopNow = () => {};
      const adapter: ChatAdapter = {
        ...textAdapter({ fetch: answering('abc') }),
        createParser: () => {
          const parser: ChatStreamParser = event => {
            stopNow();
            return [{ type: 'delta', key: 't', text: event.data }];
          };
          return parser;
        },
      };
      const { result } = renderChat({ adapter });
      stopNow = () => result.current.stop();
      await act(() => result.current.send('Hi'));
      expect(result.current.messages[1]).toMatchObject({
        status: 'aborted',
        parts: [],
      });
      expect(result.current.status).toBe('idle');
    });

    it('reports a server error with no code, and stops on a server abort', async () => {
      const replies = [
        [{ type: 'error', errorText: 'Quota used' }],
        [
          { type: 'text-start', id: 't' },
          { type: 'text-delta', id: 't', delta: 'Par' },
          { type: 'abort', reason: 'server' },
        ],
      ];
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply: () => replies.shift()!, delay: 0 }),
      });
      await act(() => result.current.send('Hi'));
      expect(result.current.error).toMatchObject({
        message: 'Quota used',
        code: 'stream',
      });
      expect(result.current.messages[1].error).toEqual({
        message: 'Quota used',
        retryable: true,
      });
      await act(() => result.current.send('Again'));
      expect(result.current.status).toBe('idle');
      expect(result.current.messages[3]).toMatchObject({
        status: 'aborted',
        parts: [{ text: 'Par', state: 'done' }],
      });
    });

    it('goes on only once every parallel call is decided', async () => {
      const fetch = answering(
        openAITools,
        'data: {"choices":[{"delta":{"content":"Ok"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n'
      );
      const { result } = renderChat({
        adapter: openAIAdapter({ fetch }),
        tools: { get_weather: { execute: async () => 'cold' } },
      });
      await act(() => result.current.send('Oslo?'));
      await act(async () =>
        result.current.respond('call_a', { approved: true })
      );
      await waitFor(() =>
        expect(result.current.messages[1].parts[0]).toMatchObject({
          state: 'output-available',
        })
      );
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('awaiting-action');
      await act(async () =>
        result.current.respond('call_b', { approved: false })
      );
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(
        JSON.parse(String(fetch.mock.calls[1][1].body)).messages.slice(2)
      ).toEqual([
        { role: 'tool', tool_call_id: 'call_a', content: 'cold' },
        {
          role: 'tool',
          tool_call_id: 'call_b',
          content: 'The user denied this tool call.',
        },
      ]);
    });

    it('has nothing to regenerate before a question', async () => {
      const fetch = answering('x');
      const { result } = renderChat({
        adapter: textAdapter({ fetch }),
        defaultMessages: [
          {
            id: 'hi',
            role: 'assistant',
            status: 'done',
            parts: [{ id: 'p', type: 'text', text: 'Hello!', state: 'done' }],
          },
        ],
      });
      await act(() => result.current.regenerate());
      expect(fetch).not.toHaveBeenCalled();
      expect(result.current.messages).toHaveLength(1);
    });

    it('drops an edit whose upload fails', async () => {
      const fetch = answering('one');
      const { result } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        upload: async () => {
          throw new Error('Disk full');
        },
      });
      await act(() => result.current.send('Hi'));
      await act(() =>
        result.current.edit(result.current.messages[0].id, {
          text: 'Hi',
          files: [new File(['a'], 'a.txt')],
        })
      );
      expect(result.current.error?.message).toBe('Disk full');
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages).toHaveLength(2);
    });

    it('reports a file it could not read', async () => {
      vi.stubGlobal(
        'FileReader',
        class {
          onerror: (() => void) | null = null;
          readAsDataURL() {
            setTimeout(() => this.onerror?.());
          }
        }
      );
      try {
        const { result } = renderChat({
          adapter: takesFiles(textAdapter({ fetch: answering('x') })),
        });
        await act(() =>
          result.current.send({ text: 'Hi', files: [new File(['a'], 'a.txt')] })
        );
        expect(result.current.error).toMatchObject({
          message: "Couldn't read a.txt.",
          code: 'file-unreadable',
        });
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('keeps the status while a reply streams when the error is cleared', async () => {
      const server = route();
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(async () => server.last().push('a'));
      await waitFor(() => expect(result.current.status).toBe('streaming'));
      act(() => result.current.clearError());
      expect(result.current.status).toBe('streaming');
      await act(async () => {
        server.last().close();
        await sent;
      });
    });

    it('does nothing once it has unmounted', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result, unmount, onMessagesChange } = renderChat({
        adapter: anthropicAdapter({ fetch }),
      });
      await act(() => result.current.send('Weather?'));
      const calls = onMessagesChange.mock.calls.length;
      unmount();
      result.current.respond('toolu_01', { approved: false });
      result.current.switchBranch('m1', 0);
      await result.current.regenerate();
      await result.current.send('Hi');
      await result.current.edit('m1', 'Edited');
      result.current.setMessages([]);
      result.current.stop();
      await new Promise(resolve => setTimeout(resolve, 10));
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(onMessagesChange).toHaveBeenCalledTimes(calls);
    });

    it('stops a reply its caller removed before a frame came', async () => {
      const server = route();
      const { result, rerender, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      rerender({ messages: latest().slice(0, 1) });
      await act(async () => {
        result.current.stop();
        await sent;
      });
      expect(server.requests[0].signal.aborted).toBe(true);
      expect(result.current.messages).toHaveLength(1);
      expect(result.current.status).toBe('idle');
    });

    it('goes on from stored messages whose parents loop', async () => {
      const fetch = answering(anthropicText);
      const looped: ChatMessage[] = [
        {
          id: 'a',
          role: 'user',
          status: 'done',
          parentId: 'b',
          parts: [{ id: 'p', type: 'text', text: 'Q', state: 'done' }],
        },
        {
          id: 'b',
          role: 'assistant',
          status: 'awaiting-action',
          parentId: 'a',
          parts: [
            {
              id: 'c',
              type: 'tool-call',
              toolCallId: 'call',
              toolName: 'f',
              state: 'awaiting-approval',
              inputText: '{}',
              input: {},
              approval: { id: 'ap' },
            },
          ],
        },
      ];
      const { result, latest } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        defaultMessages: looped,
      });
      // The loop leaves nothing on screen, so the reply is named.
      await act(async () =>
        result.current.respond('call', { approved: false }, 'b')
      );
      await waitFor(() =>
        expect(latest().find(m => m.id === 'b')?.status).toBe('done')
      );
      expect(
        JSON.parse(String(fetch.mock.calls[0][1].body)).messages.map(
          (m: { role: string }) => m.role
        )
      ).toEqual(['user', 'assistant', 'user']);
    });
  });

  describe('a greeting the app opens with', () => {
    it('goes on once its call is answered, with itself in the request', async () => {
      const fetch = answering(anthropicText);
      const { result, latest } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: { get_weather: { needsApproval: false } },
        defaultMessages: [
          {
            id: 'greeting',
            role: 'assistant',
            status: 'awaiting-action',
            parts: [
              { id: 't', type: 'text', text: 'Where are you?', state: 'done' },
              {
                id: 'c',
                type: 'tool-call',
                toolCallId: 'call',
                toolName: 'get_weather',
                state: 'input-available',
                inputText: '{}',
                input: {},
              },
            ],
          },
        ],
      });
      await act(async () =>
        result.current.addToolOutput('call', { output: 'Paris' })
      );
      await waitFor(() => expect(latest()[0].status).toBe('done'));
      expect(fetch).toHaveBeenCalledTimes(1);
      const { messages } = JSON.parse(String(fetch.mock.calls[0][1].body));
      expect(messages).toMatchObject([
        {
          role: 'assistant',
          content: [
            { type: 'text', text: 'Where are you?' },
            { type: 'tool_use', id: 'call', name: 'get_weather' },
          ],
        },
        {
          role: 'user',
          content: [{ type: 'tool_result', tool_use_id: 'call' }],
        },
      ]);
      expect(result.current.status).toBe('idle');
    });
  });

  describe('races and limits', () => {
    it('stops the first reply when two sends come in one tick', async () => {
      const server = route();
      const { result, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let second!: Promise<void>;
      act(() => {
        void result.current.send('a');
        second = result.current.send('b');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      expect(server.requests[0].signal.aborted).toBe(true);
      await act(async () => {
        server.last().push('B');
        server.last().close();
        await second;
      });
      expect(latest().map(m => [m.role, m.status])).toEqual([
        ['user', 'done'],
        ['assistant', 'aborted'],
        ['user', 'done'],
        ['assistant', 'done'],
      ]);
    });

    it('stops a reply when regenerate comes in the same tick as a send', async () => {
      const server = route();
      const { result, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      act(() => {
        void result.current.send('a');
        void result.current.regenerate();
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      expect(latest().filter(m => m.status === 'pending')).toHaveLength(1);
      expect(latest().filter(m => m.status === 'aborted')).toHaveLength(1);
    });

    it('sends a first prompt from a child effect on mount', async () => {
      let chat!: UseChatResult;
      function Prompt({ send }: { send: UseChatResult['send'] }) {
        useEffect(() => {
          void send('Hello');
        }, [send]);
        return null;
      }
      function Page() {
        const [generateId] = useState(ids);
        chat = useChat({
          adapter: textAdapter({ fetch: answering('Hi there') }),
          generateId,
        });
        return <Prompt send={chat.send} />;
      }
      render(<Page />);
      await waitFor(() => expect(chat.status).toBe('idle'));
      await waitFor(() =>
        expect(chat.messages.map(text)).toEqual(['Hello', 'Hi there'])
      );
    });

    it('runs nothing for a reply its caller never took', async () => {
      const server = route();
      const onFinish = vi.fn();
      const execute = vi.fn(async () => 'x');
      // A caller holding the history that never takes the reply.
      const { result, rerender } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
        tools: { get_weather: { needsApproval: false, execute } },
        onFinish,
        messages: [],
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Weather?');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      // It renders again with a history of its own, without the reply: one
      // it never took is still on its way, so the request goes on.
      rerender({ messages: [] });
      expect(server.requests[0].signal.aborted).toBe(false);
      const half = anthropicTool.indexOf('event: content_block_start');
      // A frame comes while the reply isn't in the list: nothing commits.
      await act(async () => {
        server.last().push(anthropicTool.slice(0, half));
        await new Promise(resolve => setTimeout(resolve, 40));
      });
      await act(async () => {
        server.last().push(anthropicTool.slice(half));
        server.last().close();
        await sent;
      });
      expect(onFinish).not.toHaveBeenCalled();
      expect(execute).not.toHaveBeenCalled();
      expect(result.current.status).toBe('idle');
    });

    it('keeps awaiting-action when the error is cleared', async () => {
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
      });
      await act(() => result.current.send('Weather?'));
      expect(result.current.status).toBe('awaiting-action');
      act(() => result.current.clearError());
      expect(result.current.status).toBe('awaiting-action');
    });

    it('refuses an edit bringing a file the adapter cannot carry', async () => {
      const { result } = renderChat({
        adapter: textAdapter({ fetch: answering('one', 'two') }),
      });
      await act(() => result.current.send('Hi'));
      await act(() =>
        result.current.edit(result.current.messages[0].id, {
          text: 'Hi',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        })
      );
      expect(result.current.error?.message).toBe(
        "a.png can't be sent: this chat takes no files."
      );
      expect(result.current.messages).toHaveLength(2);
    });

    it('matches a type/* pattern in an adapter of your own', async () => {
      const fetch = answering('x', 'y');
      const { result } = renderChat({
        adapter: { ...textAdapter({ fetch }), accept: ['image/*'] },
      });
      await act(() =>
        result.current.send({
          text: '',
          files: [new File(['a'], 'a.svg', { type: 'image/svg+xml' })],
        })
      );
      expect(fetch).toHaveBeenCalledTimes(1);
      await act(() =>
        result.current.send({
          text: '',
          files: [new File(['a'], 'a.txt', { type: 'text/plain' })],
        })
      );
      expect(result.current.error?.message).toBe(
        "a.txt can't be sent: this chat takes image/*."
      );
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('matches media types in any case', async () => {
      const fetch = answering('x', 'y');
      const { result } = renderChat({
        adapter: {
          ...textAdapter({ fetch }),
          accept: ['IMAGE/*', 'Text/Plain'],
        },
        // The app's storage answers with a type in capitals.
        upload: async () => ({
          url: 'https://x.test/a.txt',
          mediaType: 'TEXT/PLAIN',
        }),
      });
      await act(() =>
        result.current.send({
          text: '',
          files: [new File(['a'], 'a.png', { type: 'image/png' })],
        })
      );
      await act(() =>
        result.current.send({
          text: '',
          files: [new File(['a'], 'a.txt', { type: 'text/plain' })],
        })
      );
      expect(result.current.error).toBeUndefined();
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('edits nothing into an empty turn', async () => {
      const server = route();
      const { result, latest } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Question');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(() => result.current.edit(latest()[0].id, '   '));
      await act(() => result.current.edit(latest()[0].id, { text: '' }));
      expect(server.fetch).toHaveBeenCalledTimes(1);
      expect(server.requests[0].signal.aborted).toBe(false);
      expect(latest()).toHaveLength(2);
      await act(async () => {
        server.last().close();
        await sent;
      });
    });

    it("leaves the live reply alone when there's nothing to regenerate", async () => {
      const server = route();
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        defaultMessages: [
          {
            id: 'hi',
            role: 'assistant',
            status: 'done',
            parts: [{ id: 'p', type: 'text', text: 'Hello!', state: 'done' }],
          },
        ],
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Question');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(() => result.current.regenerate('hi'));
      await act(() => result.current.regenerate('missing'));
      expect(server.requests[0].signal.aborted).toBe(false);
      expect(server.fetch).toHaveBeenCalledTimes(1);
      await act(async () => {
        server.last().close();
        await sent;
      });
    });

    it('ignores a branch index that is not a number', async () => {
      const { result } = renderChat({
        adapter: textAdapter({ fetch: answering('One', 'Two') }),
      });
      await act(() => result.current.send('Hi'));
      await act(() => result.current.regenerate());
      const shown = result.current.messages[1];
      act(() => result.current.switchBranch(shown.id, Number.NaN));
      act(() => result.current.switchBranch(shown.id, Infinity));
      expect(result.current.messages[1]).toBe(shown);
    });

    /** A route whose model calls a tool on every step. */
    const looping = () =>
      vi.fn((_request: ChatRequestContext) => [
        { type: 'start' },
        {
          type: 'tool-input-available',
          toolCallId: `c${Math.random()}`,
          toolName: 'lookup',
          input: {},
        },
        { type: 'finish', finishReason: 'tool-calls' },
      ]);

    it('goes on by itself at most maxSteps times, then ends the reply', async () => {
      const reply = looping();
      const execute = vi.fn(async () => 'found');
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
        tools: { lookup: { needsApproval: false, execute } },
      });
      await act(() => result.current.send('Find it'));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      // The first request, then five that went on by themselves.
      expect(reply).toHaveBeenCalledTimes(6);
      expect(execute).toHaveBeenCalledTimes(6);
      const answer = result.current.messages[1];
      expect(answer.status).toBe('done');
      expect(
        answer.parts.filter(part => part.type === 'tool-call')
      ).toHaveLength(6);
      expect(
        answer.parts.every(
          part => part.type !== 'tool-call' || part.state === 'output-available'
        )
      ).toBe(true);
    });

    it('counts the steps again from each user turn', async () => {
      const reply = looping();
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
        tools: {
          lookup: { needsApproval: false, execute: async () => 'found' },
        },
        maxSteps: 1,
      });
      await act(() => result.current.send('Find it'));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(reply).toHaveBeenCalledTimes(2);
      await act(() => result.current.send('Again'));
      await waitFor(() => expect(reply).toHaveBeenCalledTimes(4));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(reply).toHaveBeenCalledTimes(4);
    });
  });

  describe('unsendable files, unanswered calls and edits', () => {
    it('fails a request whose file URL the provider cannot fetch', async () => {
      const fetch = answering('x');
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        upload: async file => ({
          url: `/uploads/${file.name}`,
          mediaType: file.type,
          name: file.name,
        }),
      });
      await act(() =>
        result.current.send({
          text: 'Look',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        })
      );
      expect(fetch).not.toHaveBeenCalled();
      expect(result.current.error).toMatchObject({
        code: 'file-url',
        retryable: false,
      });
      expect(result.current.messages[1]).toMatchObject({
        status: 'error',
        error: { code: 'file-url', retryable: false },
      });
    });

    it('fails an approved call the server never answered, so nothing waits', async () => {
      const replies = [
        [
          {
            type: 'tool-input-available',
            toolCallId: 'c1',
            toolName: 'deleteFile',
            input: { path: 'a' },
          },
          {
            type: 'tool-approval-request',
            toolCallId: 'c1',
            approvalId: 'ap1',
          },
          { type: 'finish' },
        ],
        [
          { type: 'start-step' },
          { type: 'text-start', id: 't' },
          { type: 'text-delta', id: 't', delta: 'Hm.' },
          { type: 'text-end', id: 't' },
          { type: 'finish' },
        ],
      ];
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply: () => replies.shift()!, delay: 0 }),
      });
      await act(() => result.current.send('Delete a'));
      await act(async () => result.current.respond('c1', { approved: true }));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1]).toMatchObject({
        status: 'done',
        parts: [
          {
            state: 'output-error',
            errorText: "The server didn't return this call's result.",
          },
          { type: 'step' },
          { type: 'text', text: 'Hm.' },
        ],
      });
    });

    it('refuses an edit whose kept files the current adapter cannot carry', async () => {
      const fetch = answering('one', 'two');
      const { result, rerender } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
      });
      await act(() =>
        result.current.send({
          text: 'See',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        })
      );
      rerender({ adapter: textAdapter({ fetch }) });
      await act(() =>
        result.current.edit(result.current.messages[0].id, 'See this')
      );
      expect(result.current.error).toMatchObject({
        code: 'file-refused',
        message: "a.png can't be sent: this chat takes no files.",
      });
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages).toHaveLength(2);
    });

    it('runs an explicit null edit, not the model input', async () => {
      const execute = vi.fn(async () => 'ran');
      const { result } = renderChat({
        adapter: anthropicAdapter({
          fetch: answering(anthropicTool, anthropicText),
        }),
        tools: { get_weather: { execute } },
      });
      await act(() => result.current.send('Weather?'));
      await act(async () =>
        result.current.respond('toolu_01', { approved: true, input: null })
      );
      await waitFor(() => expect(execute).toHaveBeenCalled());
      expect(execute).toHaveBeenCalledWith(null, {
        signal: expect.any(AbortSignal),
      });
      await waitFor(() => expect(result.current.status).toBe('idle'));
    });

    it('settles a call on its final AI SDK output, not a preliminary one', async () => {
      const { result } = renderChat({
        adapter: scriptedAdapter({
          reply: () => [
            {
              type: 'tool-input-available',
              toolCallId: 'c',
              toolName: 'search',
              input: {},
              providerExecuted: true,
            },
            {
              type: 'tool-output-available',
              toolCallId: 'c',
              output: { hits: 1 },
              preliminary: true,
            },
            {
              type: 'tool-output-available',
              toolCallId: 'c',
              output: { hits: 9 },
            },
            { type: 'finish' },
          ],
          delay: 0,
        }),
      });
      await act(() => result.current.send('Search'));
      expect(callOf(result)).toMatchObject({
        state: 'output-available',
        output: { hits: 9 },
      });
    });
  });

  describe('approvals the browser asked for, with an AI SDK route', () => {
    /** An AI SDK route that calls an unlisted tool, asking no approval. */
    const calling = (...more: string[]) =>
      answering(
        'data: {"type":"tool-input-available","toolCallId":"c1","toolName":"deleteFile","input":{"path":"a"}}\n\n' +
          'data: {"type":"finish"}\n\ndata: [DONE]\n\n',
        ...more
      );

    it('waits for addToolOutput, and sends the output with no approval', async () => {
      const fetch = calling(
        'data: {"type":"text-start","id":"t"}\n\ndata: {"type":"text-delta","id":"t","delta":"Done."}\n\n' +
          'data: {"type":"text-end","id":"t"}\n\ndata: {"type":"finish"}\n\ndata: [DONE]\n\n'
      );
      const { result } = renderChat({ adapter: aiSdkAdapter({ fetch }) });
      await act(() => result.current.send('Delete a'));
      expect(callOf(result)).toMatchObject({
        state: 'awaiting-approval',
        approval: { id: expect.any(String) },
      });
      expect(callOf(result).approval).not.toHaveProperty('fromServer');
      await act(async () => result.current.respond('c1', { approved: true }));
      // The server never asked, so it isn't the server's to run.
      expect(callOf(result).state).toBe('running');
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('awaiting-action');
      await act(async () =>
        result.current.addToolOutput('c1', { output: 'deleted' })
      );
      await waitFor(() => expect(result.current.status).toBe('idle'));
      const sent = JSON.parse(String(fetch.mock.calls[1][1].body));
      expect(sent.messages[1].parts[0]).toEqual({
        type: 'tool-deleteFile',
        toolCallId: 'c1',
        input: { path: 'a' },
        state: 'output-available',
        output: 'deleted',
      });
    });
  });

  describe('who owns the reply after an await or a callback', () => {
    /** An upload the test finishes when it chooses. */
    const slowUpload = () => {
      let finish!: () => void;
      const upload = vi.fn(
        (file: File) =>
          new Promise<{ url: string; mediaType: string }>(resolve => {
            finish = () =>
              resolve({
                url: `https://files.test/${file.name}`,
                mediaType: file.type,
              });
          })
      );
      return { upload, finish: () => finish() };
    };

    it('checks files again with the adapter in place once they are stored', async () => {
      const fetch = answering('x');
      const { upload, finish } = slowUpload();
      const { result, rerender } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        upload,
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send({
          text: 'See',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        });
      });
      await waitFor(() => expect(upload).toHaveBeenCalled());
      // The app switches to an adapter that takes no files.
      rerender({ adapter: textAdapter({ fetch }) });
      await act(async () => {
        finish();
        await sent;
      });
      expect(fetch).not.toHaveBeenCalled();
      // The stored file kept no name, so the error says what it can.
      expect(result.current.error).toMatchObject({
        code: 'file-refused',
        message: "A file can't be sent: this chat takes no files.",
      });
      expect(result.current.messages).toEqual([]);
    });

    it('drops an edit whose question is gone once its upload is done', async () => {
      const fetch = answering('one', 'two');
      const { upload, finish } = slowUpload();
      const { result } = renderChat({
        adapter: takesFiles(textAdapter({ fetch })),
        upload,
      });
      await act(() => result.current.send('Hi'));
      let edited!: Promise<void>;
      act(() => {
        edited = result.current.edit(result.current.messages[0].id, {
          text: 'Hi',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        });
      });
      await waitFor(() => expect(upload).toHaveBeenCalled());
      act(() => result.current.setMessages([]));
      await act(async () => {
        finish();
        await edited;
      });
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages).toEqual([]);
      expect(result.current.status).toBe('idle');
    });

    it("doesn't send a reply that onMessagesChange stopped", async () => {
      const fetch = vi.fn(answering('x'));
      let stop = () => {};
      const { result } = renderChat({
        adapter: textAdapter({ fetch }),
        onMessagesChange: (messages: ChatMessage[]) => {
          if (messages.some(message => message.status === 'pending')) stop();
        },
      });
      stop = () => result.current.stop();
      await act(() => result.current.send('Hi'));
      expect(fetch).not.toHaveBeenCalled();
      expect(result.current.messages.map(m => m.status)).toEqual([
        'done',
        'aborted',
      ]);
      expect(result.current.status).toBe('idle');
    });

    it('starts no tool once onFinish has stopped the chat', async () => {
      const execute = vi.fn(async () => 'x');
      let stop = () => {};
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
        onFinish: () => stop(),
      });
      stop = () => result.current.stop();
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
      expect(callOf(result).state).toBe('output-error');
    });

    it('starts no tool for a reply onFinish cleared away', async () => {
      const execute = vi.fn(async () => 'x');
      let clear = () => {};
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
        onFinish: () => clear(),
      });
      clear = () => result.current.setMessages([]);
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
      expect(result.current.messages).toEqual([]);
      expect(result.current.status).toBe('idle');
    });

    it('starts no tool once onFinish has unmounted the chat', async () => {
      const execute = vi.fn(async () => 'x');
      let leave = () => {};
      const { result, unmount } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
        onFinish: () => leave(),
      });
      leave = unmount;
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
    });

    it('never calls a tool approved and stopped in the same turn', async () => {
      const execute = vi.fn(async () => 'x');
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { execute } },
      });
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        result.current.respond('toolu_01', { approved: true });
        result.current.stop();
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
      expect(callOf(result)).toMatchObject({ state: 'output-error' });
    });

    it('stops a running tool and waits on nothing when the history is cleared', async () => {
      let signal!: AbortSignal;
      const execute = vi.fn(
        (_input: unknown, options: { signal: AbortSignal }) =>
          new Promise(() => {
            signal = options.signal;
          })
      );
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
      });
      await act(() => result.current.send('Weather?'));
      await waitFor(() => expect(execute).toHaveBeenCalled());
      expect(result.current.status).toBe('awaiting-action');
      act(() => result.current.setMessages([]));
      expect(signal.aborted).toBe(true);
      expect(result.current.status).toBe('idle');
    });

    it('keeps a running tool whose call the new history still holds', async () => {
      let signal!: AbortSignal;
      const execute = vi.fn(
        (_input: unknown, options: { signal: AbortSignal }) =>
          new Promise(() => {
            signal = options.signal;
          })
      );
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
      });
      await act(() => result.current.send('Weather?'));
      await waitFor(() => expect(execute).toHaveBeenCalled());
      act(() => result.current.setMessages(previous => [...previous]));
      expect(signal.aborted).toBe(false);
      expect(result.current.status).toBe('awaiting-action');
    });

    it('stops the reply streaming before it goes on with another', async () => {
      const server = route();
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      // A conversation the app loads beside it, waiting on a decision.
      act(() =>
        result.current.setMessages(previous => [
          ...previous,
          {
            id: 'old-q',
            role: 'user',
            status: 'done',
            parentId: null,
            parts: [{ id: 'p', type: 'text', text: 'Old', state: 'done' }],
          },
          {
            id: 'old-r',
            role: 'assistant',
            status: 'awaiting-action',
            parts: [
              {
                id: 'c',
                type: 'tool-call',
                toolCallId: 'old-call',
                toolName: 'f',
                state: 'awaiting-approval',
                inputText: '{}',
                input: {},
                approval: { id: 'ap' },
              },
            ],
          },
        ])
      );
      // On another branch than the one streaming, so it's named.
      act(() =>
        result.current.respond('old-call', { approved: false }, 'old-r')
      );
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      expect(server.requests[0].signal.aborted).toBe(true);
      expect(server.requests[1].signal.aborted).toBe(false);
      await act(async () => {
        await sent;
        server.last().close();
      });
    });

    it('settles a server-run call by what its request sent, not by a later adapter', async () => {
      const server = route();
      const first =
        'data: {"type":"tool-input-available","toolCallId":"c1","toolName":"deleteFile","input":{}}\n\n' +
        'data: {"type":"tool-approval-request","toolCallId":"c1","approvalId":"ap1"}\n\n' +
        'data: {"type":"finish"}\n\ndata: [DONE]\n\n';
      const { result, rerender } = renderChat({
        adapter: aiSdkAdapter({ fetch: server.fetch }),
      });
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('Delete');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      await act(async () => {
        server.last().push(first);
        server.last().close();
        await sent;
      });
      act(() => result.current.respond('c1', { approved: true }));
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      // The app switches to an adapter that carries no decisions while the
      // continuation streams; the call went to the server all the same.
      rerender({ adapter: anthropicAdapter({ fetch: server.fetch }) });
      await act(async () => {
        server.last().push('data: {"type":"finish"}\n\ndata: [DONE]\n\n');
        server.last().close();
      });
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(callOf(result)).toMatchObject({
        state: 'output-error',
        errorText: "The server didn't return this call's result.",
      });
    });
  });

  describe('a callback that stops the chat or starts a turn during a commit', () => {
    /** A callback that runs `then` the first time `when` holds. */
    const once = (when: (messages: ChatMessage[]) => boolean) => {
      const hook = { then: () => {} };
      let fired = false;
      const onMessagesChange = (messages: ChatMessage[]) => {
        if (!fired && when(messages)) {
          fired = true;
          hook.then();
        }
      };
      return { hook, onMessagesChange };
    };
    const callState = (messages: ChatMessage[], toolCallId: string) =>
      messages
        .flatMap(message => message.parts)
        .find(
          (part): part is ChatToolCallPart =>
            part.type === 'tool-call' && part.toolCallId === toolCallId
        )?.state;

    it('sends no continuation when it stops the chat as a call settles', async () => {
      // The AI SDK route asked; approved, the call would go back to it.
      const reply = vi.fn((_request: ChatRequestContext) => [
        {
          type: 'tool-input-available',
          toolCallId: 'c1',
          toolName: 'deleteFile',
          input: {},
        },
        { type: 'tool-approval-request', toolCallId: 'c1', approvalId: 'ap1' },
        { type: 'finish' },
      ]);
      const { hook, onMessagesChange } = once(
        messages => callState(messages, 'c1') === 'running'
      );
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
        onMessagesChange,
      });
      hook.then = () => result.current.stop();
      await act(() => result.current.send('Delete'));
      await act(async () => result.current.respond('c1', { approved: true }));
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
      });
      expect(reply).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('idle');
      expect(result.current.messages[1].status).toBe('aborted');
    });

    it('sends no continuation when it stops the chat as an output arrives', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { hook, onMessagesChange } = once(
        messages => callState(messages, 'toolu_01') === 'output-available'
      );
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: { get_weather: { needsApproval: false } },
        onMessagesChange,
      });
      hook.then = () => result.current.stop();
      await act(() => result.current.send('Weather?'));
      await act(async () =>
        result.current.addToolOutput('toolu_01', { output: 'sunny' })
      );
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
      });
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages[1]).toMatchObject({
        status: 'aborted',
        parts: [
          { type: 'text' },
          { state: 'output-available', output: 'sunny' },
        ],
      });
    });

    it('keeps the turn it sends as a call settles', async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { hook, onMessagesChange } = once(
        messages => callState(messages, 'toolu_01') === 'denied'
      );
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        onMessagesChange,
      });
      hook.then = () => {
        void result.current.send('Never mind');
      };
      await act(() => result.current.send('Weather?'));
      await act(async () =>
        result.current.respond('toolu_01', { approved: false })
      );
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
      const second = JSON.parse(String(fetch.mock.calls[1][1].body));
      // The new turn's request, not the denied call's continuation.
      expect(second.messages[second.messages.length - 1]).toEqual({
        role: 'user',
        content: [{ type: 'text', text: 'Never mind' }],
      });
      expect(result.current.messages[1].status).toBe('aborted');
      expect(result.current.messages.map(m => m.role)).toEqual([
        'user',
        'assistant',
        'user',
        'assistant',
      ]);
    });

    it('leaves the status to the turn it sends as a reply finishes', async () => {
      const server = route();
      const { hook, onMessagesChange } = once(messages =>
        messages.some(m => m.role === 'assistant' && m.status === 'done')
      );
      const onFinish = vi.fn();
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        onMessagesChange,
        onFinish,
      });
      hook.then = () => {
        void result.current.send('Next');
      };
      let sent!: Promise<void>;
      act(() => {
        sent = result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      await act(async () => {
        server.last().push('One');
        server.last().close();
        await sent;
      });
      expect(server.fetch).toHaveBeenCalledTimes(2);
      expect(server.requests[1].signal.aborted).toBe(false);
      expect(result.current.status).toBe('submitted');
      expect(onFinish).not.toHaveBeenCalled();
      await act(async () => {
        server.last().close();
      });
    });

    it('leaves the status to the turn it sends while a stop settles the reply', async () => {
      const server = route();
      const { hook, onMessagesChange } = once(messages =>
        messages.some(m => m.status === 'aborted')
      );
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        onMessagesChange,
      });
      hook.then = () => {
        void result.current.send('Again');
      };
      act(() => {
        void result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      act(() => result.current.stop());
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      expect(result.current.status).toBe('submitted');
      expect(server.requests[1].signal.aborted).toBe(false);
    });

    it('drops a send whose stop handed the conversation to the turn it sends', async () => {
      const server = route();
      const { hook, onMessagesChange } = once(messages =>
        messages.some(m => m.status === 'aborted')
      );
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        onMessagesChange,
      });
      hook.then = () => {
        void result.current.send('From the callback');
      };
      act(() => {
        void result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      act(() => {
        void result.current.send('Second');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      expect(result.current.messages.map(text)).toEqual([
        'First',
        '',
        'From the callback',
        '',
      ]);
      expect(server.requests[1].signal.aborted).toBe(false);
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });
      expect(server.fetch).toHaveBeenCalledTimes(2);
    });

    it('drops a regenerate or an edit whose stop handed the conversation over', async () => {
      for (const act2 of ['regenerate', 'edit'] as const) {
        const server = route();
        const { hook, onMessagesChange } = once(messages =>
          messages.some(m => m.status === 'aborted')
        );
        const { result } = renderChat({
          adapter: textAdapter({ fetch: server.fetch }),
          onMessagesChange,
        });
        hook.then = () => {
          void result.current.send('From the callback');
        };
        act(() => {
          void result.current.send('First');
        });
        await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
        act(() => {
          void (act2 === 'regenerate'
            ? result.current.regenerate()
            : result.current.edit('m1', 'Edited'));
        });
        await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
        expect(server.requests[1].body).toEqual({
          messages: [
            { role: 'user', content: 'First' },
            { role: 'user', content: 'From the callback' },
          ],
        });
        await act(async () => {
          await new Promise(resolve => setTimeout(resolve, 10));
        });
        expect(server.fetch).toHaveBeenCalledTimes(2);
      }
    });

    it('waits on nothing when it stops the chat as a decision commits', async () => {
      const execute = vi.fn(async () => 'x');
      const { hook, onMessagesChange } = once(
        messages => callState(messages, 'toolu_01') === 'running'
      );
      // A caller holding the history that never takes the changes, so no
      // later render puts the status right.
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { execute } },
        onMessagesChange,
        messages: [],
      });
      hook.then = () => result.current.stop();
      await act(() => result.current.send('Weather?'));
      expect(result.current.status).toBe('awaiting-action');
      await act(async () => {
        result.current.respond('toolu_01', { approved: true });
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
      expect(result.current.status).toBe('idle');
    });

    it('shows the edit it makes as a send commits', async () => {
      const server = route();
      const { hook, onMessagesChange } = once(messages =>
        messages.some(m => m.status === 'pending')
      );
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        onMessagesChange,
      });
      hook.then = () => {
        void result.current.edit('m1', 'Edited');
      };
      act(() => {
        void result.current.send('Original');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      expect(result.current.messages.map(text)).toEqual(['Edited', '']);
      expect(server.requests[0].body).toEqual({
        messages: [{ role: 'user', content: 'Edited' }],
      });
    });

    it('leaves the status to the turn it sends as the step limit ends a reply', async () => {
      // The first turn calls a tool; the second hangs, so it stays submitted.
      const replies = vi.fn((request: ChatRequestContext) =>
        request.trigger === 'send' && replies.mock.calls.length > 1
          ? new Promise<never>(() => {})
          : [
              {
                type: 'tool-input-available',
                toolCallId: 'c1',
                toolName: 'lookup',
                input: {},
              },
              { type: 'finish' },
            ]
      );
      const { hook, onMessagesChange } = once(messages =>
        messages.some(m => m.role === 'assistant' && m.status === 'done')
      );
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply: replies, delay: 0 }),
        tools: {
          lookup: { needsApproval: false, execute: async () => 'found' },
        },
        maxSteps: 0,
        onMessagesChange,
      });
      hook.then = () => {
        void result.current.send('Next');
      };
      await act(() => result.current.send('Find'));
      await waitFor(() => expect(replies).toHaveBeenCalledTimes(2));
      expect(replies.mock.calls[1][0].trigger).toBe('send');
      expect(result.current.status).toBe('submitted');
    });

    it('goes on with nothing when stopping the other reply hands over the conversation', async () => {
      const server = route();
      const { hook, onMessagesChange } = once(messages =>
        messages.some(m => m.id === 'm3' && m.status === 'aborted')
      );
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
        onMessagesChange,
      });
      hook.then = () => {
        void result.current.send('Instead');
      };
      act(() => {
        void result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      act(() =>
        result.current.setMessages(previous => [
          ...previous,
          {
            id: 'old-r',
            role: 'assistant',
            status: 'awaiting-action',
            parentId: null,
            parts: [
              {
                id: 'c',
                type: 'tool-call',
                toolCallId: 'old-call',
                toolName: 'f',
                state: 'awaiting-approval',
                inputText: '{}',
                input: {},
                approval: { id: 'ap' },
              },
            ],
          },
        ])
      );
      // On another branch than the one streaming, so it's named.
      act(() =>
        result.current.respond('old-call', { approved: false }, 'old-r')
      );
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(2));
      // The second request is the callback's turn, not the continuation.
      const second = server.requests[1].body as {
        messages: { role: string; content: unknown }[];
      };
      expect(second.messages[second.messages.length - 1]).toEqual({
        role: 'user',
        content: [{ type: 'text', text: 'Instead' }],
      });
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });
      expect(server.fetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('callbacks that re-enter the hook', () => {
    const settledWith = (messages: ChatMessage[], toolCallId: string) =>
      messages
        .flatMap(message => message.parts)
        .find(
          (part): part is ChatToolCallPart =>
            part.type === 'tool-call' && part.toolCallId === toolCallId
        );

    it('settles the reply as stopped when needsApproval stops the chat', async () => {
      const execute = vi.fn(async () => 'x');
      let stop = () => {};
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: {
          get_weather: {
            needsApproval: () => {
              stop();
              return false;
            },
            execute,
          },
        },
      });
      stop = () => result.current.stop();
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
      expect(result.current.messages[1].status).toBe('aborted');
      expect(callOf(result).state).toBe('output-error');
      expect(result.current.status).toBe('idle');
    });

    it.each([
      ['clears the history', 'clear'],
      ['answers the call itself', 'answer'],
    ] as const)(
      "records nothing when stopping a tool for the app's output %s",
      async (_label, how) => {
        let cleanup = () => {};
        const fetch = answering(anthropicTool, anthropicText);
        const { result } = renderChat({
          adapter: anthropicAdapter({ fetch }),
          tools: {
            get_weather: {
              needsApproval: false,
              // A tool whose cleanup changes the history.
              execute: (_input, { signal }) =>
                new Promise(() => {
                  signal.addEventListener('abort', () => cleanup());
                }),
            },
          },
        });
        cleanup = () =>
          how === 'clear'
            ? result.current.setMessages([])
            : result.current.setMessages(messages =>
                messages.map(message => ({
                  ...message,
                  parts: message.parts.map(part =>
                    part.type === 'tool-call'
                      ? {
                          ...part,
                          state: 'output-available' as const,
                          output: 'cached',
                        }
                      : part
                  ),
                }))
              );
        await act(() => result.current.send('Weather?'));
        await act(async () => {
          await Promise.resolve();
        });
        expect(callOf(result).state).toBe('running');
        act(() =>
          result.current.addToolOutput('toolu_01', { output: 'sunny' })
        );
        if (how === 'clear') {
          expect(result.current.messages).toEqual([]);
          expect(result.current.status).toBe('idle');
        } else {
          expect(callOf(result).output).toBe('cached');
        }
        expect(fetch).toHaveBeenCalledTimes(1);
      }
    );

    it("stops a send waiting on its upload when a call's result goes on first", async () => {
      const fetch = answering(anthropicText);
      let stored = (_url: string) => {};
      let uploading: AbortSignal | undefined;
      const { result } = renderChat({
        adapter: takesFiles(anthropicAdapter({ fetch })),
        tools: { get_weather: { needsApproval: false } },
        upload: (_file, { signal }) => {
          uploading = signal;
          return new Promise(resolve => {
            stored = url => resolve({ url, mediaType: 'image/png' });
          });
        },
      });
      act(() => {
        void result.current.send({
          text: 'And this?',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        });
      });
      // While the file uploads, a reply waiting on a call comes back, and
      // the app answers the call, so the reply goes on.
      act(() =>
        result.current.setMessages([
          {
            id: 'q',
            role: 'user',
            status: 'done',
            parts: [{ id: 'p', type: 'text', text: 'Weather?', state: 'done' }],
          },
          {
            id: 'r',
            role: 'assistant',
            status: 'awaiting-action',
            parts: [
              {
                id: 'c',
                type: 'tool-call',
                toolCallId: 'toolu_01',
                toolName: 'get_weather',
                state: 'input-available',
                inputText: '{}',
                input: {},
              },
            ],
          },
        ])
      );
      act(() => result.current.addToolOutput('toolu_01', { output: 'sunny' }));
      expect(uploading?.aborted).toBe(true);
      await waitFor(() => expect(result.current.status).toBe('idle'));
      await act(async () => {
        // An upload that finishes anyway.
        stored('https://x.test/a.png');
        await Promise.resolve();
      });
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages.map(message => message.id)).toEqual([
        'q',
        'r',
      ]);
      expect(result.current.messages[1].status).toBe('done');
    });

    it("keeps a turn an upload's abort listener starts while the chat stops", async () => {
      const fetch = answering(anthropicText);
      let uploads = 0;
      let again = () => {};
      const { result } = renderChat({
        adapter: takesFiles(anthropicAdapter({ fetch })),
        upload: (file, { signal }) => {
          uploads++;
          // The first upload's cleanup sends again, with another file.
          if (uploads === 1) signal.addEventListener('abort', () => again());
          return new Promise(resolve =>
            setTimeout(
              () =>
                resolve({
                  url: `https://x.test/${file.name}`,
                  mediaType: 'image/png',
                }),
              uploads === 1 ? 1000 : 0
            )
          );
        },
      });
      again = () =>
        void result.current.send({
          text: 'Again',
          files: [new File(['b'], 'b.png', { type: 'image/png' })],
        });
      act(() => {
        void result.current.send({
          text: 'First',
          files: [new File(['a'], 'a.png', { type: 'image/png' })],
        });
      });
      act(() => result.current.stop());
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
      expect(
        JSON.stringify(JSON.parse(String(fetch.mock.calls[0][1].body)))
      ).toContain('Again');
      await waitFor(() => expect(result.current.status).toBe('idle'));
    });

    it("keeps the change a tool's abort listener makes when setMessages stops it", async () => {
      let note = () => {};
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: {
          get_weather: {
            needsApproval: false,
            // A tool whose cleanup notes that it was stopped.
            execute: (_input, { signal }) =>
              new Promise(() => {
                signal.addEventListener('abort', () => note());
              }),
          },
        },
      });
      note = () =>
        result.current.setMessages(messages => [
          ...messages,
          {
            id: 'note',
            role: 'assistant',
            status: 'done',
            parts: [{ id: 'n', type: 'text', text: 'Stopped.', state: 'done' }],
          },
        ]);
      await act(() => result.current.send('Weather?'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(callOf(result).state).toBe('running');
      // Dropping the reply stops its tool, whose cleanup adds a note.
      act(() =>
        result.current.setMessages(messages =>
          messages.filter(message => message.role === 'user')
        )
      );
      expect(result.current.messages.map(message => message.id)).toEqual([
        'm1',
        'note',
      ]);
    });

    it("lets a custom fetch's abort listener find the reply already stopped", async () => {
      let seen: string[] = [];
      let peek = () => {};
      const fetch = vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise<Response>(() => {
            init.signal!.addEventListener('abort', () => peek());
          })
      );
      const { result } = renderChat({ adapter: textAdapter({ fetch }) });
      peek = () =>
        result.current.setMessages(messages => {
          seen = messages.map(message => message.status);
          return messages;
        });
      act(() => {
        void result.current.send('Hi');
      });
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      act(() => result.current.stop());
      expect(seen).toEqual(['done', 'aborted']);
      expect(result.current.messages[1].status).toBe('aborted');
      expect(result.current.status).toBe('idle');
    });

    it('tells the request to stop even when saving the stopped reply throws', async () => {
      const server = route();
      let thrown = false;
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        onMessagesChange: (messages: ChatMessage[]) => {
          if (!thrown && messages.some(m => m.status === 'aborted')) {
            thrown = true;
            throw new Error('Saving failed.');
          }
        },
      });
      act(() => {
        void result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      act(() => {
        expect(() => result.current.stop()).toThrow('Saving failed.');
      });
      expect(server.requests[0].signal.aborted).toBe(true);
      // The stop is whole all the same: the reply stopped, nothing busy.
      expect(result.current.messages[1].status).toBe('aborted');
      expect(result.current.status).toBe('idle');
    });

    it("gives up on waiting calls before a request's abort listener runs", async () => {
      const server = route();
      let answer = () => {};
      const { result, latest } = renderChat({
        adapter: anthropicAdapter({
          fetch: async (url: string, init: RequestInit) => {
            // The route's cleanup answers the waiting call.
            init.signal!.addEventListener('abort', () => answer());
            return server.fetch(url, init);
          },
        }),
        tools: { get_weather: { needsApproval: false } },
      });
      answer = () =>
        result.current.addToolOutput('toolu_01', { output: 'sunny' }, 'w');
      act(() => {
        void result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      // A reply waiting on the browser, restored beside the one streaming.
      act(() =>
        result.current.setMessages(messages => [
          ...messages,
          {
            id: 'w',
            role: 'assistant',
            status: 'awaiting-action',
            parentId: null,
            parts: [
              {
                id: 'c',
                type: 'tool-call',
                toolCallId: 'toolu_01',
                toolName: 'get_weather',
                state: 'input-available',
                inputText: '{}',
                input: {},
              },
            ],
          },
        ])
      );
      act(() => result.current.stop());
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      // The stop gave the call up first, so the answer found nothing to
      // send on, and no request is left running.
      expect(server.fetch).toHaveBeenCalledTimes(1);
      expect(server.requests[0].signal.aborted).toBe(true);
      expect(latest().find(m => m.id === 'w')?.status).toBe('aborted');
      expect(result.current.status).toBe('idle');
    });

    it("fails a reply whose approval id generateId couldn't make", async () => {
      let n = 0;
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        generateId: () => {
          // The reply's ids, then the approval's, which fails.
          if (++n > 5) throw new Error('No ids left.');
          return `g${n}`;
        },
      });
      await act(() => result.current.send('Weather?'));
      expect(result.current.messages[1].status).toBe('error');
      expect(result.current.status).toBe('error');
      expect(result.current.error).toMatchObject({
        code: 'unexpected',
        message: 'No ids left.',
      });
    });

    it('makes no approval ids for a reply a needsApproval stopped', async () => {
      let stop = () => {};
      let stopped = false;
      let n = 0;
      const late: string[] = [];
      const generateId = () => {
        const id = `g${++n}`;
        if (stopped) late.push(id);
        return id;
      };
      const { result } = renderChat({
        adapter: openAIAdapter({ fetch: answering(openAITools) }),
        generateId,
        tools: {
          // Stops the chat, and asks for a decision all the same.
          get_weather: {
            needsApproval: () => {
              stopped = true;
              stop();
              return true;
            },
          },
          // get_time isn't listed, so it would wait for a decision too.
        },
      });
      stop = () => result.current.stop();
      await act(() => result.current.send('Weather and time?'));
      expect(late).toEqual([]);
      expect(result.current.messages[1].status).toBe('aborted');
    });

    it("keeps a reply an upload's abort listener sends on, over the one that stopped the upload", async () => {
      const server = route();
      let answerC = () => {};
      const { result, latest } = renderChat({
        adapter: takesFiles(anthropicAdapter({ fetch: server.fetch })),
        tools: { get_weather: { needsApproval: false } },
        upload: (_file, { signal }) => {
          // The upload's cleanup answers the other waiting reply.
          signal.addEventListener('abort', () => answerC());
          return new Promise(() => {});
        },
      });
      const waitingReply = (id: string): ChatMessage => ({
        id,
        role: 'assistant',
        status: 'awaiting-action',
        parentId: 'q',
        parts: [
          {
            id: `${id}-call`,
            type: 'tool-call',
            toolCallId: `call-${id}`,
            toolName: 'get_weather',
            state: 'input-available',
            inputText: '{}',
            input: {},
          },
        ],
      });
      answerC = () =>
        result.current.addToolOutput('call-C', { output: 'from C' }, 'C');
      act(() => {
        void result.current.send({
          text: 'And this?',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        });
      });
      act(() =>
        result.current.setMessages([
          {
            id: 'q',
            role: 'user',
            status: 'done',
            parentId: null,
            parts: [{ id: 'p', type: 'text', text: 'Weather?', state: 'done' }],
          },
          waitingReply('B'),
          waitingReply('C'),
        ])
      );
      // B's result stops the upload, whose listener sends C on first.
      act(() =>
        result.current.addToolOutput('call-B', { output: 'from B' }, 'B')
      );
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      expect(server.fetch).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(server.requests[0].body)).toContain('from C');
      // C's request is the one in flight, so stopping stops it.
      act(() => result.current.stop());
      expect(server.requests[0].signal.aborted).toBe(true);
      // C is still in the history, stopped, not left pending or dropped.
      expect(latest().find(m => m.id === 'C')).toMatchObject({
        status: 'aborted',
      });
    });

    it.each([
      ['stopping', 'stop'],
      ['replacing the history', 'setMessages'],
    ] as const)(
      'tells a running tool to stop when saving the history after %s throws',
      async (_label, how) => {
        let signal: AbortSignal | undefined;
        let failing = false;
        const { result } = renderChat({
          adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
          tools: {
            get_weather: {
              needsApproval: false,
              execute: (_input, options) =>
                new Promise(() => {
                  signal = options.signal;
                }),
            },
          },
          onMessagesChange: () => {
            if (failing) {
              failing = false;
              throw new Error('Saving failed.');
            }
          },
        });
        await act(() => result.current.send('Weather?'));
        await act(async () => {
          await Promise.resolve();
        });
        expect(callOf(result).state).toBe('running');
        failing = true;
        act(() => {
          expect(() =>
            how === 'stop'
              ? result.current.stop()
              : result.current.setMessages([])
          ).toThrow('Saving failed.');
        });
        expect(signal?.aborted).toBe(true);
      }
    );

    it('makes no id for an upload that finishes after the chat stopped', async () => {
      let stopped = false;
      let n = 0;
      const late: string[] = [];
      let finish = () => {};
      const { result } = renderChat({
        adapter: takesFiles(textAdapter({ fetch: answering('Hi') })),
        generateId: () => {
          const id = `g${++n}`;
          if (stopped) late.push(id);
          return id;
        },
        // An upload that ignores its signal and finishes anyway.
        upload: () =>
          new Promise(resolve => {
            finish = () =>
              resolve({ url: 'https://x.test/a.png', mediaType: 'image/png' });
          }),
      });
      act(() => {
        void result.current.send({
          text: 'Look',
          files: [new File(['x'], 'a.png', { type: 'image/png' })],
        });
      });
      act(() => result.current.stop());
      stopped = true;
      await act(async () => {
        finish();
        await Promise.resolve();
      });
      expect(late).toEqual([]);
      expect(result.current.messages).toEqual([]);
    });

    it('regenerates nothing when stopping the reply clears the history', async () => {
      const server = route();
      let clear = () => {};
      let cleared = false;
      const { result } = renderChat({
        adapter: textAdapter({ fetch: server.fetch }),
        onMessagesChange: (messages: ChatMessage[]) => {
          // An app that starts afresh once a reply is stopped.
          if (!cleared && messages.some(m => m.status === 'aborted')) {
            cleared = true;
            clear();
          }
        },
      });
      clear = () => result.current.setMessages([]);
      act(() => {
        void result.current.send('Hi');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalled());
      await act(async () => {
        void result.current.regenerate();
        await Promise.resolve();
      });
      expect(result.current.messages).toEqual([]);
      expect(server.fetch).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('idle');
    });

    it("asks no later call's needsApproval once one stops the chat", async () => {
      let stop = () => {};
      const second = vi.fn(() => false);
      const execute = vi.fn(async () => 'x');
      const { result } = renderChat({
        adapter: openAIAdapter({ fetch: answering(openAITools) }),
        tools: {
          get_weather: {
            needsApproval: () => {
              stop();
              return false;
            },
            execute,
          },
          get_time: { needsApproval: second, execute },
        },
      });
      stop = () => result.current.stop();
      await act(() => result.current.send('Weather and time?'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(second).not.toHaveBeenCalled();
      expect(execute).not.toHaveBeenCalled();
      expect(result.current.messages[1].status).toBe('aborted');
      expect(result.current.status).toBe('idle');
    });

    it('reports nothing for a finished reply onMessagesChange clears away', async () => {
      const onFinish = vi.fn();
      let clear = () => {};
      let cleared = false;
      const { result } = renderChat({
        adapter: textAdapter({ fetch: answering('Done') }),
        onFinish,
        onMessagesChange: (messages: ChatMessage[]) => {
          if (
            !cleared &&
            messages.some(m => m.status === 'done' && m.role === 'assistant')
          ) {
            cleared = true;
            clear();
          }
        },
      });
      clear = () => result.current.setMessages([]);
      await act(() => result.current.send('Hi'));
      expect(onFinish).not.toHaveBeenCalled();
      expect(result.current.messages).toEqual([]);
      expect(result.current.status).toBe('idle');
    });

    it("sends an approved tool's result with maxSteps at 0", async () => {
      const fetch = answering(anthropicTool, anthropicText);
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        tools: { get_weather: { execute: async () => 'sunny' } },
        maxSteps: 0,
      });
      await act(() => result.current.send('Weather?'));
      await act(async () =>
        result.current.respond('toolu_01', { approved: true })
      );
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      expect(result.current.messages[1].status).toBe('done');
    });

    it.each([
      ['approves', 'respond'],
      ['gives the output of', 'addToolOutput'],
    ] as const)(
      'goes on with maxSteps at 0 when the user %s one call and an automatic one ends last',
      async (_label, how) => {
        const fetch = answering(openAITools, openAIText);
        let endTime = (_time: string) => {};
        const { result } = renderChat({
          adapter: openAIAdapter({ fetch }),
          tools: {
            get_weather:
              how === 'respond'
                ? { execute: async () => 'sunny' }
                : { needsApproval: false },
            get_time: {
              needsApproval: false,
              execute: () =>
                new Promise<string>(resolve => {
                  endTime = resolve;
                }),
            },
          },
          maxSteps: 0,
        });
        await act(() => result.current.send('Weather and time?'));
        await act(async () => {
          if (how === 'respond') {
            result.current.respond('call_a', { approved: true });
          } else {
            result.current.addToolOutput('call_a', { output: 'sunny' });
          }
        });
        expect(fetch).toHaveBeenCalledTimes(1);
        await act(async () => endTime('12:00'));
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(result.current.status).toBe('idle'));
        expect(result.current.messages[1].status).toBe('done');
        // Both results went back.
        const sentBack = JSON.parse(String(fetch.mock.calls[1][1].body))
          .messages as { role: string; tool_call_id?: string }[];
        expect(
          sentBack
            .filter(message => message.role === 'tool')
            .map(message => message.tool_call_id)
        ).toEqual(['call_a', 'call_b']);
      }
    );

    it.each(['respond', 'addToolOutput'] as const)(
      '%s goes to the call on the branch on screen when two share an id',
      async how => {
        // Two replies to one question, restored from storage, each waiting
        // on a call the provider gave the same id.
        const waitingReply = (id: string, city: string): ChatMessage => ({
          id,
          role: 'assistant',
          status: 'awaiting-action',
          parentId: 'q',
          parts: [
            {
              id: `${id}-call`,
              type: 'tool-call',
              toolCallId: 'toolu_01',
              toolName: 'get_weather',
              inputText: JSON.stringify({ city }),
              input: { city },
              ...(how === 'respond'
                ? {
                    state: 'awaiting-approval' as const,
                    approval: { id: `${id}-approval` },
                  }
                : { state: 'input-available' as const }),
            },
          ],
        });
        const execute = vi.fn(async (input: unknown) => input);
        const fetch = answering(anthropicText);
        const { result } = renderChat({
          adapter: anthropicAdapter({ fetch }),
          tools: {
            get_weather:
              how === 'respond' ? { execute } : { needsApproval: false },
          },
          defaultMessages: [
            {
              id: 'q',
              role: 'user',
              status: 'done',
              parentId: null,
              parts: [
                { id: 'p', type: 'text', text: 'Weather?', state: 'done' },
              ],
            },
            waitingReply('oslo', 'Oslo'),
            waitingReply('paris', 'Paris'),
          ],
        });
        // The older reply is on screen.
        act(() => result.current.switchBranch('paris', 0));
        expect(result.current.messages[1].id).toBe('oslo');
        const act1 = () =>
          how === 'respond'
            ? result.current.respond('toolu_01', { approved: true })
            : result.current.addToolOutput('toolu_01', { output: 'cold' });
        await act(async () => act1());
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
        const sentBack = JSON.stringify(
          JSON.parse(String(fetch.mock.calls[0][1].body)).messages
        );
        expect(sentBack).toContain('Oslo');
        expect(sentBack).not.toContain('Paris');
        if (how === 'respond') {
          expect(execute).toHaveBeenCalledWith(
            { city: 'Oslo' },
            expect.anything()
          );
        }
        // A message id names the other.
        await act(async () =>
          how === 'respond'
            ? result.current.respond('toolu_01', { approved: true }, 'paris')
            : result.current.addToolOutput(
                'toolu_01',
                { output: 'mild' },
                'paris'
              )
        );
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
        expect(
          JSON.stringify(
            JSON.parse(String(fetch.mock.calls[1][1].body)).messages
          )
        ).toContain('Paris');
      }
    );

    it.each(['respond', 'addToolOutput'] as const)(
      '%s leaves a call on another branch alone unless its reply is named',
      async how => {
        const fetch = answering(anthropicText);
        const { result, latest } = renderChat({
          adapter: anthropicAdapter({ fetch }),
          tools: {
            get_weather:
              how === 'respond'
                ? { execute: async () => 'sunny' }
                : { needsApproval: false },
          },
          defaultMessages: [
            {
              id: 'q',
              role: 'user',
              status: 'done',
              parentId: null,
              parts: [
                { id: 'p', type: 'text', text: 'Weather?', state: 'done' },
              ],
            },
            {
              id: 'shown',
              role: 'assistant',
              status: 'done',
              parentId: 'q',
              parts: [{ id: 't', type: 'text', text: 'Sunny.', state: 'done' }],
            },
            {
              id: 'hidden',
              role: 'assistant',
              status: 'awaiting-action',
              parentId: 'q',
              parts: [
                {
                  id: 'c',
                  type: 'tool-call',
                  toolCallId: 'toolu_02',
                  toolName: 'get_weather',
                  inputText: '{}',
                  input: {},
                  ...(how === 'respond'
                    ? {
                        state: 'awaiting-approval' as const,
                        approval: { id: 'a' },
                      }
                    : { state: 'input-available' as const }),
                },
              ],
            },
          ],
        });
        act(() => result.current.switchBranch('hidden', 0));
        expect(result.current.messages[1].id).toBe('shown');
        const decide = (messageId?: string) =>
          how === 'respond'
            ? result.current.respond('toolu_02', { approved: true }, messageId)
            : result.current.addToolOutput(
                'toolu_02',
                { output: 'sunny' },
                messageId
              );
        await act(async () => decide());
        expect(fetch).not.toHaveBeenCalled();
        expect(latest()).toBeUndefined();
        await act(async () => decide('hidden'));
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
      }
    );

    it("doesn't let answering settled calls defeat maxSteps", async () => {
      let n = 0;
      const reply = vi.fn((_request: ChatRequestContext) =>
        // A model that would call the tool five times, then answer.
        ++n <= 5
          ? [
              {
                type: 'tool-input-available',
                toolCallId: `c${n}`,
                toolName: 'lookup',
                input: {},
              },
              { type: 'finish' },
            ]
          : 'Found it.'
      );
      let answer = (_id: string) => {};
      const { result } = renderChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
        tools: {
          lookup: { needsApproval: false, execute: async () => 'found' },
        },
        maxSteps: 1,
        onMessagesChange: (messages: ChatMessage[]) => {
          // An app that answers every call it sees, settled ones included.
          for (const part of messages.flatMap(message => message.parts)) {
            if (
              part.type === 'tool-call' &&
              part.state === 'output-available'
            ) {
              answer(part.toolCallId);
            }
          }
        },
      });
      answer = id => result.current.addToolOutput(id, { output: 'again' });
      await act(() => result.current.send('Find'));
      await waitFor(() => expect(result.current.status).toBe('idle'));
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
      });
      expect(reply).toHaveBeenCalledTimes(2);
    });

    it("lands a tool's result in its own reply when another reuses its call id", async () => {
      let finish!: (value: unknown) => void;
      const execute = vi.fn(() => new Promise(resolve => (finish = resolve)));
      const { result, latest } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { needsApproval: false, execute } },
      });
      await act(() => result.current.send('Weather?'));
      await waitFor(() => expect(execute).toHaveBeenCalled());
      // The app loads another conversation whose reply has a call with the
      // same id, waiting for its output.
      act(() =>
        result.current.setMessages(previous => [
          ...previous,
          {
            id: 'other',
            role: 'assistant',
            status: 'awaiting-action',
            parentId: null,
            parts: [
              {
                id: 'p',
                type: 'tool-call',
                toolCallId: 'toolu_01',
                toolName: 'get_weather',
                state: 'running',
                inputText: '{}',
                input: {},
                approval: { id: 'a', decision: 'approved' },
              },
            ],
          },
        ])
      );
      await act(async () => {
        finish('sunny');
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      const list = latest();
      expect(settledWith([list[1]], 'toolu_01')).toMatchObject({
        state: 'output-available',
        output: 'sunny',
      });
      expect(
        settledWith([list.find(m => m.id === 'other')!], 'toolu_01')
      ).toMatchObject({
        state: 'running',
      });
    });

    it('goes on with nothing when stopping the other reply removes this one', async () => {
      const server = route();
      let removeWaiting = () => {};
      let fired = false;
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: server.fetch }),
        onMessagesChange: (messages: ChatMessage[]) => {
          if (
            !fired &&
            messages.some(m => m.id === 'm3' && m.status === 'aborted')
          ) {
            fired = true;
            removeWaiting();
          }
        },
      });
      removeWaiting = () =>
        result.current.setMessages(previous =>
          previous.filter(m => m.id !== 'waiting')
        );
      act(() => {
        void result.current.send('First');
      });
      await waitFor(() => expect(server.fetch).toHaveBeenCalledTimes(1));
      act(() =>
        result.current.setMessages(previous => [
          ...previous,
          {
            id: 'waiting',
            role: 'assistant',
            status: 'awaiting-action',
            parentId: null,
            parts: [
              {
                id: 'c',
                type: 'tool-call',
                toolCallId: 'w-call',
                toolName: 'f',
                state: 'awaiting-approval',
                inputText: '{}',
                input: {},
                approval: { id: 'ap' },
              },
            ],
          },
        ])
      );
      // On another branch than the one streaming, so it's named.
      act(() =>
        result.current.respond('w-call', { approved: false }, 'waiting')
      );
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });
      expect(server.requests[0].signal.aborted).toBe(true);
      expect(server.fetch).toHaveBeenCalledTimes(1);
      expect(result.current.messages.some(m => m.id === 'waiting')).toBe(false);
    });

    it('sends nothing when the body option stops the chat', async () => {
      const fetch = vi.fn(answering('x'));
      let stop = () => {};
      const { result } = renderChat({
        adapter: textAdapter({ fetch }),
        body: () => {
          stop();
          return {};
        },
      });
      stop = () => result.current.stop();
      await act(() => result.current.send('Hi'));
      expect(fetch).not.toHaveBeenCalled();
      expect(result.current.messages[1].status).toBe('aborted');
      expect(result.current.status).toBe('idle');
    });

    it('keeps a branch picked in a transition when an urgent render comes first', async () => {
      const page = transitionChat([
        said('x', 'user', { parentId: null }),
        said('xa', 'assistant', { parentId: 'x' }),
        said('xb', 'assistant', { parentId: 'x' }),
        said('y', 'user', { parentId: null }),
      ]);
      expect(page.shown()).toBe('y');
      // Picked as the route for it starts loading, which suspends.
      await act(async () => {
        startTransition(() => {
          page.chat.switchBranch('xb', 0);
          page.open(true);
        });
      });
      // Typing renders first, without the pick, and a second pick follows.
      page.typing(() => page.chat.switchBranch('y', 0));
      await act(() => page.release());
      expect(page.shown()).toBe('xxa');
    });

    it('keeps a history replaced in a transition when an urgent render comes first', async () => {
      const page = transitionChat([said('q', 'user'), said('a', 'assistant')]);
      await act(async () => {
        startTransition(() => {
          page.chat.setMessages([said('p', 'user'), said('b', 'assistant')]);
          page.open(true);
        });
      });
      // Pressing stop while the route loads acts on the replaced history.
      act(() => page.chat.stop());
      page.typing(() =>
        page.chat.setMessages(messages => [...messages, said('n', 'user')])
      );
      await act(() => page.release());
      expect(page.shown()).toBe('pbn');
    });

    it("never sends with the options of a render that hasn't committed", async () => {
      const committed = vi.fn(answering('From the committed route'));
      const pending = vi.fn(answering('From the pending route'));
      let release = () => {};
      const loading = new Promise<void>(resolve => {
        release = resolve;
      });
      let loaded = false;
      void loading.then(() => {
        loaded = true;
      });
      function Route() {
        if (!loaded) throw loading;
        return null;
      }
      let chat!: UseChatResult;
      let switchRoute = () => {};
      function Page() {
        const [other, setOther] = useState(false);
        switchRoute = () => setOther(true);
        chat = useChat({
          adapter: textAdapter({ fetch: other ? pending : committed }),
        });
        return <Suspense fallback={null}>{other && <Route />}</Suspense>;
      }
      render(<Page />);
      // Renders with the other route, then suspends, so it doesn't commit.
      await act(async () => {
        startTransition(() => switchRoute());
      });
      await act(() => chat.send('Hi'));
      expect(committed).toHaveBeenCalledTimes(1);
      expect(pending).not.toHaveBeenCalled();
      await act(async () => {
        release();
        await loading;
      });
      // Once it commits, the next send takes it.
      await act(() => chat.send('Again'));
      expect(pending).toHaveBeenCalledTimes(1);
    });

    it("builds on the caller's newest history in a child's layout effect", async () => {
      const thread: ChatMessage[] = [
        {
          id: 'q',
          role: 'user',
          status: 'done',
          parts: [
            { id: 'p', type: 'text', text: 'Old question', state: 'done' },
          ],
        },
        {
          id: 'a',
          role: 'assistant',
          status: 'done',
          parts: [{ id: 'r', type: 'text', text: 'Old answer', state: 'done' }],
        },
      ];
      const fetch = vi.fn(answering('New answer'));
      let load = () => {};
      function Follow({
        send,
        loaded,
      }: {
        send: UseChatResult['send'];
        loaded: boolean;
      }) {
        // Sends once the caller has loaded the thread: its layout effect
        // runs before the caller's. `send` keeps its identity.
        useLayoutEffect(() => {
          if (loaded) void send('Follow-up');
        }, [send, loaded]);
        return null;
      }
      function Page() {
        const [messages, setMessages] = useState<ChatMessage[]>([]);
        const [generateId] = useState(ids);
        load = () => setMessages(thread);
        const chat = useChat({
          adapter: textAdapter({ fetch }),
          messages,
          onMessagesChange: setMessages,
          generateId,
        });
        return <Follow send={chat.send} loaded={messages.length > 0} />;
      }
      render(<Page />);
      await act(async () => load());
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(JSON.parse(String(fetch.mock.calls[0][1].body)).messages).toEqual([
        { role: 'user', content: 'Old question' },
        { role: 'assistant', content: 'Old answer' },
        { role: 'user', content: 'Follow-up' },
      ]);
    });

    it('waits on nothing when the approval callback clears the history', async () => {
      let signal: AbortSignal | undefined;
      const execute = vi.fn(
        (_input: unknown, options: { signal: AbortSignal }) =>
          new Promise(() => {
            signal = options.signal;
          })
      );
      let clear = () => {};
      let fired = false;
      // A caller holding the history that never takes the changes, so no
      // later render puts the status right.
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
        tools: { get_weather: { execute } },
        messages: [],
        onMessagesChange: (messages: ChatMessage[]) => {
          if (
            !fired &&
            settledWith(messages, 'toolu_01')?.state === 'running'
          ) {
            fired = true;
            clear();
          }
        },
      });
      clear = () => result.current.setMessages([]);
      await act(() => result.current.send('Weather?'));
      expect(result.current.status).toBe('awaiting-action');
      await act(async () => {
        result.current.respond('toolu_01', { approved: true });
        await Promise.resolve();
      });
      expect(execute).not.toHaveBeenCalled();
      expect(signal).toBeUndefined();
      expect(result.current.status).toBe('idle');
    });
  });
});

describe('the engine, when the app takes over or fails', () => {
  it('stops a send still uploading when a history change takes the conversation', async () => {
    let signal: AbortSignal | undefined;
    let finish = () => {};
    const fetch = vi.fn(answering(anthropicText));
    const { result } = renderChat({
      adapter: takesFiles(anthropicAdapter({ fetch })),
      upload: (_file, options) => {
        signal = options.signal;
        return new Promise(resolve => {
          finish = () =>
            resolve({ url: 'https://x.test/a.png', mediaType: 'image/png' });
        });
      },
    });
    act(() => {
      void result.current.send({
        text: 'Look',
        files: [new File(['x'], 'a.png', { type: 'image/png' })],
      });
    });
    expect(result.current.status).toBe('submitted');
    const waiting: ChatMessage = {
      id: 'w',
      role: 'assistant',
      status: 'awaiting-action',
      parts: [
        {
          id: 'c',
          type: 'tool-call',
          toolCallId: 'c1',
          toolName: 'f',
          state: 'input-available',
          inputText: '{}',
          input: {},
        },
      ],
    };
    act(() => result.current.setMessages([waiting]));
    // Dropping a reply that waited takes the conversation, so the upload
    // stops with it rather than leave the chat submitted.
    act(() => result.current.setMessages([]));
    expect(signal?.aborted).toBe(true);
    expect(result.current.status).toBe('idle');
    await act(async () => {
      finish();
      await Promise.resolve();
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it('leaves a turn stopped, not failed, when the callback that stopped it throws', async () => {
    let stop = () => {};
    let once = true;
    const fetch = vi.fn(answering(anthropicText));
    const { result } = renderChat({
      adapter: anthropicAdapter({ fetch }),
      onMessagesChange: () => {
        if (!once) return;
        once = false;
        stop();
        throw new Error('The app failed.');
      },
    });
    stop = () => result.current.stop();
    await act(async () => {
      await expect(result.current.send('Hi')).rejects.toThrow(
        'The app failed.'
      );
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.messages[1].status).toBe('aborted');
    expect(result.current.status).toBe('idle');
  });

  describe('passes on the error of code that took the conversation, then threw', () => {
    const failure = new Error('The app failed.');
    it.each([
      [
        'a body that stopped the chat',
        (chat: () => UseChatResult) => ({
          body: () => {
            chat().stop();
            throw failure;
          },
        }),
      ],
      [
        "a route's fetch that stopped the chat",
        (chat: () => UseChatResult) => ({
          adapter: anthropicAdapter({
            fetch: () => {
              chat().stop();
              throw failure;
            },
          }),
        }),
      ],
      [
        'a body that dropped the reply',
        (chat: () => UseChatResult) => ({
          body: () => {
            chat().setMessages(list => list.slice(0, 1));
            throw failure;
          },
        }),
      ],
      [
        'a parser that stopped the chat',
        (chat: () => UseChatResult, fetch: ReturnType<typeof answering>) => ({
          adapter: sseAdapter({
            fetch,
            parse: () => {
              chat().stop();
              throw failure;
            },
          }),
        }),
      ],
      [
        "a part's id that stopped the chat",
        (chat: () => UseChatResult, fetch: ReturnType<typeof answering>) => {
          let n = 0;
          return {
            adapter: sseAdapter({
              fetch,
              parse: () => [{ type: 'part-start', key: 'a', kind: 'text' }],
            }),
            // The send's ids, then the part's.
            generateId: () => {
              if (++n === 4) {
                chat().stop();
                throw failure;
              }
              return `g${n}`;
            },
          };
        },
      ],
    ] as const)('%s', async (_name, options) => {
      const fetch = answering('data: one\n\n');
      let chat = (): UseChatResult => {
        throw new Error('Not rendered yet.');
      };
      const { result } = renderChat({
        adapter: anthropicAdapter({ fetch }),
        ...options(() => chat(), fetch),
      });
      chat = () => result.current;
      await act(async () => {
        await expect(result.current.send('Hi')).rejects.toBe(failure);
      });
      expect(result.current.status).toBe('idle');
      expect(result.current.error).toBeUndefined();
      expect(
        result.current.messages.filter(
          message =>
            message.status === 'pending' || message.status === 'streaming'
        )
      ).toEqual([]);
    });
  });

  it("ends a reply whose tool finished when its next step's id started another turn", async () => {
    // Reply a1's tool runs; reply a2 waits for an output. The id a1 asks
    // for to go on answers a2, whose turn then takes the conversation.
    let release = (_output: unknown) => {};
    let answerOther = false;
    let n = 0;
    let chat = (): UseChatResult => {
      throw new Error('Not rendered yet.');
    };
    const call = (
      id: string,
      state: 'input-available' | 'awaiting-approval'
    ): ChatMessage['parts'][number] => ({
      id: `${id}-part`,
      type: 'tool-call',
      toolCallId: id,
      toolName: 'get_weather',
      state,
      inputText: '{}',
      input: {},
      ...(state === 'awaiting-approval'
        ? { approval: { id: `${id}-ap` } }
        : {}),
    });
    const { result, latest } = renderChat({
      adapter: anthropicAdapter({ fetch: answering(anthropicText) }),
      tools: {
        get_weather: {
          execute: () =>
            new Promise(resolve => {
              release = resolve;
            }),
        },
      },
      generateId: () => {
        if (answerOther) {
          answerOther = false;
          chat().addToolOutput('c2', { output: 'rainy' }, 'a2');
        }
        return `g${++n}`;
      },
      defaultMessages: [
        said('q1', 'user'),
        {
          id: 'a1',
          role: 'assistant',
          status: 'awaiting-action',
          parts: [call('c1', 'awaiting-approval')],
        },
        said('q2', 'user', { parentId: null }),
        {
          id: 'a2',
          role: 'assistant',
          status: 'awaiting-action',
          parentId: 'q2',
          parts: [call('c2', 'input-available')],
        },
      ],
    });
    chat = () => result.current;
    await act(async () => {
      result.current.respond('c1', { approved: true }, 'a1');
      await Promise.resolve();
    });
    await act(async () => {
      answerOther = true;
      release('sunny');
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    await waitFor(() =>
      expect(latest().find(m => m.id === 'a2')?.status).toBe('done')
    );
    const a1 = latest().find(m => m.id === 'a1')!;
    expect(a1.status).toBe('aborted');
    expect(a1.parts[0]).toMatchObject({
      state: 'output-available',
      output: 'sunny',
    });
  });

  it.each([
    ['ends', false],
    ['leaves waiting on its other call', true],
  ] as const)(
    '%s a reply whose tool an output replaced when the tool, stopping, took the conversation',
    async (_name, sibling) => {
      // Reply a1's tool runs, and stopping it drops reply a2, which waits:
      // dropping a reply that waits takes the conversation. With a second
      // call in a1 still waiting, a1 waits on it, and goes on once it's
      // answered.
      let chat = (): UseChatResult => {
        throw new Error('Not rendered yet.');
      };
      const call = (id: string): ChatMessage['parts'][number] => ({
        id: `${id}-part`,
        type: 'tool-call',
        toolCallId: id,
        toolName: 'get_weather',
        state: 'awaiting-approval',
        inputText: '{}',
        input: {},
        approval: { id: `${id}-ap` },
      });
      const { result, latest } = renderChat({
        adapter: anthropicAdapter({ fetch: answering(anthropicText) }),
        tools: {
          get_weather: {
            execute: (_input, { signal }) =>
              new Promise(() => {
                signal.addEventListener('abort', () =>
                  chat().setMessages(list => list.filter(m => m.id !== 'a2'))
                );
              }),
          },
        },
        defaultMessages: [
          said('q1', 'user'),
          {
            id: 'a1',
            role: 'assistant',
            status: 'awaiting-action',
            parts: sibling ? [call('c1'), call('c3')] : [call('c1')],
          },
          said('q2', 'user', { parentId: null }),
          {
            id: 'a2',
            role: 'assistant',
            status: 'awaiting-action',
            parentId: 'q2',
            parts: [call('c2')],
          },
        ],
      });
      chat = () => result.current;
      await act(async () => {
        result.current.respond('c1', { approved: true }, 'a1');
        await Promise.resolve();
      });
      act(() => result.current.addToolOutput('c1', { output: 'sunny' }, 'a1'));
      const a1 = latest().find(m => m.id === 'a1')!;
      expect(a1.parts[0]).toMatchObject({
        state: 'output-available',
        output: 'sunny',
      });
      if (!sibling) {
        expect(a1.status).toBe('aborted');
        return;
      }
      expect(a1.status).toBe('awaiting-action');
      expect(a1.parts[1]).toMatchObject({ state: 'awaiting-approval' });
      await act(async () => {
        result.current.respond('c3', { approved: false }, 'a1');
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      await waitFor(() =>
        expect(latest().find(m => m.id === 'a1')?.status).toBe('done')
      );
    }
  );

  it("leaves a reply waiting when its next step's id throws after a call was added to it", async () => {
    // The id the reply asks for to go on adds a call to it, then throws:
    // the reply now waits on that call, with the output in, rather than
    // fail while a call in it waits.
    const failure = new Error('The app failed.');
    let armed = false;
    let n = 0;
    let chat = (): UseChatResult => {
      throw new Error('Not rendered yet.');
    };
    const { result, latest } = renderChat({
      adapter: anthropicAdapter({ fetch: answering(anthropicText) }),
      tools: { get_weather: { needsApproval: false } },
      generateId: () => {
        if (armed) {
          armed = false;
          chat().setMessages(list =>
            list.map(message =>
              message.id === 'a'
                ? {
                    ...message,
                    parts: [
                      ...message.parts,
                      {
                        id: 'added',
                        type: 'tool-call',
                        toolCallId: 'c2',
                        toolName: 'get_time',
                        state: 'awaiting-approval',
                        inputText: '{}',
                        input: {},
                        approval: { id: 'ap2' },
                      },
                    ],
                  }
                : message
            )
          );
          throw failure;
        }
        return `g${++n}`;
      },
      defaultMessages: [
        said('q', 'user'),
        {
          id: 'a',
          role: 'assistant',
          status: 'awaiting-action',
          parts: [
            {
              id: 'p',
              type: 'tool-call',
              toolCallId: 'c1',
              toolName: 'get_weather',
              state: 'input-available',
              inputText: '{}',
              input: {},
            },
          ],
        },
      ],
    });
    chat = () => result.current;
    armed = true;
    expect(() =>
      act(() => result.current.addToolOutput('c1', { output: 'sunny' }))
    ).toThrow(failure);
    const reply = latest().find(message => message.id === 'a')!;
    expect(reply.status).toBe('awaiting-action');
    expect(
      reply.parts.map(part => part.type === 'tool-call' && part.state)
    ).toEqual(['output-available', 'awaiting-approval']);
  });

  it('keeps the parent a caller holding the history gives the reply in flight', async () => {
    const server = route();
    let held: ChatMessage[] = [];
    const { result, rerender } = renderChat({
      adapter: anthropicAdapter({ fetch: server.fetch }),
      messages: [],
      onMessagesChange: (messages: ChatMessage[]) => {
        held = messages;
      },
    });
    act(() => {
      void result.current.send('Hi');
    });
    await waitFor(() => expect(server.fetch).toHaveBeenCalled());
    rerender({ messages: held });
    // The caller's own change: the reply hangs from the root, with its
    // own data, while it streams.
    const moved = held.map(message =>
      message.role === 'assistant'
        ? { ...message, parentId: null, metadata: { mine: true } }
        : message
    );
    rerender({ messages: moved });
    await act(async () => {
      server.last().push(anthropicText);
      server.last().close();
      await new Promise(resolve => setTimeout(resolve, 20));
    });
    const reply = held.find(message => message.role === 'assistant')!;
    expect(reply.status).toBe('done');
    expect(reply.parentId).toBeNull();
    expect(reply.metadata).toEqual({ mine: true });
  });

  it('settles a send stopped while an error response arrives, quietly', async () => {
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
    const { result } = renderChat({
      adapter: anthropicAdapter({ fetch }),
      maxRetries: 0,
    });
    let sent!: Promise<void>;
    act(() => {
      sent = result.current.send('Hi');
    });
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      result.current.stop();
      await expect(sent).resolves.toBeUndefined();
    });
    expect(result.current.messages[1].status).toBe('aborted');
    expect(result.current.error).toBeUndefined();
    expect(result.current.status).toBe('idle');
  });

  it.each([
    ['a send', 'send'],
    ['an edit', 'edit'],
  ] as const)(
    'sends nothing for %s stopped just after its upload, however late',
    async (_name, action) => {
      // A stop any number of ticks after the upload resolves: whichever
      // tick it lands on, no request goes out after it.
      for (let depth = 0; depth < 16; depth++) {
        const fetch = answering(anthropicText);
        let sentAtStop = -1;
        let chat = (): UseChatResult => {
          throw new Error('Not rendered yet.');
        };
        let armed = false;
        const { result, unmount } = renderChat({
          adapter: takesFiles(anthropicAdapter({ fetch })),
          upload: async () => {
            if (armed) {
              let tick = Promise.resolve();
              for (let n = 0; n < depth; n++) tick = tick.then(() => {});
              void tick.then(() => {
                sentAtStop = fetch.mock.calls.length;
                chat().stop();
              });
            }
            return { url: 'https://x.test/a.png', mediaType: 'image/png' };
          },
        });
        chat = () => result.current;
        const files = [new File(['x'], 'a.png', { type: 'image/png' })];
        if (action === 'edit') {
          await act(() => result.current.send('Hi'));
        }
        armed = true;
        await act(async () => {
          if (action === 'send')
            await result.current.send({ text: 'Look', files });
          else
            await result.current.edit(result.current.messages[0].id, {
              text: 'Look',
              files,
            });
          await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(sentAtStop).toBeGreaterThanOrEqual(0);
        expect([depth, fetch.mock.calls.length]).toEqual([depth, sentAtStop]);
        unmount();
      }
    }
  );

  it("passes on the error of a generateId that stopped the chat making an approval's id", async () => {
    let n = 0;
    let stop = () => {};
    const { result } = renderChat({
      adapter: anthropicAdapter({ fetch: answering(anthropicTool) }),
      generateId: () => {
        // The reply's ids, then the approval's, which stops and fails.
        if (++n > 5) {
          stop();
          throw new Error('No ids left.');
        }
        return `g${n}`;
      },
    });
    stop = () => result.current.stop();
    await act(async () => {
      await expect(result.current.send('Weather?')).rejects.toThrow(
        'No ids left.'
      );
    });
    expect(result.current.messages[1].status).toBe('aborted');
    expect(result.current.status).toBe('idle');
  });

  it('makes no other id in an event once a part id stopped the chat', async () => {
    let n = 0;
    let stopped = false;
    const late: number[] = [];
    let stop = () => {};
    const { result } = renderChat({
      // One event that opens two parts.
      adapter: sseAdapter({
        fetch: answering('data: two\n\n'),
        parse: () => [
          { type: 'part-start', key: 'a', kind: 'text' },
          { type: 'part-start', key: 'b', kind: 'text' },
        ],
      }),
      generateId: () => {
        n++;
        if (stopped) late.push(n);
        // The send's ids, then the first part's, which stops the chat.
        if (n === 4) {
          stop();
          stopped = true;
        }
        return `g${n}`;
      },
    });
    stop = () => result.current.stop();
    await act(() => result.current.send('Hi'));
    expect(late).toEqual([]);
    expect(result.current.status).toBe('idle');
  });

  it("stops a reply the caller hasn't taken yet", async () => {
    const server = route();
    // A caller holding the history that never takes a change.
    const { result, rerender } = renderChat({
      adapter: textAdapter({ fetch: server.fetch }),
      messages: [],
    });
    act(() => {
      void result.current.send('Hi');
    });
    await waitFor(() => expect(server.fetch).toHaveBeenCalled());
    // A new history from the caller, still without the reply: a reply not
    // taken yet streams on.
    rerender({ messages: [] });
    expect(server.requests[0].signal.aborted).toBe(false);
    act(() => result.current.stop());
    expect(server.requests[0].signal.aborted).toBe(true);
    expect(result.current.status).toBe('idle');
  });

  it("keeps what generateId changed on a reply as its tool's output goes in", async () => {
    const requests: ChatMessage[][] = [];
    let n = 0;
    let pin = () => {};
    let armed = false;
    const { result, latest } = renderChat({
      adapter: scriptedAdapter({
        delay: 0,
        reply: ({ messages }) => {
          requests.push(messages);
          return requests.length === 1
            ? [
                {
                  type: 'tool-input-available',
                  toolCallId: 'c1',
                  toolName: 'lookup',
                  input: {},
                },
                { type: 'finish' },
              ]
            : 'Found it.';
        },
      }),
      tools: { lookup: { needsApproval: false } },
      generateId: () => {
        if (armed) {
          armed = false;
          pin();
        }
        return `g${++n}`;
      },
    });
    await act(() => result.current.send('Find it'));
    const reply = latest()[1];
    expect(reply.status).toBe('awaiting-action');
    // The step's id is made as the output goes in, and the app marks the
    // reply then, without settling it.
    pin = () =>
      result.current.setMessages(messages =>
        messages.map(message =>
          message.id === reply.id
            ? { ...message, metadata: { pinned: true } }
            : message
        )
      );
    armed = true;
    await act(async () => {
      result.current.addToolOutput('c1', { output: 'here' });
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].find(m => m.id === reply.id)).toMatchObject({
      metadata: { pinned: true },
    });
    await waitFor(() =>
      expect(latest().find(m => m.id === reply.id)?.status).toBe('done')
    );
    expect(latest().find(m => m.id === reply.id)?.metadata).toEqual({
      pinned: true,
    });
  });

  it.each([
    ['answers the call itself', 'answer'],
    ['adds another call to wait on', 'add'],
  ] as const)(
    'records the output only where it still fits when generateId %s',
    async (_label, how) => {
      const requests: ChatMessage[][] = [];
      let n = 0;
      let change = () => {};
      let armed = false;
      const { result, latest } = renderChat({
        adapter: scriptedAdapter({
          delay: 0,
          reply: ({ messages }) => {
            requests.push(messages);
            return [
              {
                type: 'tool-input-available',
                toolCallId: 'c1',
                toolName: 'lookup',
                input: {},
              },
              { type: 'finish' },
            ];
          },
        }),
        tools: { lookup: { needsApproval: false } },
        generateId: () => {
          if (armed) {
            armed = false;
            change();
          }
          return `g${++n}`;
        },
      });
      await act(() => result.current.send('Find it'));
      const reply = latest()[1];
      change = () =>
        result.current.setMessages(messages =>
          messages.map(message =>
            message.id !== reply.id
              ? message
              : how === 'answer'
                ? {
                    ...message,
                    parts: message.parts.map(part =>
                      part.type === 'tool-call'
                        ? {
                            ...part,
                            state: 'output-available' as const,
                            output: 'theirs',
                          }
                        : part
                    ),
                  }
                : {
                    ...message,
                    parts: [
                      ...message.parts,
                      {
                        id: 'c2-part',
                        type: 'tool-call' as const,
                        toolCallId: 'c2',
                        toolName: 'lookup',
                        state: 'input-available' as const,
                        inputText: '{}',
                        input: {},
                      },
                    ],
                  }
          )
        );
      armed = true;
      act(() => result.current.addToolOutput('c1', { output: 'mine' }));
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      const now = latest().find(m => m.id === reply.id)!;
      const call = (id: string) =>
        now.parts.find(
          (part): part is ChatToolCallPart =>
            part.type === 'tool-call' && part.toolCallId === id
        );
      expect(requests).toHaveLength(1);
      expect(now.status).toBe('awaiting-action');
      if (how === 'answer') {
        // The app answered it first: its answer stands.
        expect(call('c1')?.output).toBe('theirs');
      } else {
        // The output goes in, and the reply waits on the call the app added.
        expect(call('c1')?.output).toBe('mine');
        expect(call('c2')?.state).toBe('input-available');
      }
    }
  );

  it('applies no history from a function whose second run stops the chat', async () => {
    const { result, latest } = renderChat({
      adapter: textAdapter({ fetch: answering('Hello') }),
    });
    await act(() => result.current.send('Hi'));
    let runs = 0;
    act(() =>
      result.current.setMessages(messages => {
        runs++;
        // The first run changes the history; the second stops the chat.
        if (runs === 1) result.current.setMessages(messages.slice(0, 1));
        else result.current.stop();
        return [];
      })
    );
    expect(runs).toBe(2);
    expect(latest().map(m => m.role)).toEqual(['user']);
  });

  it('keeps the status of the reply in flight when another one reaches maxSteps', async () => {
    let held: ReturnType<typeof manualBody> | undefined;
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      if (fetch.mock.calls.length === 1) {
        return createScriptedResponse(anthropicTool, { signal: init.signal });
      }
      held = manualBody();
      return held.response;
    });
    let finishA = (_output: string) => {};
    const { result, latest } = renderChat({
      adapter: anthropicAdapter({ fetch }),
      maxSteps: 0,
      tools: {
        // A's tool, which runs in the browser with no decision.
        get_weather: {
          needsApproval: false,
          execute: () =>
            new Promise<string>(resolve => {
              finishA = resolve;
            }),
        },
        // B's, whose output the app gives.
        lookup: { needsApproval: false },
      },
    });
    await act(() => result.current.send('Weather?'));
    await act(async () => {
      await Promise.resolve();
    });
    const replyA = latest()[1].id;
    act(() =>
      result.current.setMessages(messages => [
        ...messages,
        {
          id: 'B',
          role: 'assistant',
          status: 'awaiting-action',
          parentId: messages[0].id,
          parts: [
            {
              id: 'b',
              type: 'tool-call',
              toolCallId: 'call-B',
              toolName: 'lookup',
              state: 'input-available',
              inputText: '{}',
              input: {},
            },
          ],
        },
      ])
    );
    // B goes on: the user gave its output.
    act(() => result.current.addToolOutput('call-B', { output: 1 }, 'B'));
    await waitFor(() => expect(held).toBeDefined());
    expect(result.current.status).toBe('submitted');
    // A's tool ends, and A stops at maxSteps, while B still waits for its
    // first byte.
    await act(async () => finishA('sunny'));
    expect(latest().find(m => m.id === replyA)?.status).toBe('done');
    expect(result.current.status).toBe('submitted');
  });

  it('keeps the status of a reply streaming when a decision starts a tool for another', async () => {
    const server = route();
    const { result } = renderChat({
      adapter: anthropicAdapter({ fetch: server.fetch }),
      tools: { get_weather: { execute: () => new Promise(() => {}) } },
    });
    act(() => {
      void result.current.send('Hi');
    });
    await waitFor(() => expect(server.fetch).toHaveBeenCalled());
    await act(async () =>
      server
        .last()
        .push(
          anthropicText.slice(0, anthropicText.indexOf('event: message_delta'))
        )
    );
    await waitFor(() => expect(result.current.status).toBe('streaming'));
    // A reply waiting on a decision, restored beside the one streaming.
    act(() =>
      result.current.setMessages(messages => [
        ...messages,
        {
          id: 'A',
          role: 'assistant',
          status: 'awaiting-action',
          parentId: null,
          parts: [
            {
              id: 'a',
              type: 'tool-call',
              toolCallId: 'call-A',
              toolName: 'get_weather',
              state: 'awaiting-approval',
              inputText: '{}',
              input: {},
              approval: { id: 'ap' },
            },
          ],
        },
      ])
    );
    act(() => result.current.respond('call-A', { approved: true }, 'A'));
    expect(result.current.status).toBe('streaming');
  });

  it.each([
    ['a parser', 'parse'],
    ['an upload', 'upload'],
  ] as const)(
    "reports an AbortError of %s's own as a failure, not a stop",
    async (_label, where) => {
      const own = new DOMException('Its own reason.', 'AbortError');
      const onError = vi.fn();
      const { result } = renderChat({
        adapter:
          where === 'parse'
            ? sseAdapter({
                fetch: answering('data: one\n\n'),
                parse: () => {
                  throw own;
                },
              })
            : takesFiles(textAdapter({ fetch: answering('Hi') })),
        upload: () => Promise.reject(own),
        onError,
      });
      await act(() =>
        result.current.send(
          where === 'parse'
            ? 'Hi'
            : {
                text: 'Look',
                files: [new File(['x'], 'a.png', { type: 'image/png' })],
              }
        )
      );
      expect(result.current.status).toBe('error');
      expect(result.current.error?.code).toBe(
        where === 'parse' ? 'unexpected' : 'upload-failed'
      );
      expect(onError).toHaveBeenCalledTimes(1);
      if (where === 'parse') {
        expect(result.current.messages[1].status).toBe('error');
      }
    }
  );
});

describe("the app's code, wherever the engine runs it", () => {
  /** A history change the app makes at a site, which may keep the epoch. */
  interface Mutation {
    name: string;
    mutate: (list: ChatMessage[], random: () => number) => ChatMessage[];
    /**
     * Whether `onMessagesChange` throws on the commit of a turn the change
     * ended, if one comes: the error reaches the action that ran the turn.
     */
    throws?: boolean;
  }
  /**
   * Starts a turn, stops the chat, replaces the history, changes it without
   * settling anything (so the epoch stays), drops the questions and keeps
   * every reply, throws, or makes a history change of its own.
   */
  type Single =
    'send' | 'stop' | 'clear' | 'touch' | 'orphan' | 'throw' | Mutation;
  /**
   * One misbehavior on the site's first call and another on its next, for
   * a site the engine calls more than once in a step.
   */
  interface TwoStep {
    name: string;
    steps: [Single, Single];
  }
  type How = Single | TwoStep;
  interface Watched {
    signal: AbortSignal;
    done: boolean;
    upload?: boolean;
    tool?: boolean;
    /** For a tool, the call it runs for: its reply's id and its own. */
    call?: string;
  }
  interface Ctx {
    chat: () => UseChatResult;
    /** Makes the site's next run misbehave. */
    arm: () => void;
    /** The misbehaviour, for a site the drive runs itself. */
    hit: () => void;
    /** Records a signal, which a final stop must leave aborted or done. */
    watch: (signal: AbortSignal, kind?: 'upload' | 'tool') => Watched;
    /** Records a call of the app's code, which a stop must be the last of. */
    called: (name: string) => void;
    /** Runs an action, keeping what it throws or rejects with. */
    run: (action: () => unknown) => Promise<void>;
    /** The body of the `n`th request held open. */
    open: (n: number) => ReturnType<typeof manualBody>;
    /** Runs the frames waiting, and lets promises settle. */
    settle: () => Promise<void>;
    /** The route's fetch, for a site with an adapter of its own. */
    fetch: (url: string, init: RequestInit) => Promise<Response>;
    /** The whole history, as `onMessagesChange` last had it. */
    history: () => ChatMessage[];
  }
  interface Site {
    name: string;
    /** The route's answer to each request: a body, or `null` to hold it. */
    bodies: (string | null)[];
    options?: (hit: () => void, ctx: Ctx) => Partial<UseChatOptions>;
    /** When the site is `generateId` or `onMessagesChange`. */
    hook?: 'generateId' | 'onMessagesChange';
    /** The route's own code runs the site: in its fetch, or its signal. */
    fetch?: 'call' | 'abort';
    drive: (ctx: Ctx) => Promise<void>;
    /** An abort listener's throw never reaches the engine: `abort()` doesn't throw. */
    hows?: How[];
    /**
     * Calls of the site's hook to let through once armed, before the one
     * that misbehaves.
     */
    skip?: number;
    /**
     * Where a throw ends up: at the caller of the action that ran the site
     * (the default), or handled by the engine, leaving what `thrown` checks.
     */
    thrown?: 'caller' | ((ctx: Ctx) => void);
  }

  const failed = (code: string) => (ctx: Ctx) => {
    // The reply, wherever a change to the history left it.
    expect(
      ctx
        .history()
        .some(
          message =>
            message.role === 'assistant' &&
            message.status === 'error' &&
            message.error?.code === code
        )
    ).toBe(true);
    expect(ctx.chat().status).toBe('error');
  };

  /** A fixture cut before its end, and the rest. */
  const cut = (fixture: string) => {
    const at = fixture.indexOf('event: message_delta');
    return [fixture.slice(0, at), fixture.slice(at)] as const;
  };
  const file = () => new File(['x'], 'a.png', { type: 'image/png' });
  const stored = { url: 'https://x.test/a.png', mediaType: 'image/png' };
  const waitsForOutput = {
    tools: { get_weather: { needsApproval: false } },
  } satisfies Partial<UseChatOptions>;
  /**
   * A greeting the app opens with, waiting on a call: a reply with no
   * question before it, which goes on once the call is answered.
   */
  const greeting = (
    state: 'input-available' | 'awaiting-approval'
  ): ChatMessage[] => [
    {
      id: 'greeting',
      role: 'assistant',
      status: 'awaiting-action',
      parts: [
        { id: 'g-text', type: 'text', text: 'Hello there', state: 'done' },
        {
          id: 'g-call',
          type: 'tool-call',
          toolCallId: 'toolu_g',
          toolName: 'get_weather',
          state,
          inputText: '{}',
          input: {},
          ...(state === 'awaiting-approval'
            ? { approval: { id: 'g-ap' } }
            : {}),
        },
      ],
    },
  ];
  /** A question and a reply to it waiting on a call. */
  const waitingOn = (
    question: string,
    reply: string,
    call: string,
    extra: Partial<ChatMessage> = {},
    state: 'input-available' | 'awaiting-approval' = 'input-available'
  ): ChatMessage[] => [
    said(question, 'user', extra),
    {
      id: reply,
      role: 'assistant',
      status: 'awaiting-action',
      parentId: question,
      parts: [
        {
          id: `${reply}-call`,
          type: 'tool-call',
          toolCallId: call,
          toolName: 'get_weather',
          state,
          inputText: '{}',
          input: {},
          ...(state === 'awaiting-approval'
            ? { approval: { id: `${call}-approval` } }
            : {}),
        },
      ],
    },
  ];
  /** The greeting, once it went on: its call answered, and done. */
  const greeted = (state: string) => (ctx: Ctx) => {
    const [message] = ctx.history();
    expect(message.parts.find(part => part.type === 'tool-call')).toMatchObject(
      { state }
    );
    expect(message.status).toBe('done');
  };

  /**
   * The rows whose reply also gets a call that still waits. A row whose
   * site is the reply going on never gets there while another call waits,
   * so it has none.
   */
  const SIBLING_ROWS = [
    "generateId, for an approval's id",
    "onMessagesChange, for a tool's output",
    'onMessagesChange, for a decision that starts a tool',
    "onMessagesChange, for a greeting's tool output",
    'needsApproval',
    "a tool's execute",
    "a greeting's tool's execute",
    "a tool's abort listener",
  ];
  const sites: Site[] = [
    {
      name: "generateId, for a send's ids",
      hook: 'generateId',
      bodies: [anthropicText],
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: "generateId, for a regenerated reply's id",
      hook: 'generateId',
      bodies: [anthropicText, anthropicText],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => ctx.chat().regenerate());
      },
    },
    {
      name: "generateId, for an edit's ids",
      hook: 'generateId',
      bodies: [anthropicText, anthropicText],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        await ctx.settle();
        ctx.arm();
        const [question] = ctx.chat().messages;
        await ctx.run(() => ctx.chat().edit(question.id, 'Hello'));
      },
    },
    {
      name: "generateId, for a streamed part's id",
      hook: 'generateId',
      thrown: failed('unexpected'),
      bodies: [null],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        ctx.arm();
        await ctx.run(() => ctx.open(0).push(cut(anthropicText)[0]));
      },
    },
    {
      name: "generateId, for an approval's id",
      hook: 'generateId',
      thrown: failed('unexpected'),
      bodies: [null],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.run(() => ctx.open(0).push(cut(anthropicTool)[0]));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => {
          ctx.open(0).push(cut(anthropicTool)[1]);
          ctx.open(0).close();
        });
      },
    },
    {
      name: "generateId, for a reply going on with its tool's output",
      hook: 'generateId',
      bodies: [anthropicTool],
      options: () => waitsForOutput,
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_01', { output: 'sunny' })
        );
      },
    },
    {
      name: "generateId, for an uploaded file's id",
      hook: 'generateId',
      // The send's own ids, then the first file's.
      skip: 3,
      bodies: [anthropicText],
      options: (_hit, ctx) => ({
        upload: (_file, { signal }) => {
          ctx.called('upload');
          ctx.watch(signal, 'upload').done = true;
          return Promise.resolve(stored);
        },
      }),
      drive: async ctx => {
        ctx.arm();
        // Two files: none is stored once an id stops the chat.
        await ctx.run(() =>
          ctx.chat().send({ text: 'Look', files: [file(), file()] })
        );
      },
    },
    {
      name: 'onMessagesChange, as a turn starts',
      hook: 'onMessagesChange',
      bodies: [anthropicText],
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: 'onMessagesChange, for a frame of the stream',
      hook: 'onMessagesChange',
      bodies: [null],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        ctx.arm();
        await ctx.run(() => ctx.open(0).push(cut(anthropicText)[0]));
      },
    },
    {
      name: 'onMessagesChange, as a reply ends',
      hook: 'onMessagesChange',
      bodies: [null],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        await ctx.run(() => ctx.open(0).push(cut(anthropicText)[0]));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => {
          ctx.open(0).push(cut(anthropicText)[1]);
          ctx.open(0).close();
        });
      },
    },
    {
      name: 'onMessagesChange, as the chat stops',
      hook: 'onMessagesChange',
      bodies: [null],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        await ctx.run(() => ctx.open(0).push(cut(anthropicText)[0]));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => ctx.chat().stop());
      },
    },
    {
      name: "onMessagesChange, for a tool's output",
      hook: 'onMessagesChange',
      bodies: [anthropicTool],
      options: () => waitsForOutput,
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_01', { output: 'sunny' })
        );
      },
    },
    {
      name: 'onMessagesChange, as a reply goes on',
      hook: 'onMessagesChange',
      // The commit of the tool's output, then the reply's own.
      skip: 1,
      bodies: [anthropicTool, anthropicText],
      options: () => waitsForOutput,
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_01', { output: 'sunny' })
        );
      },
    },
    {
      name: 'onMessagesChange, as a reply going on stops another',
      hook: 'onMessagesChange',
      // The commit of the tool's output, then the stop's.
      skip: 1,
      bodies: [null, anthropicText],
      options: () => ({
        ...waitsForOutput,
        defaultMessages: [
          ...waitingOn('q1', 'a1', 'call_1'),
          ...waitingOn('q2', 'a2', 'call_2', { parentId: null }),
        ],
      }),
      drive: async ctx => {
        // One reply streams, held open, while the other's call is answered.
        await ctx.run(() =>
          ctx.chat().addToolOutput('call_2', { output: 'sunny' }, 'a2')
        );
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('call_1', { output: 'rainy' }, 'a1')
        );
      },
    },
    {
      name: "onFinish, while another reply's tool runs",
      // The reply that ends went on from a tool's output, work the engine
      // started with no caller, so a throw there is left unhandled.
      hows: ['send', 'stop', 'clear', 'touch', 'orphan'],
      bodies: [anthropicText],
      options: (hit, ctx) => ({
        defaultMessages: [
          ...waitingOn('q1', 'a1', 'call_1', {}, 'awaiting-approval'),
          ...waitingOn('q2', 'a2', 'call_2', { parentId: null }),
        ],
        tools: {
          get_weather: {
            execute: (_input, { signal }) => {
              ctx.called('execute');
              return new Promise(() => {
                ctx.watch(signal, 'tool');
              });
            },
          },
        },
        onFinish: () => {
          ctx.called('onFinish');
          hit();
        },
      }),
      drive: async ctx => {
        // One reply's tool runs, held open, while the other goes on and
        // ends.
        await ctx.run(() =>
          ctx.chat().respond('call_1', { approved: true }, 'a1')
        );
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('call_2', { output: 'sunny' }, 'a2')
        );
      },
    },
    {
      name: 'generateId, for an output that replaces a running tool',
      hook: 'generateId',
      bodies: [anthropicTool, anthropicText],
      options: (_hit, ctx) => ({
        tools: {
          get_weather: {
            needsApproval: false,
            execute: (_input, { signal }) => {
              ctx.called('execute');
              return new Promise(() => {
                ctx.watch(signal, 'tool');
              });
            },
          },
        },
      }),
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_01', { output: 'sunny' })
        );
      },
    },
    {
      name: 'onMessagesChange, as a turn regenerating a reply to a reply starts',
      hook: 'onMessagesChange',
      bodies: [anthropicText],
      options: () => ({
        // A reply whose parent is another reply, not its question.
        defaultMessages: [
          said('q', 'user'),
          said('a', 'assistant'),
          said('r', 'assistant'),
        ],
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().regenerate('r'));
      },
    },
    {
      name: "the adapter's buildRequest",
      thrown: failed('unexpected'),
      bodies: [anthropicText],
      options: (hit, ctx) => {
        const base = anthropicAdapter({ fetch: ctx.fetch });
        return {
          adapter: {
            ...base,
            buildRequest: context => {
              ctx.called('buildRequest');
              hit();
              return base.buildRequest(context);
            },
          },
        };
      },
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: "the adapter's createParser",
      thrown: failed('unexpected'),
      bodies: [anthropicText],
      options: (hit, ctx) => {
        const base = anthropicAdapter({ fetch: ctx.fetch });
        return {
          adapter: {
            ...base,
            createParser: () => {
              ctx.called('createParser');
              hit();
              return base.createParser();
            },
          },
        };
      },
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: "the adapter's parser, at the end of the body",
      thrown: failed('unexpected'),
      // A body with no `[DONE]`, so the parser's end says it ended.
      bodies: ['data: Hello\n\n'],
      options: (hit, ctx) => {
        const base = sseAdapter({ fetch: ctx.fetch });
        return {
          adapter: {
            ...base,
            createParser: () => {
              const parser = base.createParser();
              return Object.assign((event: ChatStreamEvent) => parser(event), {
                end: () => {
                  ctx.called('end');
                  hit();
                  return parser.end?.() ?? [];
                },
              });
            },
          },
        };
      },
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: "generateId, for a greeting going on with its tool's output",
      hook: 'generateId',
      bodies: [anthropicText],
      options: () => ({
        ...waitsForOutput,
        defaultMessages: greeting('input-available'),
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_g', { output: 'sunny' })
        );
      },
    },
    {
      name: "onMessagesChange, for a greeting's tool output",
      hook: 'onMessagesChange',
      bodies: [anthropicText],
      options: () => ({
        ...waitsForOutput,
        defaultMessages: greeting('input-available'),
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_g', { output: 'sunny' })
        );
      },
    },
    {
      name: 'onMessagesChange, as a greeting goes on',
      hook: 'onMessagesChange',
      skip: 1,
      bodies: [anthropicText],
      options: () => ({
        ...waitsForOutput,
        defaultMessages: greeting('input-available'),
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().addToolOutput('toolu_g', { output: 'sunny' })
        );
      },
    },
    {
      name: "a greeting's tool's execute",
      // A tool that throws fails its call, and the greeting goes on with
      // that.
      thrown: greeted('output-error'),
      bodies: [anthropicText],
      options: (hit, ctx) => ({
        defaultMessages: greeting('awaiting-approval'),
        tools: {
          get_weather: {
            execute: async (_input, { signal }) => {
              ctx.called('execute');
              const watched = ctx.watch(signal, 'tool');
              watched.done = true;
              hit();
              return 'sunny';
            },
          },
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().respond('toolu_g', { approved: true }));
      },
    },
    {
      name: 'onMessagesChange, for a decision that starts a tool',
      hook: 'onMessagesChange',
      bodies: [anthropicTool],
      options: (_hit, ctx) => ({
        tools: {
          get_weather: {
            execute: (_input, { signal }) => {
              ctx.called('execute');
              return new Promise(() => {
                ctx.watch(signal, 'tool');
              });
            },
          },
        },
      }),
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => ctx.chat().respond('toolu_01', { approved: true }));
      },
    },
    {
      name: 'onMessagesChange, for setMessages',
      hook: 'onMessagesChange',
      bodies: [anthropicText],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => ctx.chat().setMessages(list => list.slice(0, 1)));
      },
    },
    {
      name: 'onFinish',
      bodies: [anthropicText],
      options: (hit, ctx) => ({
        onFinish: () => {
          ctx.called('onFinish');
          hit();
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: 'onError',
      bodies: [anthropicError],
      options: (hit, ctx) => ({
        onError: () => {
          ctx.called('onError');
          hit();
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: 'needsApproval',
      // A check that throws can't clear a call: it waits for a decision.
      thrown: ctx => {
        expect(callOf({ current: ctx.chat() }).state).toBe('awaiting-approval');
        expect(ctx.chat().status).toBe('awaiting-action');
      },
      bodies: [anthropicTool],
      options: (hit, ctx) => ({
        tools: {
          get_weather: {
            needsApproval: () => {
              ctx.called('needsApproval');
              hit();
              return true;
            },
          },
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Weather?'));
      },
    },
    {
      name: 'body',
      thrown: failed('unexpected'),
      bodies: [anthropicText],
      options: (hit, ctx) => ({
        body: () => {
          ctx.called('body');
          hit();
          return {};
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: 'upload',
      thrown: ctx => {
        expect(ctx.chat().status).toBe('error');
        expect(ctx.chat().error?.code).toBe('upload-failed');
      },
      bodies: [anthropicText],
      options: (hit, ctx) => ({
        upload: (_file, { signal }) => {
          ctx.called('upload');
          const watched = ctx.watch(signal, 'upload');
          try {
            hit();
          } finally {
            watched.done = true;
          }
          return Promise.resolve(stored);
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send({ text: 'Look', files: [file()] }));
      },
    },
    {
      name: "a tool's execute",
      // A tool that throws fails its call, and the reply goes on with that.
      thrown: ctx => {
        const call = ctx
          .history()
          .flatMap(message => message.parts)
          .find(part => part.type === 'tool-call');
        expect(call).toMatchObject({
          state: 'output-error',
          errorText: 'The app failed.',
        });
        expect(ctx.history()[1].status).toBe('done');
      },
      bodies: [anthropicTool, anthropicText],
      options: (hit, ctx) => ({
        tools: {
          get_weather: {
            needsApproval: false,
            execute: async (_input, { signal }) => {
              ctx.called('execute');
              const watched = ctx.watch(signal, 'tool');
              watched.done = true;
              hit();
              return 'sunny';
            },
          },
        },
      }),
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Weather?'));
      },
    },
    {
      name: "the route's fetch",
      fetch: 'call',
      thrown: failed('network'),
      options: (_hit, ctx) => {
        // The parser made for its answer is the app's code too, so none is
        // made once the fetch stopped the chat.
        const base = anthropicAdapter({ fetch: ctx.fetch });
        return {
          maxRetries: 0,
          adapter: {
            ...base,
            createParser: () => {
              ctx.called('createParser');
              return base.createParser();
            },
          },
        };
      },
      bodies: [anthropicText],
      drive: async ctx => {
        ctx.arm();
        await ctx.run(() => ctx.chat().send('Hi'));
      },
    },
    {
      name: "the adapter's parser",
      thrown: failed('unexpected'),
      bodies: [null],
      options: (hit, ctx) => ({
        adapter: sseAdapter({
          fetch: ctx.fetch,
          // Nothing for any event, so a stop it makes is the only thing
          // that ends the reading early.
          parse: () => {
            ctx.called('parse');
            hit();
            return null;
          },
        }),
      }),
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        ctx.arm();
        // Two events in one chunk: none is parsed once one stops the chat.
        await ctx.run(() => {
          ctx.open(0).push('data: one\n\ndata: two\n\n');
          ctx.open(0).close();
        });
      },
    },
    {
      name: "a request's abort listener",
      fetch: 'abort',
      bodies: [null],
      hows: ['send', 'stop', 'clear', 'touch', 'orphan'],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        ctx.arm();
        await ctx.run(() => ctx.chat().stop());
      },
    },
    {
      name: "a tool's abort listener",
      bodies: [anthropicTool],
      hows: ['send', 'stop', 'clear', 'touch', 'orphan'],
      options: (hit, ctx) => ({
        tools: {
          get_weather: {
            needsApproval: false,
            execute: (_input, { signal }) => {
              ctx.called('execute');
              return new Promise(() => {
                ctx.watch(signal, 'tool');
                signal.addEventListener('abort', hit);
              });
            },
          },
        },
      }),
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Weather?'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() => ctx.chat().stop());
      },
    },
    {
      name: "an upload's abort listener",
      bodies: [anthropicText],
      hows: ['send', 'stop', 'clear', 'touch', 'orphan'],
      options: (hit, ctx) => ({
        upload: (_file, { signal }) => {
          ctx.called('upload');
          ctx.watch(signal, 'upload');
          signal.addEventListener('abort', hit);
          return new Promise(() => {});
        },
      }),
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send({ text: 'Look', files: [file()] }));
        ctx.arm();
        await ctx.run(() => ctx.chat().stop());
      },
    },
    {
      name: "setMessages's function",
      bodies: [anthropicText],
      drive: async ctx => {
        await ctx.run(() => ctx.chat().send('Hi'));
        await ctx.settle();
        ctx.arm();
        await ctx.run(() =>
          ctx.chat().setMessages(list => {
            ctx.hit();
            return list.slice(0, 1);
          })
        );
      },
    },
  ];

  /** A reply's second call, to a tool the chat doesn't have: it waits. */
  const withWaitingSibling = (message: ChatMessage): ChatMessage =>
    message.status === 'awaiting-action'
      ? {
          ...message,
          parts: [
            ...message.parts,
            {
              id: `${message.id}-sibling`,
              type: 'tool-call',
              toolCallId: `${message.id}-sibling`,
              toolName: 'get_time',
              state: 'awaiting-approval',
              inputText: '{}',
              input: {},
              approval: { id: `${message.id}-sibling-approval` },
            },
          ],
        }
      : message;
  /**
   * Each tool row again, its reply holding a second call that still waits
   * on the user, so every misbehavior and change meets a reply that waits
   * on something besides the call the row works on.
   */
  sites.push(
    ...sites
      .filter(site => SIBLING_ROWS.includes(site.name))
      .map((site): Site => ({
        ...site,
        name: `${site.name}, beside a call that still waits`,
        bodies: site.bodies.map(body =>
          body === anthropicTool ? anthropicTwoTools : body
        ),
        // A tool that throws fails its call, and its reply waits on the
        // other one.
        thrown: site.name.endsWith('execute')
          ? ctx => {
              const reply = ctx
                .history()
                .find(message =>
                  message.parts.some(
                    part =>
                      part.type === 'tool-call' &&
                      part.errorText === 'The app failed.'
                  )
                );
              expect(reply?.status).toBe('awaiting-action');
            }
          : site.thrown,
        options: (hit, ctx) => {
          const own = site.options?.(hit, ctx) ?? {};
          return own.defaultMessages
            ? {
                ...own,
                defaultMessages: own.defaultMessages.map(withWaitingSibling),
              }
            : own;
        },
      }))
  );

  const cases = sites.flatMap(site =>
    (
      site.hows ??
      (['send', 'stop', 'clear', 'touch', 'orphan', 'throw'] as How[])
    ).map(how => [site.name, how as string, site] as const)
  );

  it.each(cases)('%s, %s', (_name, how, site) => runCase(site, how as How));

  /**
   * A seeded random source, so a run is the same every time.
   * Mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
   * under CC0 1.0:
   * https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
   */
  const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const nameOf = (how: How) => (typeof how === 'object' ? how.name : how);
  const settledStatus = (status: string) =>
    status === 'done' || status === 'error' || status === 'aborted';
  const inFlight = (message: ChatMessage) =>
    message.status === 'pending' || message.status === 'streaming';
  const waitingState = (state: string) =>
    state === 'input-available' ||
    state === 'awaiting-approval' ||
    state === 'running';

  const mutations: Mutation[] = [
    {
      name: 'drop the questions',
      mutate: list => list.filter(message => message.role !== 'user'),
    },
    {
      name: 'drop the other replies',
      mutate: list => {
        const last = [...list]
          .reverse()
          .find(message => message.role === 'assistant');
        return list.filter(
          message => message.role !== 'assistant' || message === last
        );
      },
    },
    {
      name: 'drop the parent of the reply in flight',
      mutate: list => {
        const flying = list.find(inFlight);
        if (!flying) return list;
        const parent = parentsOf(list).get(flying.id);
        return list.filter(message => message.id !== parent);
      },
    },
    {
      name: 'move the reply in flight up to its question',
      mutate: list => {
        // What lay between them goes, and the reply hangs from the
        // question itself.
        const flying = list.find(inFlight);
        if (!flying) return list;
        const parents = parentsOf(list);
        const between: string[] = [];
        let at = parents.get(flying.id);
        for (let n = 0; n < list.length && typeof at === 'string'; n++) {
          const message = list.find(entry => entry.id === at)!;
          if (message.role === 'user') {
            const question = message.id;
            return list
              .filter(entry => !between.includes(entry.id))
              .map(entry =>
                entry === flying ? { ...entry, parentId: question } : entry
              );
          }
          between.push(message.id);
          at = parents.get(message.id);
        }
        return list;
      },
    },
    {
      name: 'drop a call a reply waits on',
      mutate: (list, random) => {
        const waiting = list.filter(
          message => message.status === 'awaiting-action'
        );
        if (!waiting.length) return list;
        const reply = waiting[Math.floor(random() * waiting.length)];
        const calls = reply.parts.filter(
          part => part.type === 'tool-call' && waitingState(part.state)
        );
        if (!calls.length) return list;
        const call = calls[Math.floor(random() * calls.length)];
        return list.map(message =>
          message === reply
            ? { ...message, parts: message.parts.filter(part => part !== call) }
            : message
        );
      },
    },
    {
      name: 'reorder',
      mutate: (list, random) => {
        if (list.length < 2) return list;
        const at = Math.floor(random() * list.length);
        return [...list.slice(0, at), ...list.slice(at + 1), list[at]];
      },
    },
    {
      name: 'add unrelated messages',
      mutate: list => [
        ...list,
        said('x-q', 'user', { parentId: null }),
        said('x-a', 'assistant', { parentId: 'x-q' }),
      ],
    },
    {
      name: 'edit settled messages',
      mutate: list =>
        list.map(message =>
          settledStatus(message.status)
            ? {
                ...message,
                parts: message.parts.map(part =>
                  part.type === 'text'
                    ? { ...part, text: `${part.text} (edited)` }
                    : part
                ),
              }
            : message
        ),
    },
    {
      name: 'touch metadata',
      mutate: list =>
        list.map(message => ({ ...message, metadata: { touched: true } })),
    },
  ];
  /** Each mutation, and each pair of them made at once. */
  const combinations: Mutation[] = [
    ...mutations,
    ...mutations.flatMap((first, i) =>
      mutations.slice(i + 1).map(second => ({
        name: `${first.name}, then ${second.name}`,
        mutate: (list: ChatMessage[], random: () => number) =>
          second.mutate(first.mutate(list, random), random),
      }))
    ),
  ];

  /**
   * Each mutation again, with `onMessagesChange` throwing on the commit
   * that ends a turn it took the question from.
   */
  const crossed: Mutation[] = mutations.map(mutation => ({
    ...mutation,
    name: `${mutation.name}, then the commit ending the turn throws`,
    throws: true,
  }));

  /**
   * Two misbehaviors, one on a site's first call and another on its next,
   * for each ordered pair of different ones: a site the engine calls more
   * than once in a step must check after each call, the last one too.
   */
  const moveOff: Mutation = {
    // In a thread linked by order, each reply then hangs off something
    // other than its question.
    name: 'move the questions after the replies',
    mutate: list => [
      ...list.filter(message => message.role !== 'user'),
      ...list.filter(message => message.role === 'user'),
    ],
  };
  const twoSteps: TwoStep[] = (
    ['touch', 'orphan', moveOff, 'stop', 'throw'] as Single[]
  ).flatMap((first, _, all) =>
    all
      .filter(second => second !== first)
      .map(second => ({
        name: `${nameOf(first)} on one call, then ${nameOf(second)} on the next`,
        steps: [first, second] as [Single, Single],
      }))
  );

  describe('under history changes that may keep the epoch', () => {
    it.each(sites.map(site => [site.name, site] as const))(
      '%s',
      async (_name, site) => {
        // A site that never throws, or whose throw has no caller, leaves the
        // throw out of its two steps as its row does.
        const allowed = (step: Single) =>
          typeof step === 'object' || (site.hows ?? [step]).includes(step);
        for (const [n, mutation] of [
          ...combinations,
          ...crossed,
          ...twoSteps.filter(two => two.steps.every(allowed)),
        ].entries()) {
          try {
            await runCase(site, mutation, 2478 + n);
          } catch (error) {
            // Named for the change that broke it, with the check's own line.
            (error as Error).message =
              `${mutation.name}: ${(error as Error).message}`;
            throw error;
          }
        }
      },
      60_000
    );
  });

  async function runCase(site: Site, how: How, seed = 1) {
    const frames = new Map<number, FrameRequestCallback>();
    let frameId = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++frameId, callback);
      return frameId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    try {
      const watched: Watched[] = [];
      /** Each reply's newest request, and every request's history. */
      const writes = new Map<string, Watched>();
      const sent: { role: string; content: unknown }[][] = [];
      const calls: string[] = [];
      const errors: unknown[] = [];
      const held: ReturnType<typeof manualBody>[] = [];
      let history: ChatMessage[] = [];
      let armed = false;
      let fired = false;
      let stoppedAt = -1;
      let chat = (): UseChatResult => {
        throw new Error('Not rendered yet.');
      };
      const failure = new Error('The app failed.');
      // What a touch changed: every message there was, and its questions.
      let touched: string[] | undefined;
      let change: { before: ChatMessage[]; after: ChatMessage[] } | undefined;
      /** Requests that left out the question their reply answers. */
      const misses: string[] = [];
      /** Each reply `onFinish` got, and the history's copy then. */
      const finished: {
        message: ChatMessage;
        held: ChatMessage | undefined;
      }[] = [];
      /**
       * The question each reply answered as its turn began, by the history
       * the turn committed: `undefined` for one with none before it.
       */
      const asked = new Map<string, string | undefined>();
      let statuses = new Map<string, ChatMessage['status']>();
      const ending = new Error('The commit ending the turn failed.');
      let endingThrows = false;
      let endingThrown = false;
      let questions: string[] = [];
      let sentAtTouch = 0;
      const textOf = (message: ChatMessage) =>
        message.parts
          .map(part => (part.type === 'text' ? part.text : ''))
          .join('');
      const wireText = (content: unknown) =>
        typeof content === 'string'
          ? content
          : (content as { type: string; text?: string }[])
              .map(block => (block.type === 'text' ? block.text : ''))
              .join('');
      const open = (entry: Watched | undefined) =>
        !!entry && !entry.done && !entry.signal.aborted;
      /** Each call shown running, by its reply's id and its own. */
      const runningCalls = () =>
        history.flatMap(message =>
          message.parts.flatMap(part =>
            part.type === 'tool-call' &&
            part.state === 'running' &&
            !part.providerExecuted
              ? [`${message.id}:${part.toolCallId}`]
              : []
          )
        );
      /** The messages before `id` in `list`, nearest first. */
      const before = (list: ChatMessage[], id: string) => {
        const parents = parentsOf(list);
        const byId = new Map(list.map(message => [message.id, message]));
        const out: ChatMessage[] = [];
        let at = parents.get(id);
        for (let n = 0; n < list.length && typeof at === 'string'; n++) {
          const message = byId.get(at)!;
          out.push(message);
          at = parents.get(at);
        }
        return out;
      };
      const steps: Single[] =
        typeof how === 'object' && 'steps' in how ? how.steps : [how];
      let hits = 0;
      let threw = false;
      const hit = () => {
        if (!armed || hits >= steps.length) return;
        const step = steps[hits++];
        fired = true;
        // A later change is the one whose result the checks look for.
        change = undefined;
        if (step === 'throw') {
          threw = true;
          throw failure;
        }
        if (step === 'clear') {
          chat().setMessages([]);
          return;
        }
        if (step === 'orphan') {
          chat().setMessages(list =>
            list.filter(message => message.role !== 'user')
          );
          return;
        }
        if (typeof step === 'object') {
          const random = seeded(seed);
          chat().setMessages(list => {
            const after = step.mutate(list, random);
            change = { before: list, after };
            return after;
          });
          endingThrows = !!step.throws;
          return;
        }
        if (step === 'touch') {
          sentAtTouch = sent.length;
          chat().setMessages(list => {
            touched = list.map(message => message.id);
            questions = list
              .filter(message => message.role === 'user')
              .map(textOf);
            return list.map(message => ({
              ...message,
              metadata: { touched: true },
              parts:
                message.role === 'user'
                  ? [
                      ...message.parts,
                      {
                        id: `${message.id}-touch`,
                        type: 'text' as const,
                        text: ' touched',
                        state: 'done' as const,
                      },
                    ]
                  : message.parts,
            }));
          });
          return;
        }
        if (step === 'stop') {
          chat().stop();
          stoppedAt = calls.length;
          return;
        }
        chat()
          .send('Again')
          .catch(error => errors.push(error));
      };
      const ctx: Ctx = {
        chat: () => chat(),
        arm: () => {
          armed = true;
        },
        hit,
        watch: (signal, kind) => {
          const entry: Watched = {
            signal,
            done: false,
            upload: kind === 'upload',
            tool: kind === 'tool',
          };
          // A tool runs for the call the engine just marked running, the
          // first one no other live tool runs for.
          if (kind === 'tool') {
            const taken = new Set(
              watched
                .filter(other => other.tool && open(other))
                .map(other => other.call)
            );
            entry.call = runningCalls().find(call => !taken.has(call));
          }
          watched.push(entry);
          return entry;
        },
        called: name => {
          calls.push(name);
        },
        run: async action => {
          await act(async () => {
            try {
              const out = action();
              if (out instanceof Promise) {
                out.catch(error => errors.push(error));
              }
            } catch (error) {
              errors.push(error);
            }
            await Promise.resolve();
          });
          await ctx.settle();
        },
        open: n => held[n],
        fetch: (url, init) => fetch(url, init),
        history: () => history,
        settle: async () => {
          for (let i = 0; i < 6; i++) {
            await act(async () => {
              for (const [id, callback] of [...frames]) {
                frames.delete(id);
                try {
                  callback(0);
                } catch (error) {
                  errors.push(error);
                }
              }
              await new Promise(resolve => setTimeout(resolve, 0));
            });
          }
        },
      };
      const bodies = [...site.bodies];
      const fetch = vi.fn(async (_url: string, init: RequestInit) => {
        ctx.called('fetch');
        const entry = ctx.watch(init.signal!);
        const messages = JSON.parse(String(init.body)).messages as {
          role: string;
          content: unknown;
        }[];
        sent.push(messages);
        // The reply this request writes: the newest one waiting for it.
        const writing = [...history]
          .reverse()
          .find(message => message.status === 'pending');
        if (writing) writes.set(writing.id, entry);
        // It still answers the question it had as its turn began, which the
        // request holds as the history now has it. A reply with none, such
        // as a greeting the app added, goes on with itself in the request.
        const texts = (role: string) =>
          messages
            .filter(message => message.role === role)
            .map(message => wireText(message.content));
        if (!writing) misses.push('a request with no reply waiting for it');
        else if (asked.get(writing.id) === undefined) {
          const own = textOf(writing);
          if (own && !texts('assistant').some(text => text.includes(own)))
            misses.push(writing.id);
        } else {
          const question = before(history, writing.id).find(
            message => message.id === asked.get(writing.id)
          );
          if (
            !question ||
            !texts('user').some(text => text.includes(textOf(question)))
          )
            misses.push(writing.id);
        }
        if (site.fetch === 'call') {
          try {
            hit();
          } catch (error) {
            entry.done = true;
            throw error;
          }
        }
        if (site.fetch === 'abort') {
          init.signal!.addEventListener('abort', hit);
        }
        const body = bodies.shift();
        if (typeof body === 'string') {
          entry.done = true;
          return createScriptedResponse(body, { signal: init.signal });
        }
        // Held open until the test closes it, or the reader lets go.
        let controller!: ReadableStreamDefaultController<Uint8Array>;
        const stream = new ReadableStream<Uint8Array>({
          start(c) {
            controller = c;
          },
          cancel() {
            entry.done = true;
          },
        });
        held.push({
          response: new Response(stream),
          push: text => controller.enqueue(new TextEncoder().encode(text)),
          close: () => {
            entry.done = true;
            controller.close();
          },
          fail: () => controller.error(new TypeError('network')),
        });
        return held[held.length - 1].response;
      });
      let n = 0;
      let skips = site.skip ?? 0;
      const own = site.options?.(hit, ctx) ?? {};
      const { result } = renderHook(() =>
        useChat({
          adapter: takesFiles(anthropicAdapter({ fetch })),
          ...own,
          onFinish: message => {
            finished.push({
              message,
              held: history.find(entry => entry.id === message.id),
            });
            own.onFinish?.(message);
          },
          generateId: () => {
            calls.push('generateId');
            if (site.hook === 'generateId') {
              if (armed && skips > 0) skips--;
              else hit();
            }
            return `m${++n}`;
          },
          onMessagesChange: (messages: ChatMessage[]) => {
            // A turn begins where its reply first shows as pending, and
            // ends where one that was pending or streaming is stopped.
            let ended = false;
            for (const message of messages) {
              const was = statuses.get(message.id);
              if (message.status === 'pending' && was !== 'pending') {
                asked.set(
                  message.id,
                  before(messages, message.id).find(
                    entry => entry.role === 'user'
                  )?.id
                );
              }
              if (
                message.status === 'aborted' &&
                (was === 'pending' || was === 'streaming')
              ) {
                ended = true;
              }
            }
            statuses = new Map(
              messages.map(message => [message.id, message.status])
            );
            history = messages;
            calls.push('onMessagesChange');
            if (ended && endingThrows) {
              endingThrows = false;
              endingThrown = true;
              throw ending;
            }
            if (site.hook === 'onMessagesChange') {
              if (armed && skips > 0) skips--;
              else hit();
            }
          },
        })
      );
      chat = () => result.current;
      await site.drive(ctx);
      await ctx.settle();
      // The site ran, and misbehaved, before the checks below.
      expect(fired).toBe(true);
      armed = false;
      endingThrows = false;
      const busy = (message: ChatMessage) =>
        message.status === 'pending' || message.status === 'streaming';
      // A throw ends up where the site's contract says.
      if (threw && steps[0] !== 'throw') {
        // A throw on a later call lands wherever that call's own step puts
        // it, but somewhere, as itself: at the caller, or as the failure of
        // the chat, a reply or a tool call.
        const said = failure.message;
        expect(
          errors.includes(failure) ||
            chat().error?.message === said ||
            history.some(
              message =>
                message.error?.message === said ||
                message.parts.some(
                  part => part.type === 'tool-call' && part.errorText === said
                )
            )
        ).toBe(true);
      } else if (threw) {
        if ((site.thrown ?? 'caller') === 'caller') {
          expect(errors).toContain(failure);
        } else {
          expect(errors).not.toContain(failure);
          (site.thrown as (ctx: Ctx) => void)(ctx);
        }
      }
      // Each reply still arriving has its own request open, and the status
      // agrees with the work in flight.
      for (const message of history.filter(busy)) {
        expect(open(writes.get(message.id))).toBe(true);
      }
      const uploading = watched.some(entry => entry.upload && open(entry));
      const status = chat().status;
      if (status === 'submitted' || status === 'streaming') {
        expect(history.some(busy) || uploading).toBe(true);
      } else if (status === 'awaiting-action') {
        // Only with nothing in flight, and a reply waiting.
        expect(history.filter(busy)).toEqual([]);
        expect(uploading).toBe(false);
        expect(
          history.some(message => message.status === 'awaiting-action')
        ).toBe(true);
      } else {
        expect(history.filter(busy)).toEqual([]);
        // A tool running for a reply is something waited on.
        if (status === 'idle') {
          expect(watched.filter(entry => entry.tool && open(entry))).toEqual(
            []
          );
        }
      }
      // A settled reply holds no call that looks like it can be answered.
      for (const message of history) {
        if (!settledStatus(message.status)) continue;
        expect(
          message.parts.filter(
            part => part.type === 'tool-call' && waitingState(part.state)
          )
        ).toEqual([]);
      }
      // A reply waiting on the browser has a call to wait on, unless the
      // app's own change took the last one away: that reply stays as the
      // app left it, for the app to answer another way or stop.
      const waits = (state: string) =>
        state === 'input-available' ||
        state === 'awaiting-approval' ||
        state === 'running';
      const leftWaiting = (message: ChatMessage) =>
        change?.after.some(
          entry =>
            entry.id === message.id &&
            entry.status === 'awaiting-action' &&
            !entry.parts.some(
              part => part.type === 'tool-call' && waits(part.state)
            )
        );
      for (const message of history) {
        if (message.status !== 'awaiting-action') continue;
        if (leftWaiting(message)) continue;
        expect(
          message.parts.some(
            part => part.type === 'tool-call' && waits(part.state)
          )
        ).toBe(true);
      }
      // A call shown running has its own tool running for it.
      const live = new Set(
        watched
          .filter(entry => entry.tool && open(entry))
          .map(entry => entry.call)
      );
      expect(runningCalls().filter(call => !live.has(call))).toEqual([]);
      // `onFinish` got each reply as the history held it.
      for (const { message, held } of finished) expect(message).toEqual(held);
      // What a touch changed survives, in the history and in every request
      // that went out after it.
      if (touched) {
        for (const message of history) {
          if (!touched.includes(message.id)) continue;
          expect(message.metadata).toEqual({ touched: true });
        }
        for (const messages of sent.slice(sentAtTouch)) {
          for (const message of messages) {
            if (message.role !== 'user') continue;
            const text = wireText(message.content);
            if (questions.some(question => text.startsWith(question))) {
              expect(text).toContain('touched');
            }
          }
        }
      }
      // No request went out without the question its reply had as its turn
      // began, or, for a reply with none, without the reply.
      expect(misses).toEqual([]);
      // A commit that ended a turn and threw: the error reached the action
      // that ran the turn.
      if (endingThrown) expect(errors).toContain(ending);
      // What the app's change made of the history holds, unless the engine
      // had to end a turn over it: nothing it dropped comes back, a message
      // nothing works on stays as it set it, and so does the order.
      if (change) {
        const { before, after } = change;
        const kept = new Set(after.map(message => message.id));
        for (const message of before) {
          if (kept.has(message.id)) continue;
          expect(history.some(entry => entry.id === message.id)).toBe(false);
        }
        for (const message of after) {
          const now = history.find(entry => entry.id === message.id);
          if (!now) continue;
          // The app's own data, and its place in the tree, on every message
          // it kept.
          expect(now.metadata).toEqual(message.metadata);
          expect(now.parentId).toEqual(message.parentId);
          if (settledStatus(message.status)) expect(now).toEqual(message);
        }
        const order = history
          .map(message => message.id)
          .filter(id => kept.has(id));
        expect(order).toEqual(
          after.map(message => message.id).filter(id => order.includes(id))
        );
      }
      // Once a callback stopped the chat, none of the app's code ran after
      // it: no callback, no id.
      if (stoppedAt >= 0) expect(calls.slice(stoppedAt)).toEqual([]);
      // A stop reaches everything in flight, and leaves nothing running.
      await ctx.run(() => result.current.stop());
      expect(history.filter(busy)).toEqual([]);
      expect(chat().status).toBe('idle');
      expect(
        watched.filter(entry => !entry.done && !entry.signal.aborted)
      ).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  }
});
