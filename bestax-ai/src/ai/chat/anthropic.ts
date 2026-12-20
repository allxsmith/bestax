import type {
  ChatAdapter,
  ChatFilePart,
  ChatFinishReason,
  ChatMessage,
  ChatStreamParser,
  ChatUpdate,
} from './types';
import {
  ChatError,
  type ChatRouteOptions,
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

/** Options for anthropicAdapter. */
export type AnthropicAdapterOptions = ChatRouteOptions;

/** A content block of a Messages API message, as the API writes it. */
type Block = Record<string, unknown>;

/** A Messages API message, as the request takes it. */
export interface AnthropicMessageParam {
  /** Who wrote it. */
  role: 'user' | 'assistant';
  /** Its content blocks, in order. */
  content: Block[];
}

/**
 * The name of the data part that keeps a content block the hook has no part
 * for, such as a web search's results, so it goes back to the API in its
 * place. Nothing renders it unless the app registers a renderer for it.
 */
export const ANTHROPIC_BLOCK = 'anthropic-block';

/** What a part keeps of its block, under `providerData`. */
interface AnthropicData {
  anthropic: Block;
}

const blockOf = (providerData: unknown): Block | undefined =>
  isRecord(providerData) && isRecord(providerData.anthropic)
    ? providerData.anthropic
    : undefined;

const finishReasons: Record<string, ChatFinishReason> = {
  end_turn: 'stop',
  stop_sequence: 'stop',
  max_tokens: 'length',
  model_context_window_exceeded: 'length',
  tool_use: 'tool-calls',
  refusal: 'refusal',
  // A server tool's turn the route didn't resume: the docs' route does.
  pause_turn: 'paused',
};

/** The provider's error types that a retry may get past. */
const retryableErrors = new Set([
  'overloaded_error',
  'api_error',
  'rate_limit_error',
]);

/** What the parser tracks about one open content block. */
interface OpenBlock {
  kind: 'text' | 'reasoning' | 'tool' | 'whole';
  key: string;
  start: Block;
  citations: unknown[];
  signature?: string;
  inputText: string;
  /** A compaction block's summary, from its deltas. */
  summary?: string;
}

/**
 * The Messages API's stream, as its docs describe it: `message_start`, each
 * content block's start, deltas and stop, `message_delta` with the stop
 * reason, and `message_stop`, which ends the reply, with `ping` and unknown
 * events ignored.
 */
export function createAnthropicParser(): ChatStreamParser {
  let finished = false;
  let ended = false;
  const open = new Map<string, OpenBlock>();
  /**
   * Tool calls that ended with no input, by id. That's a call with no
   * parameters, or one the token limit cut short before its first, and
   * only the stop reason, which comes later, tells them apart.
   */
  const held = new Map<string, Block>();

  const release = (toolCallId: string, cut: boolean): ChatUpdate[] => {
    const start = held.get(toolCallId);
    if (!start) return [];
    held.delete(toolCallId);
    return [
      cut
        ? {
            type: 'tool-error',
            toolCallId,
            errorText:
              "The reply ran out of tokens before the call's input finished.",
          }
        : {
            type: 'tool-input',
            toolCallId,
            input: {},
            providerData: { anthropic: start },
          },
    ];
  };

  const keyOf = (index: unknown) => String(index);

  const start = (index: unknown, block: Block): ChatUpdate[] => {
    const key = keyOf(index);
    const type = String(block.type);
    const id = stringField(block, 'id');
    const name = stringField(block, 'name');
    const track = (kind: OpenBlock['kind']) =>
      open.set(key, { kind, key, start: block, citations: [], inputText: '' });
    if (type === 'text' || type === 'thinking') {
      track(type === 'text' ? 'text' : 'reasoning');
      return [
        {
          type: 'part-start',
          key,
          kind: type === 'text' ? 'text' : 'reasoning',
        },
      ];
    }
    if (type === 'redacted_thinking') {
      const providerData: AnthropicData = { anthropic: block };
      return [
        {
          type: 'part-start',
          key,
          kind: 'reasoning',
          redacted: true,
          providerData,
        },
        { type: 'part-end', key, providerData },
      ];
    }
    if (type.endsWith('tool_use') && id && name) {
      track('tool');
      return [
        {
          type: 'tool-start',
          toolCallId: id,
          toolName: name,
          providerExecuted: type !== 'tool_use',
          providerData: { anthropic: block },
        },
      ];
    }
    // A block that arrives whole: a server tool's result, or a type this
    // adapter doesn't know. It's taken at its stop, once a compaction
    // block's summary, which a delta brings, has completed it.
    track('whole');
    return [];
  };

  /**
   * A whole block, kept as it came so it goes back in place, and what it
   * says about a server tool's call.
   */
  const whole = (block: Block): ChatUpdate[] => {
    const updates: ChatUpdate[] = [
      { type: 'data', name: ANTHROPIC_BLOCK, data: block },
    ];
    const toolUseId = stringField(block, 'tool_use_id');
    if (toolUseId) {
      // The server ran the call, so its input was whole.
      updates.push(...release(toolUseId, false));
      const content = block.content;
      // A result fails by an error object in its content (web search and
      // fetch, code execution), or by a flag beside it (an MCP tool).
      const errorCode = stringField(content, 'error_code');
      if (errorCode || block.is_error === true) {
        updates.push({
          type: 'tool-error',
          toolCallId: toolUseId,
          errorText: errorCode ?? (textOf(content) || 'The tool call failed.'),
        });
      } else {
        updates.push({
          type: 'tool-output',
          toolCallId: toolUseId,
          output: content,
        });
        // Web search's results, or the one page web fetch read.
        const results = Array.isArray(content) ? content : [content];
        for (const result of results) {
          if (!isRecord(result)) continue;
          const url = stringField(result, 'url');
          if (!url) continue;
          const title =
            stringField(result, 'title') ??
            stringField(result.content, 'title');
          updates.push({ type: 'source', source: { url, title } });
        }
      }
    }
    return updates;
  };

  const delta = (index: unknown, value: unknown): ChatUpdate[] => {
    const block = open.get(keyOf(index));
    if (!block || !isRecord(value)) return [];
    const { key } = block;
    switch (value.type) {
      case 'text_delta':
      case 'thinking_delta': {
        const text = stringField(
          value,
          value.type === 'text_delta' ? 'text' : 'thinking'
        );
        return text ? [{ type: 'delta', key, text }] : [];
      }
      case 'signature_delta':
        block.signature =
          (block.signature ?? '') + (stringField(value, 'signature') ?? '');
        return [];
      case 'input_json_delta': {
        const text = stringField(value, 'partial_json') ?? '';
        block.inputText += text;
        const toolCallId = String(block.start.id);
        return text ? [{ type: 'tool-delta', toolCallId, text }] : [];
      }
      case 'compaction_delta': {
        const content = stringField(value, 'content');
        if (block.kind === 'whole' && content !== undefined) {
          block.summary = (block.summary ?? '') + content;
        }
        return [];
      }
      case 'citations_delta': {
        const citation = value.citation;
        if (!isRecord(citation)) return [];
        block.citations.push(citation);
        return [
          {
            type: 'source',
            citedBy: key,
            source: {
              url: stringField(citation, 'url'),
              title:
                stringField(citation, 'title') ??
                stringField(citation, 'document_title'),
              quote: stringField(citation, 'cited_text'),
              providerData: { anthropic: citation },
            },
          },
        ];
      }
      default:
        return [];
    }
  };

  const stop = (index: unknown): ChatUpdate[] => {
    const key = keyOf(index);
    const block = open.get(key);
    open.delete(key);
    if (!block) return [];
    if (block.kind === 'text') {
      const prior = Array.isArray(block.start.citations)
        ? block.start.citations
        : [];
      const anthropic = block.citations.length
        ? { ...block.start, citations: [...prior, ...block.citations] }
        : block.start;
      return [{ type: 'part-end', key, providerData: { anthropic } }];
    }
    if (block.kind === 'reasoning') {
      const anthropic = block.signature
        ? { ...block.start, signature: block.signature }
        : block.start;
      return [{ type: 'part-end', key, providerData: { anthropic } }];
    }
    if (block.kind === 'tool') {
      const toolCallId = String(block.start.id);
      const text = block.inputText.trim();
      if (!text) {
        held.set(toolCallId, block.start);
        return [];
      }
      const parsed = parseJson(text);
      return parsed && isRecord(parsed.value)
        ? [
            {
              type: 'tool-input',
              toolCallId,
              input: parsed.value,
              providerData: { anthropic: block.start },
            },
          ]
        : [
            {
              type: 'tool-error',
              toolCallId,
              errorText: "The tool call's input isn't a JSON object.",
            },
          ];
    }
    // A whole block, with a compaction summary's deltas applied.
    return whole(
      block.summary === undefined
        ? block.start
        : { ...block.start, content: block.summary }
    );
  };

  const parser: ChatStreamParser = ({ data }) => {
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
    const event = parsed.value;
    switch (event.type) {
      case 'message_start':
        return [{ type: 'start' }];
      case 'content_block_start':
        // Content after a stop reason is a paused turn its route resumed,
        // and the reply isn't whole again until the next stop reason.
        finished = false;
        return isRecord(event.content_block)
          ? start(event.index, event.content_block)
          : [];
      case 'content_block_delta':
        return delta(event.index, event.delta);
      case 'content_block_stop':
        return stop(event.index);
      case 'message_delta': {
        const reason = stringField(event.delta, 'stop_reason');
        if (!reason) return [];
        finished = true;
        const finish = finishReasons[reason] ?? 'other';
        return [
          ...[...held.keys()].flatMap(id => release(id, finish === 'length')),
          { type: 'finish', reason: finish },
        ];
      }
      case 'message_stop':
        ended = true;
        return [{ type: 'end' }];
      case 'error': {
        const errorType = stringField(event.error, 'type');
        return [
          {
            type: 'error',
            message:
              stringField(event.error, 'message') ??
              'The provider reported an error.',
            code: errorType,
            retryable: errorType ? retryableErrors.has(errorType) : false,
          },
        ];
      }
      default:
        // `ping`, and the event types the API adds later.
        return [];
    }
  };
  // A stream cut after the stop reason still holds the whole reply.
  parser.end = () => (finished && !ended ? [{ type: 'end' }] : []);
  return parser;
}

/** A result's text: a string, or the text blocks of a list. */
const textOf = (content: unknown): string =>
  typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content
          .map(entry => stringField(entry, 'text'))
          .filter(Boolean)
          .join('\n')
      : '';

/** The images and documents the Messages API reads. */
const ANTHROPIC_FILES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
];

/**
 * A `data:` URL's media type and base64 data. The scheme and its parameters
 * take any case, as URLs do.
 */
const dataUrl = (url: string) => {
  const match = /^data:([^;,]+)(?:;[^,]*)?;base64,(.*)$/is.exec(url);
  return match
    ? { mediaType: match[1].toLowerCase(), data: match[2] }
    : undefined;
};

/** A file as a content block: an image or a PDF, by URL or inline. */
function fileBlock(file: ChatFilePart): Block {
  // Media types take any case.
  const media = file.mediaType.toLowerCase();
  const type = media.startsWith('image/')
    ? 'image'
    : media === 'application/pdf'
      ? 'document'
      : undefined;
  if (!type) throw refusedFile(file);
  const url = sendableUrl(file);
  const inline = dataUrl(url);
  // A `data:` URL is the file itself, never an address to fetch.
  if (!inline && /^data:/i.test(url)) {
    throw new ChatError(
      `${file.name ?? 'A file'} can't be sent: its data: URL must be base64.`,
      'file-url',
      false
    );
  }
  if (inline) {
    return {
      type,
      source: {
        type: 'base64',
        media_type: inline.mediaType,
        data: inline.data,
      },
    };
  }
  return { type, source: { type: 'url', url: file.url } };
}

/**
 * Messages as the Messages API takes them. A reply goes back block for
 * block as it streamed, thinking signatures included, one assistant turn
 * per step, each followed by its tool results. A thinking block with no
 * signature, a tool call whose input never finished, and a call with no
 * result yet are left out, since the API can't take a block cut short or a
 * call left unanswered, and so is an empty text block. A server tool's call
 * with no result yet goes back only in the request's last step, which the
 * API goes on from: a paused turn it resumes, or one that waits on the
 * browser's tool results, after which the API runs the server's call. A
 * file the API can't read, or whose URL it can't fetch, throws a
 * `ChatError` rather than go missing. System messages stay in the
 * browser: your server sets the system prompt.
 */
export function toAnthropicMessages(
  messages: ChatMessage[]
): AnthropicMessageParam[] {
  const out: AnthropicMessageParam[] = [];
  const list = sendable(messages);
  for (const [at, message] of list.entries()) {
    if (message.role === 'user') {
      const content: Block[] = [];
      for (const part of message.parts) {
        if (part.type === 'text' && part.text) {
          content.push({ type: 'text', text: part.text });
        } else if (part.type === 'file') {
          content.push(fileBlock(part));
        }
      }
      if (content.length) out.push({ role: 'user', content });
      continue;
    }
    // The server tool calls whose results came back in this reply.
    const answered = new Set(
      message.parts.map(part =>
        part.type === 'data' && part.name === ANTHROPIC_BLOCK
          ? stringField(part.data, 'tool_use_id')
          : undefined
      )
    );
    const replySteps = steps(message.parts);
    for (const [n, step] of replySteps.entries()) {
      let content: Block[] = [];
      const results: Block[] = [];
      const unanswered: Block[] = [];
      for (const part of step) {
        const kept = blockOf(part.providerData);
        if (part.type === 'text') {
          if (part.text || kept?.citations) {
            content.push({ ...(kept ?? { type: 'text' }), text: part.text });
          }
        } else if (part.type === 'reasoning') {
          if (part.redacted) {
            if (kept) content.push(kept);
          } else if (kept && stringField(kept, 'signature')) {
            content.push({ ...kept, thinking: part.text });
          }
        } else if (part.type === 'tool-call') {
          // A call goes back only with its result. One still waiting, or
          // cut short, would be a tool_use with no tool_result, which the
          // API refuses; a provider's own call carries its result itself.
          if (
            part.providerExecuted
              ? part.input === undefined
              : !isClientResult(part)
          ) {
            continue;
          }
          const block: Block = {
            ...(kept ?? {
              type: part.providerExecuted ? 'server_tool_use' : 'tool_use',
              id: part.toolCallId,
              name: part.toolName,
            }),
            input: part.input,
          };
          content.push(block);
          if (part.providerExecuted && !answered.has(part.toolCallId)) {
            unanswered.push(block);
          }
          if (isClientResult(part)) {
            results.push(
              part.state === 'output-available'
                ? {
                    type: 'tool_result',
                    tool_use_id: part.toolCallId,
                    content: outputText(part.output),
                  }
                : {
                    type: 'tool_result',
                    tool_use_id: part.toolCallId,
                    content:
                      part.state === 'denied'
                        ? denialText(part)
                        : (part.errorText ?? 'The tool call failed.'),
                    is_error: true,
                  }
            );
          }
        } else if (part.type === 'data' && part.name === ANTHROPIC_BLOCK) {
          if (isRecord(part.data)) content.push(part.data);
        }
      }
      // A server's call with no result yet: the API runs it when the
      // request goes on from this step, resuming a paused turn or taking
      // the browser's results first. With a new question or another step
      // after it, the turn is over and the API refuses it.
      const goesOn = at === list.length - 1 && n === replySteps.length - 1;
      if (!goesOn)
        content = content.filter(block => !unanswered.includes(block));
      if (content.length) out.push({ role: 'assistant', content });
      if (results.length) out.push({ role: 'user', content: results });
    }
  }
  return out;
}

/**
 * An adapter for Anthropic's Messages API, streamed through your own route.
 * It sends `{ messages }` in the Messages API's shape, with the fields of the
 * hook's `body` beside them, and reads the API's event stream, which your
 * route passes on unchanged. It carries the images and PDFs the Messages
 * API reads, and the hook refuses any other file. Your route adds the key,
 * the model, the system prompt and the tools, and should take nothing but
 * `messages` from the browser.
 *
 * @function anthropicAdapter
 * @param options - Your route's URL (`/api/chat` by default), headers and
 * credentials.
 * @returns The adapter, for `useChat`'s `adapter` option.
 */
export function anthropicAdapter(
  options: AnthropicAdapterOptions = {}
): ChatAdapter {
  return {
    format: 'sse',
    buildRequest: context =>
      jsonRequest(options, context, {
        messages: toAnthropicMessages(context.messages),
      }),
    createParser: createAnthropicParser,
    fetch: options.fetch,
    accept: ANTHROPIC_FILES,
  };
}
