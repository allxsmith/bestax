import type {
  ChatAdapter,
  ChatFinishReason,
  ChatMessage,
  ChatStreamParser,
  ChatUpdate,
} from './types';
import {
  type ChatRouteOptions,
  createId,
  denialText,
  isClientResult,
  isRecord,
  jsonRequest,
  outputText,
  parseJson,
  refusedFile,
  sendableUrl,
  sendable,
  steps,
  stringField,
} from './util';

/** Options for openAIAdapter. */
export interface OpenAIAdapterOptions extends ChatRouteOptions {
  /**
   * The delta field a provider streams its reasoning in, such as DeepSeek's
   * `reasoning_content`. OpenAI's chat completions have none. The reasoning
   * also goes back on the assistant message under the same name, which
   * DeepSeek asks for when tools are used.
   */
  reasoningField?: string;
}

/** A chat completions message, as the request takes it. */
export type OpenAIMessageParam = Record<string, unknown> & {
  /** Who wrote it: a `tool` message holds one call's result. */
  role: 'user' | 'assistant' | 'tool';
};

const finishReasons: Record<string, ChatFinishReason> = {
  stop: 'stop',
  length: 'length',
  tool_calls: 'tool-calls',
  function_call: 'tool-calls',
  content_filter: 'content-filter',
};

/** What the parser tracks about one tool call. */
interface OpenCall {
  id: string;
  arguments: string;
}

/**
 * Chat completions' stream: a `chat.completion.chunk` per `data:` event,
 * ending with `data: [DONE]`. It reads the first choice: `delta.content`
 * streams text, `delta.refusal` streams the refusal as text, and
 * `delta.tool_calls` fragments, keyed by their `index` and by a new `id`,
 * build each call, whose arguments are parsed when `finish_reason`
 * arrives. A chunk with no
 * choices, such as the usage chunk, adds nothing.
 */
export function createOpenAIParser(reasoningField?: string): ChatStreamParser {
  let started = false;
  let finished = false;
  let ended = false;
  let refused = false;
  let count = 0;
  let openKey:
    { key: string; kind: 'text' | 'reasoning' | 'refusal' } | undefined;
  /** Every call, in the order they started. */
  const calls: OpenCall[] = [];
  /** The call each `index` names, which later fragments add to. */
  const byIndex = new Map<number, OpenCall>();
  /** The call the last fragment went to, for one that names none. */
  let lastCall: OpenCall | undefined;

  const close = (): ChatUpdate[] => {
    if (!openKey) return [];
    const { key } = openKey;
    openKey = undefined;
    return [{ type: 'part-end', key }];
  };

  const write = (
    kind: 'text' | 'reasoning' | 'refusal',
    text: string
  ): ChatUpdate[] => {
    const out: ChatUpdate[] = [];
    if (openKey?.kind !== kind) {
      out.push(...close());
      openKey = { key: `${kind}-${++count}`, kind };
      out.push({
        type: 'part-start',
        key: openKey.key,
        kind: kind === 'reasoning' ? 'reasoning' : 'text',
        // A refusal is text that goes back in its own field.
        ...(kind === 'refusal'
          ? { providerData: { openai: { refusal: true } } }
          : {}),
      });
    }
    out.push({ type: 'delta', key: openKey.key, text });
    return out;
  };

  const parser: ChatStreamParser = ({ data }) => {
    if (data === '[DONE]') {
      ended = true;
      return [{ type: 'end' }];
    }
    const parsed = parseJson(data);
    if (!parsed || !isRecord(parsed.value)) {
      return [
        {
          type: 'error',
          message: "The stream sent an event that isn't JSON.",
          code: 'invalid-event',
          retryable: true,
        },
      ];
    }
    const chunk = parsed.value;
    const choice = Array.isArray(chunk.choices) ? chunk.choices[0] : undefined;
    if (!isRecord(choice)) {
      if (isRecord(chunk.error)) {
        return [
          {
            type: 'error',
            message:
              stringField(chunk.error, 'message') ??
              'The provider reported an error.',
            code:
              stringField(chunk.error, 'code') ??
              stringField(chunk.error, 'type'),
          },
        ];
      }
      return [];
    }
    const out: ChatUpdate[] = [];
    if (!started) {
      started = true;
      out.push({ type: 'start' });
    }
    const delta = isRecord(choice.delta) ? choice.delta : {};
    const reasoning = reasoningField
      ? stringField(delta, reasoningField)
      : undefined;
    if (reasoning) out.push(...write('reasoning', reasoning));
    const content = stringField(delta, 'content');
    if (content) out.push(...write('text', content));
    const refusal = stringField(delta, 'refusal');
    if (refusal) {
      refused = true;
      out.push(...write('refusal', refusal));
    }
    if (Array.isArray(delta.tool_calls)) {
      for (const fragment of delta.tool_calls) {
        if (!isRecord(fragment)) continue;
        const index =
          typeof fragment.index === 'number' ? fragment.index : undefined;
        const fn = isRecord(fragment.function) ? fragment.function : {};
        const id = stringField(fragment, 'id');
        // A fragment names its call by id, by index, or both; some
        // providers leave `index` out and tell calls apart by id alone. An
        // id finds its call wherever its fragments fall, and a new one
        // starts a new call, even at an index already used. A fragment that
        // names neither goes on with the call the last one went to.
        let call = id
          ? calls.find(entry => entry.id === id)
          : index !== undefined
            ? byIndex.get(index)
            : lastCall;
        if (!call) {
          out.push(...close());
          call = { id: id ?? createId(), arguments: '' };
          calls.push(call);
          out.push({
            type: 'tool-start',
            toolCallId: call.id,
            toolName: stringField(fn, 'name') ?? '',
          });
        }
        if (index !== undefined) byIndex.set(index, call);
        lastCall = call;
        const text = stringField(fn, 'arguments');
        if (text) {
          call.arguments += text;
          out.push({ type: 'tool-delta', toolCallId: call.id, text });
        }
      }
    }
    const reason = stringField(choice, 'finish_reason');
    if (reason) {
      finished = true;
      out.push(...close());
      for (const call of calls) {
        const text = call.arguments.trim();
        // No arguments is an empty input, unless the reply ran out of
        // tokens, when it's a call cut short: nothing is made up for it.
        const cut = reason === 'length';
        const input = text ? parseJson(text) : cut ? undefined : { value: {} };
        out.push(
          input && isRecord(input.value)
            ? { type: 'tool-input', toolCallId: call.id, input: input.value }
            : {
                type: 'tool-error',
                toolCallId: call.id,
                errorText: cut
                  ? "The reply ran out of tokens before the call's arguments finished."
                  : "The tool call's arguments aren't a JSON object.",
              }
        );
      }
      calls.length = 0;
      byIndex.clear();
      lastCall = undefined;
      out.push({
        type: 'finish',
        reason: refused ? 'refusal' : (finishReasons[reason] ?? 'other'),
      });
    }
    return out;
  };
  parser.end = () => (finished && !ended ? [{ type: 'end' }] : []);
  return parser;
}

/** A reply's text, and whether it was a refusal. */
const refusalOf = (providerData: unknown) =>
  isRecord(providerData) &&
  isRecord(providerData.openai) &&
  providerData.openai.refusal === true;

/**
 * Messages as chat completions take them: a user message's text, with its
 * images as `image_url` parts (any other file, or an image whose URL a
 * provider can't fetch, throws a `ChatError` rather than go missing); each
 * step of a reply as an assistant message with its `tool_calls`, their
 * arguments exactly as they streamed, followed by a `tool` message for each
 * result. System messages stay in the browser: your server sets the system
 * prompt.
 */
export function toOpenAIMessages(
  messages: ChatMessage[],
  reasoningField?: string
): OpenAIMessageParam[] {
  const out: OpenAIMessageParam[] = [];
  for (const message of sendable(messages)) {
    if (message.role === 'user') {
      const content: Record<string, unknown>[] = [];
      for (const part of message.parts) {
        if (part.type === 'text' && part.text) {
          content.push({ type: 'text', text: part.text });
        } else if (part.type === 'file') {
          // Media types take any case.
          if (!part.mediaType.toLowerCase().startsWith('image/')) {
            throw refusedFile(part);
          }
          content.push({
            type: 'image_url',
            image_url: { url: sendableUrl(part) },
          });
        }
      }
      if (!content.length) continue;
      const onlyText = content.every(entry => entry.type === 'text');
      out.push({
        role: 'user',
        content: onlyText
          ? content.map(entry => entry.text as string).join('\n\n')
          : content,
      });
      continue;
    }
    for (const step of steps(message.parts)) {
      let text = '';
      let refusal = '';
      let reasoning = '';
      const toolCalls: Record<string, unknown>[] = [];
      const results: OpenAIMessageParam[] = [];
      for (const part of step) {
        if (part.type === 'text') {
          if (refusalOf(part.providerData)) refusal += part.text;
          else text += part.text;
        } else if (part.type === 'reasoning') {
          reasoning += part.text;
        } else if (part.type === 'tool-call' && isClientResult(part)) {
          // Only a call with its result goes back: one still waiting would
          // leave the assistant's tool_calls unanswered, which is refused.
          toolCalls.push({
            id: part.toolCallId,
            type: 'function',
            function: {
              name: part.toolName,
              arguments: part.inputText || JSON.stringify(part.input),
            },
          });
          results.push({
            role: 'tool',
            tool_call_id: part.toolCallId,
            content:
              part.state === 'output-available'
                ? outputText(part.output)
                : part.state === 'denied'
                  ? denialText(part)
                  : (part.errorText ?? 'The tool call failed.'),
          });
        }
      }
      if (!text && !refusal && !toolCalls.length) continue;
      out.push({
        role: 'assistant',
        content: text || null,
        ...(refusal ? { refusal } : {}),
        ...(toolCalls.length ? { tool_calls: toolCalls } : {}),
        ...(reasoningField && reasoning ? { [reasoningField]: reasoning } : {}),
      });
      out.push(...results);
    }
  }
  return out;
}

/**
 * An adapter for OpenAI-compatible chat completions, streamed through your
 * own route: OpenAI's, and the many providers and local servers that speak
 * the same API. It sends `{ messages }` in that shape, with the fields of the
 * hook's `body` beside them, and reads the stream of chunks, which your
 * route passes on unchanged. It carries images, the files chat completions
 * take across providers, and the hook refuses any other file. Your route
 * adds the key, the model, the system prompt and the tools, and should take
 * nothing but `messages` from the browser.
 *
 * @function openAIAdapter
 * @param options - Your route's URL (`/api/chat` by default), headers,
 * credentials, and the field a provider streams reasoning in.
 * @returns The adapter, for `useChat`'s `adapter` option.
 */
export function openAIAdapter(options: OpenAIAdapterOptions = {}): ChatAdapter {
  const { reasoningField } = options;
  return {
    format: 'sse',
    buildRequest: context =>
      jsonRequest(options, context, {
        messages: toOpenAIMessages(context.messages, reasoningField),
      }),
    createParser: () => createOpenAIParser(reasoningField),
    fetch: options.fetch,
    // Images are the files chat completions take across providers.
    accept: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
  };
}
