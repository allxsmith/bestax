// INTERNAL: not exported from src/index.ts.
import { isRecord } from './util';
import type {
  ChatMessage,
  ChatMessageError,
  ChatPart,
  ChatToolCallPart,
  ChatUpdate,
} from './types';

/** A reply being written from one response. */
export interface ReplyRun {
  /** The reply as it stands. Each change makes a new object. */
  message: ChatMessage;
  /** Which part each update key writes to, by part id. */
  keys: Map<string, string>;
  /** An `end` update arrived: the stream finished as it should. */
  ended: boolean;
  /** An `error` update arrived. */
  error?: ChatMessageError;
  /** The server said it stopped. */
  aborted: boolean;
  /** Any update arrived. */
  received: boolean;
}

/**
 * `patch` laid over `base`, one level deep: what a later update says of a
 * tool call's provider data adds to what the earlier ones said, so a field
 * only the first response knew (a dynamic tool, an approval's descriptor)
 * survives one a continuation sends.
 */
function patched(base: unknown, patch: unknown): unknown {
  if (!isRecord(base) || !isRecord(patch)) return patch;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    const before = Object.prototype.hasOwnProperty.call(out, key)
      ? out[key]
      : undefined;
    // Defined rather than assigned: the keys are the stream's, and one such
    // as `__proto__` stays a field instead of reaching a setter.
    Object.defineProperty(out, key, {
      value:
        isRecord(before) && isRecord(value) ? { ...before, ...value } : value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return out;
}

/** A run writing into `message`. */
export function startRun(message: ChatMessage): ReplyRun {
  return {
    message,
    keys: new Map(),
    ended: false,
    aborted: false,
    received: false,
  };
}

/** Whether a tool call is waiting on the browser: a decision or an output. */
export function isPending(part: ChatPart): part is ChatToolCallPart {
  return (
    part.type === 'tool-call' &&
    !part.providerExecuted &&
    (part.state === 'input-available' ||
      part.state === 'awaiting-approval' ||
      part.state === 'running')
  );
}

/**
 * Applies a response's updates to its run's reply, in order. Parts are added
 * at the end in the order they start, and a part is replaced, never changed
 * in place, so React sees each change.
 */
export function applyUpdates(
  run: ReplyRun,
  updates: ChatUpdate[],
  createId: () => string,
  now: () => number
): void {
  if (!updates.length) return;
  const parts = run.message.parts.slice();
  const next: Partial<ChatMessage> = {};
  run.received = true;

  const indexById = (id: string | undefined) =>
    id === undefined ? -1 : parts.findIndex(part => part.id === id);
  const indexOfCall = (toolCallId: string) =>
    parts.findIndex(
      part => part.type === 'tool-call' && part.toolCallId === toolCallId
    );
  const replace = (index: number, changes: Partial<ChatPart>) => {
    parts[index] = { ...parts[index], ...changes } as ChatPart;
  };
  const addText = (key: string, kind: 'text' | 'reasoning') => {
    const id = createId();
    run.keys.set(key, id);
    parts.push(
      kind === 'text'
        ? { id, type: 'text', text: '', state: 'streaming' }
        : {
            id,
            type: 'reasoning',
            text: '',
            state: 'streaming',
            startedAt: now(),
          }
    );
    return parts.length - 1;
  };
  const setCall = (index: number, changes: Partial<ChatToolCallPart>) => {
    replace(index, changes);
  };

  for (const update of updates) {
    switch (update.type) {
      case 'start':
        break;
      case 'part-start': {
        const index = addText(update.key, update.kind);
        if (update.providerData !== undefined) {
          replace(index, { providerData: update.providerData });
        }
        if (update.redacted) replace(index, { redacted: true });
        break;
      }
      case 'delta': {
        let index = indexById(run.keys.get(update.key));
        if (index < 0) index = addText(update.key, 'text');
        const part = parts[index];
        if (part.type === 'text' || part.type === 'reasoning') {
          replace(index, { text: part.text + update.text });
        }
        break;
      }
      case 'part-end': {
        const index = indexById(run.keys.get(update.key));
        if (index < 0) break;
        const part = parts[index];
        replace(index, {
          state: 'done',
          ...(update.providerData !== undefined
            ? { providerData: update.providerData }
            : {}),
          ...(part.type === 'reasoning' ? { endedAt: now() } : {}),
        });
        break;
      }
      case 'tool-start':
        if (indexOfCall(update.toolCallId) < 0) {
          parts.push({
            id: createId(),
            type: 'tool-call',
            toolCallId: update.toolCallId,
            toolName: update.toolName,
            state: 'input-streaming',
            inputText: '',
            startedAt: now(),
            ...(update.providerExecuted ? { providerExecuted: true } : {}),
            ...(update.providerData !== undefined
              ? { providerData: update.providerData }
              : {}),
          });
        }
        break;
      case 'tool-delta': {
        const index = indexOfCall(update.toolCallId);
        const part = parts[index];
        if (part?.type === 'tool-call' && part.state === 'input-streaming') {
          setCall(index, { inputText: part.inputText + update.text });
        }
        break;
      }
      case 'tool-input': {
        let index = indexOfCall(update.toolCallId);
        if (index < 0) {
          if (!update.toolName) break;
          parts.push({
            id: createId(),
            type: 'tool-call',
            toolCallId: update.toolCallId,
            toolName: update.toolName,
            state: 'input-streaming',
            inputText: '',
            startedAt: now(),
            ...(update.providerExecuted ? { providerExecuted: true } : {}),
          });
          index = parts.length - 1;
        }
        const part = parts[index] as ChatToolCallPart;
        if (part.state !== 'input-streaming') break;
        setCall(index, {
          state: 'input-available',
          input: update.input,
          inputText: part.inputText || (JSON.stringify(update.input) ?? ''),
          // A start may leave out who runs the call; the complete input
          // says, and a provider-run call stays one.
          ...(update.providerExecuted ? { providerExecuted: true } : {}),
          ...(update.providerData !== undefined
            ? { providerData: patched(part.providerData, update.providerData) }
            : {}),
        });
        break;
      }
      case 'tool-approval': {
        const index = indexOfCall(update.toolCallId);
        const part = parts[index];
        if (part?.type !== 'tool-call' || part.approval) break;
        setCall(index, {
          approval: {
            id: update.approvalId,
            ...(update.reason ? { reason: update.reason } : {}),
            fromServer: true,
          },
          ...(update.providerData !== undefined
            ? { providerData: patched(part.providerData, update.providerData) }
            : {}),
        });
        break;
      }
      case 'tool-output':
      case 'tool-error':
      case 'tool-denied': {
        const index = indexOfCall(update.toolCallId);
        const part = parts[index];
        if (part?.type !== 'tool-call') break;
        if (
          part.state === 'denied' &&
          update.type === 'tool-denied' &&
          update.providerData !== undefined
        ) {
          // The server confirming the user's denial.
          setCall(index, {
            providerData: patched(part.providerData, update.providerData),
          });
          break;
        }
        if (
          part.state === 'output-available' ||
          part.state === 'output-error' ||
          part.state === 'denied'
        ) {
          // A result arrives once.
          break;
        }
        setCall(
          index,
          update.type === 'tool-output'
            ? {
                state: 'output-available',
                output: update.output,
                endedAt: now(),
              }
            : update.type === 'tool-error'
              ? {
                  state: 'output-error',
                  errorText: update.errorText,
                  endedAt: now(),
                }
              : {
                  state: 'denied',
                  endedAt: now(),
                  ...(part.approval
                    ? { approval: { ...part.approval, decision: 'denied' } }
                    : {}),
                  ...(update.providerData !== undefined
                    ? {
                        providerData: patched(
                          part.providerData,
                          update.providerData
                        ),
                      }
                    : {}),
                }
        );
        break;
      }
      case 'source': {
        const id = update.source.id ?? createId();
        parts.push({ ...update.source, id, type: 'source' });
        if (update.citedBy !== undefined) {
          const index = indexById(run.keys.get(update.citedBy));
          const part = parts[index];
          if (part?.type === 'text') {
            replace(index, { citations: [...(part.citations ?? []), id] });
          }
        }
        break;
      }
      case 'file':
        parts.push({
          ...update.file,
          id: update.file.id ?? createId(),
          type: 'file',
        });
        break;
      case 'data': {
        const index =
          update.id === undefined
            ? -1
            : parts.findIndex(
                part =>
                  part.type === 'data' &&
                  part.id === update.id &&
                  part.name === update.name
              );
        if (index >= 0) replace(index, { data: update.data });
        else {
          parts.push({
            id: update.id ?? createId(),
            type: 'data',
            name: update.name,
            data: update.data,
          });
        }
        break;
      }
      case 'step-start': {
        const last = parts[parts.length - 1];
        if (last && last.type !== 'step')
          parts.push({ id: createId(), type: 'step' });
        break;
      }
      case 'step-reset': {
        let at = parts.length;
        while (at > 0 && parts[at - 1].type !== 'step') at--;
        parts.splice(at);
        break;
      }
      case 'metadata':
        next.metadata = patched(
          'metadata' in next ? next.metadata : run.message.metadata,
          update.metadata
        );
        break;
      case 'finish':
        next.finishReason = update.reason;
        break;
      case 'error':
        run.error = {
          message: update.message,
          ...(update.code ? { code: update.code } : {}),
          retryable: update.retryable ?? true,
        };
        break;
      case 'abort':
        run.aborted = true;
        break;
      default:
        run.ended = true;
    }
  }
  run.message = {
    ...run.message,
    ...next,
    parts,
    status: run.message.status === 'pending' ? 'streaming' : run.message.status,
  };
}

/** How a response ended. */
export type ReplyOutcome = 'complete' | 'aborted' | 'error';

/**
 * Where a complete tool call goes once its reply ends: to a decision, to its
 * `execute` in the browser, or to wait for `addToolOutput`.
 */
export type ToolRoute = 'approval' | 'execute' | 'output';

const unfinished: Record<ReplyOutcome, string> = {
  complete: "The tool call's input didn't finish.",
  aborted: 'Stopped before the input finished.',
  error: 'The reply failed before the input finished.',
};

const unrun: Record<Exclude<ReplyOutcome, 'complete'>, string> = {
  aborted: 'Stopped before the tool ran.',
  error: 'The reply failed before the tool ran.',
};

/**
 * The reply once its response has ended. Text and reasoning still open are
 * closed. A tool call whose input never finished fails, as does, when the
 * reply was stopped or failed, any call still waiting. When it completed,
 * each new call the provider didn't run goes where `route` says, failing
 * closed: one the server asked a decision on always waits for one.
 */
export function settle(
  message: ChatMessage,
  outcome: ReplyOutcome,
  route: (part: ChatToolCallPart) => ToolRoute,
  createId: () => string,
  now: () => number
): ChatMessage {
  const parts = message.parts.map((part): ChatPart => {
    if (part.type === 'text' || part.type === 'reasoning') {
      if (part.state === 'done') return part;
      return part.type === 'reasoning'
        ? { ...part, state: 'done', endedAt: now() }
        : { ...part, state: 'done' };
    }
    if (part.type !== 'tool-call') return part;
    if (part.state === 'input-streaming') {
      return {
        ...part,
        state: 'output-error',
        errorText: unfinished[outcome],
        endedAt: now(),
      };
    }
    if (!isPending(part)) return part;
    if (outcome !== 'complete') {
      return {
        ...part,
        state: 'output-error',
        errorText: unrun[outcome],
        endedAt: now(),
      };
    }
    if (part.state !== 'input-available' || part.approval?.decision)
      return part;
    const where = part.approval ? 'approval' : route(part);
    if (where === 'approval') {
      return {
        ...part,
        state: 'awaiting-approval',
        approval: part.approval ?? { id: createId() },
      };
    }
    return where === 'execute' ? { ...part, state: 'running' } : part;
  });
  return {
    ...message,
    parts,
    status:
      outcome === 'complete'
        ? parts.some(isPending)
          ? 'awaiting-action'
          : 'done'
        : outcome === 'aborted'
          ? 'aborted'
          : 'error',
  };
}

/**
 * A reply that was waiting on the browser, given up on: when the user stops
 * it or moves on, every call still waiting fails, so the history stays one
 * a provider takes, and nothing is left to approve. A reply whose calls had
 * all just settled, about to go on, is stopped before it did.
 */
export function dropPending(
  message: ChatMessage,
  now: () => number
): ChatMessage {
  return {
    ...message,
    status: 'aborted',
    parts: message.parts.map(part =>
      isPending(part)
        ? {
            ...part,
            state: 'output-error',
            errorText:
              part.state === 'running'
                ? 'Stopped before the tool finished.'
                : 'Stopped before a decision was made.',
            endedAt: now(),
          }
        : part
    ),
  };
}
