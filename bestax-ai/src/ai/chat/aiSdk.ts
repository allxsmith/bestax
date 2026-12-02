import type {
  ChatAdapter,
  ChatFinishReason,
  ChatMessage,
  ChatPart,
  ChatStreamParser,
  ChatToolCallPart,
  ChatUpdate,
} from './types';
import {
  type ChatRouteOptions,
  denialText,
  isRecord,
  jsonRequest,
  parseJson,
  sendable,
  stringField,
} from './util';

/** Options for aiSdkAdapter. */
export type AiSdkAdapterOptions = ChatRouteOptions;

/** A UI message, as an AI SDK server's `convertToModelMessages` reads it. */
export interface AiSdkUIMessage {
  /** The message's id, which the SDK keeps across requests. */
  id: string;
  /** Who wrote it. */
  role: 'user' | 'assistant';
  /** Its parts, in the SDK's shapes. */
  parts: Record<string, unknown>[];
  /** The app's own data for it, when it has some. */
  metadata?: unknown;
}

/** What a tool-call part keeps of the stream, under `providerData.aiSdk`. */
interface ToolData {
  dynamic?: boolean;
  outputDenied?: boolean;
  approval?: { descriptor?: unknown; signature?: unknown };
}

const aiData = (providerData: unknown): Record<string, unknown> =>
  isRecord(providerData) && isRecord(providerData.aiSdk)
    ? providerData.aiSdk
    : {};

const finishReasons: Record<string, ChatFinishReason> = {
  stop: 'stop',
  length: 'length',
  'content-filter': 'content-filter',
  'tool-calls': 'tool-calls',
};

/** `providerMetadata` from a chunk, kept so it goes back on its part. */
const metadataOf = (chunk: Record<string, unknown>) =>
  isRecord(chunk.providerMetadata)
    ? { aiSdk: { providerMetadata: chunk.providerMetadata } }
    : undefined;

/**
 * The AI SDK's UI message stream (protocol `v1`): one JSON object per
 * `data:` event, ending with `data: [DONE]`. Text and reasoning come as
 * start, delta and end parts; tools as input start, deltas and the complete
 * input, then an approval request, an output, an error or a denial; plus
 * sources, files, `data-*` parts, steps, `error`, `abort` and `finish`.
 * Transient data parts and unknown part types add nothing.
 */
export function createAiSdkParser(): ChatStreamParser {
  let finished = false;
  let ended = false;
  const tools = new Map<string, ToolData>();
  const toolData = (id: string): { aiSdk: ToolData } => {
    let data = tools.get(id);
    if (!data) tools.set(id, (data = {}));
    return { aiSdk: { ...data } };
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
    const type = String(chunk.type);
    const id = stringField(chunk, 'id') ?? '';
    const toolCallId = stringField(chunk, 'toolCallId') ?? '';
    const toolName = stringField(chunk, 'toolName') ?? '';
    const providerExecuted =
      chunk.providerExecuted === true ? { providerExecuted: true } : {};
    if (type.startsWith('tool-') && toolCallId && chunk.dynamic === true) {
      const known = tools.get(toolCallId) ?? {};
      tools.set(toolCallId, { ...known, dynamic: true });
    }
    // The message's metadata, which the route may send at the start, at
    // the finish, or on its own.
    const metadata: ChatUpdate[] =
      chunk.messageMetadata === undefined
        ? []
        : [{ type: 'metadata', metadata: chunk.messageMetadata }];
    switch (type) {
      case 'start':
        return [
          { type: 'start', messageId: stringField(chunk, 'messageId') },
          ...metadata,
        ];
      case 'message-metadata':
        return metadata;
      case 'text-start':
      case 'reasoning-start': {
        const providerData = metadataOf(chunk);
        return [
          {
            type: 'part-start',
            key: id,
            kind: type === 'text-start' ? 'text' : 'reasoning',
            ...(providerData ? { providerData } : {}),
          },
        ];
      }
      case 'text-delta':
      case 'reasoning-delta': {
        const text = stringField(chunk, 'delta');
        return text ? [{ type: 'delta', key: id, text }] : [];
      }
      case 'text-end':
      case 'reasoning-end': {
        const providerData = metadataOf(chunk);
        return [
          {
            type: 'part-end',
            key: id,
            ...(providerData ? { providerData } : {}),
          },
        ];
      }
      case 'source-url':
      case 'source-document':
        return [
          {
            type: 'source',
            source: {
              url: stringField(chunk, 'url'),
              title: stringField(chunk, 'title'),
              mediaType: stringField(chunk, 'mediaType'),
              providerData: {
                aiSdk: {
                  sourceId: stringField(chunk, 'sourceId'),
                  ...(stringField(chunk, 'filename')
                    ? { filename: stringField(chunk, 'filename') }
                    : {}),
                },
              },
            },
          },
        ];
      case 'file':
      case 'reasoning-file': {
        const url = stringField(chunk, 'url');
        const mediaType = stringField(chunk, 'mediaType');
        if (!url || !mediaType) return [];
        const name = stringField(chunk, 'filename');
        return [
          { type: 'file', file: { url, mediaType, ...(name ? { name } : {}) } },
        ];
      }
      case 'error':
        return [
          {
            type: 'error',
            message:
              stringField(chunk, 'errorText') ??
              'The server reported an error.',
          },
        ];
      case 'tool-input-start':
        return [
          {
            type: 'tool-start',
            toolCallId,
            toolName,
            ...providerExecuted,
            providerData: toolData(toolCallId),
          },
        ];
      case 'tool-input-delta': {
        const text = stringField(chunk, 'inputTextDelta');
        return text ? [{ type: 'tool-delta', toolCallId, text }] : [];
      }
      case 'tool-input-available':
        return [
          {
            type: 'tool-input',
            toolCallId,
            toolName,
            input: chunk.input,
            ...providerExecuted,
            providerData: toolData(toolCallId),
          },
        ];
      case 'tool-input-error':
        return [
          {
            type: 'tool-input',
            toolCallId,
            toolName,
            input: chunk.input,
            ...providerExecuted,
            providerData: toolData(toolCallId),
          },
          {
            type: 'tool-error',
            toolCallId,
            errorText:
              stringField(chunk, 'errorText') ?? 'The input is not valid.',
          },
        ];
      case 'tool-approval-request': {
        // An automatic decision is the server's own, and asks nothing.
        if (chunk.isAutomatic === true) return [];
        const approvalId = stringField(chunk, 'approvalId');
        if (!approvalId) return [];
        const known = tools.get(toolCallId) ?? {};
        tools.set(toolCallId, {
          ...known,
          approval: {
            ...(chunk.approvalDescriptor !== undefined
              ? { descriptor: chunk.approvalDescriptor }
              : {}),
            ...(chunk.signature !== undefined
              ? { signature: chunk.signature }
              : {}),
          },
        });
        return [
          {
            type: 'tool-approval',
            toolCallId,
            approvalId,
            reason: stringField(chunk, 'reason'),
            providerData: toolData(toolCallId),
          },
        ];
      }
      case 'tool-output-available':
        // A preliminary output is progress; the call settles on the final one.
        return chunk.preliminary === true
          ? []
          : [{ type: 'tool-output', toolCallId, output: chunk.output }];
      case 'tool-output-error':
        return [
          {
            type: 'tool-error',
            toolCallId,
            errorText:
              stringField(chunk, 'errorText') ?? 'The tool call failed.',
          },
        ];
      case 'tool-output-denied': {
        const known = tools.get(toolCallId) ?? {};
        tools.set(toolCallId, { ...known, outputDenied: true });
        return [
          {
            type: 'tool-denied',
            toolCallId,
            providerData: toolData(toolCallId),
          },
        ];
      }
      case 'start-step':
        return [{ type: 'step-start' }];
      case 'reset-step':
        return [{ type: 'step-reset' }];
      case 'finish': {
        finished = true;
        const reason = stringField(chunk, 'finishReason');
        return [
          ...metadata,
          {
            type: 'finish',
            reason: reason ? (finishReasons[reason] ?? 'other') : 'stop',
          },
        ];
      }
      case 'abort':
        return [{ type: 'abort' }];
      default:
        if (type.startsWith('data-') && chunk.transient !== true) {
          return [
            {
              type: 'data',
              name: type.slice(5),
              ...(id ? { id } : {}),
              data: chunk.data,
            },
          ];
        }
        return [];
    }
  };
  parser.end = () => (finished && !ended ? [{ type: 'end' }] : []);
  return parser;
}

/**
 * A tool-call part as a UI message part, in the state the server expects.
 * Only a decision the server asked for goes back as one: the browser's own
 * is no approval the server issued, so its denial goes as the call's error,
 * and a call it still holds goes as one whose input is in.
 */
function toolPart(part: ChatToolCallPart): Record<string, unknown> {
  const data = aiData(part.providerData) as ToolData;
  const approval = part.approval?.fromServer ? part.approval : undefined;
  const kept = data.approval ?? {};
  const out: Record<string, unknown> = {
    type: data.dynamic ? 'dynamic-tool' : `tool-${part.toolName}`,
    ...(data.dynamic ? { toolName: part.toolName } : {}),
    toolCallId: part.toolCallId,
    ...(part.providerExecuted ? { providerExecuted: true } : {}),
    input: part.input,
  };
  const decided = (approved: boolean) => ({
    id: approval?.id,
    approved,
    ...(approval?.reason ? { requestReason: approval.reason } : {}),
    ...(approval?.note ? { reason: approval.note } : {}),
    ...kept,
  });
  if (!approval && part.state === 'denied') {
    return { ...out, state: 'output-error', errorText: denialText(part) };
  }
  const state =
    !approval &&
    (part.state === 'awaiting-approval' || part.state === 'running')
      ? 'input-available'
      : part.state;
  switch (state) {
    case 'input-available':
      return { ...out, state: 'input-available' };
    case 'awaiting-approval':
      return {
        ...out,
        state: 'approval-requested',
        approval: {
          id: approval?.id,
          ...(approval?.reason ? { requestReason: approval.reason } : {}),
          ...kept,
        },
      };
    case 'running':
      return { ...out, state: 'approval-responded', approval: decided(true) };
    case 'denied':
      return {
        ...out,
        state: data.outputDenied ? 'output-denied' : 'approval-responded',
        approval: decided(false),
      };
    case 'output-available':
      return {
        ...out,
        state: 'output-available',
        output: part.output,
        ...(approval?.decision ? { approval: decided(true) } : {}),
      };
    default:
      return {
        ...out,
        state: 'output-error',
        errorText: part.errorText ?? 'The tool call failed.',
      };
  }
}

/** One part as a UI message part, or `undefined` for none. */
function uiPart(part: ChatPart): Record<string, unknown> | undefined {
  const data = aiData(part.providerData);
  const metadata = isRecord(data.providerMetadata)
    ? { providerMetadata: data.providerMetadata }
    : {};
  switch (part.type) {
    case 'text':
      return { type: 'text', text: part.text, state: 'done', ...metadata };
    case 'reasoning':
      return { type: 'reasoning', text: part.text, state: 'done', ...metadata };
    case 'step':
      return { type: 'step-start' };
    case 'source': {
      const sourceId = stringField(data, 'sourceId') ?? part.id;
      return part.url
        ? {
            type: 'source-url',
            sourceId,
            url: part.url,
            ...(part.title ? { title: part.title } : {}),
          }
        : {
            type: 'source-document',
            sourceId,
            mediaType: part.mediaType ?? 'text/plain',
            title: part.title ?? '',
            ...(stringField(data, 'filename')
              ? { filename: stringField(data, 'filename') }
              : {}),
          };
    }
    case 'file':
      return {
        type: 'file',
        mediaType: part.mediaType,
        url: part.url,
        ...(part.name ? { filename: part.name } : {}),
      };
    case 'data':
      return { type: `data-${part.name}`, id: part.id, data: part.data };
    default:
      // A call whose input never finished can't go back: providers refuse
      // one with no input.
      return part.input === undefined ? undefined : toolPart(part);
  }
}

/**
 * Messages as UI messages, the shape an AI SDK server's route reads and
 * passes to `convertToModelMessages`. Tool calls carry their approval
 * decisions in the states the SDK defines. System messages stay in the
 * browser: your server sets the system prompt.
 */
export function toAiSdkMessages(messages: ChatMessage[]): AiSdkUIMessage[] {
  return sendable(messages).map(message => ({
    id: message.id,
    role: message.role as 'user' | 'assistant',
    parts: message.parts
      .map(part =>
        message.role === 'user' && part.type === 'text'
          ? { type: 'text', text: part.text }
          : uiPart(part)
      )
      .filter((part): part is Record<string, unknown> => part !== undefined),
    ...(message.metadata !== undefined ? { metadata: message.metadata } : {}),
  }));
}

/**
 * An adapter for the Vercel AI SDK's UI message stream, so a route built on
 * the AI SDK works unchanged. It sends what the SDK's own `useChat` sends:
 * `{ messages, trigger, messageId }`, with UI messages and the fields of the
 * hook's `body` beside them (put the chat's `id` there if your route reads
 * one). Tool approvals go to the server, which runs an approved tool itself.
 *
 * @function aiSdkAdapter
 * @param options - Your route's URL (`/api/chat` by default), headers and
 * credentials.
 * @returns The adapter, for `useChat`'s `adapter` option.
 */
export function aiSdkAdapter(options: AiSdkAdapterOptions = {}): ChatAdapter {
  return {
    format: 'sse',
    buildRequest: context =>
      jsonRequest(options, context, {
        messages: toAiSdkMessages(context.messages),
        trigger:
          context.trigger === 'regenerate'
            ? 'regenerate-message'
            : 'submit-message',
        ...(context.messageId ? { messageId: context.messageId } : {}),
      }),
    createParser: createAiSdkParser,
    fetch: options.fetch,
    sendsApprovals: true,
  };
}
