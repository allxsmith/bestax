/**
 * The chat data model: messages made of ordered parts, the updates an adapter
 * turns a stream into, and the adapter contract. Everything here is a plain
 * object an app can store as JSON.
 */

/** Who wrote a message. */
export type ChatRole = 'user' | 'assistant' | 'system';

/**
 * Where a message is in its life. A reply starts `pending`, is `streaming`
 * while it arrives, and ends `done`, `error` or `aborted`, or
 * `awaiting-action` while a tool call in it waits for a decision or an
 * output. Each message keeps its own, so an old reply stays `error` or
 * `aborted` while the thread goes on.
 */
export type ChatMessageStatus =
  'pending' | 'streaming' | 'awaiting-action' | 'done' | 'error' | 'aborted';

/**
 * Why the model stopped: it finished (`stop`), ran out of tokens (`length`),
 * called tools (`tool-calls`), was filtered (`content-filter`), declined
 * (`refusal`), paused a long turn that a server tool was running, which the
 * route that runs it resumes (`paused`, Anthropic's `pause_turn`), or
 * something else.
 */
export type ChatFinishReason =
  | 'stop'
  | 'length'
  | 'tool-calls'
  | 'content-filter'
  | 'refusal'
  | 'paused'
  | 'other';

/** What went wrong with a message. */
export interface ChatMessageError {
  /** A sentence to show the reader. */
  message: string;
  /**
   * What went wrong, as a stable code an app can word for itself: an HTTP
   * status (`'429'`), a provider's error type (`'overloaded_error'`), or one
   * of the codes `ChatError` lists, such as `network` or `timeout`.
   */
  code?: string;
  /** Whether trying again, with `regenerate`, may work. */
  retryable?: boolean;
}

/** One message in a conversation. */
export interface ChatMessage<TMetadata = unknown> {
  /** Unique within the conversation. */
  id: string;
  /** Who wrote it. */
  role: ChatRole;
  /** What it holds, in the order it arrived. */
  parts: ChatPart[];
  /** Where it is in its life. */
  status: ChatMessageStatus;
  /**
   * The message this one follows, `null` for one that starts the
   * conversation. Left out, the message follows the one before it in the
   * array, so a plain array is a plain thread. Messages that share a parent
   * are branches: an edited question, or a regenerated reply. The hook
   * keeps what you set on a reply still streaming.
   */
  parentId?: string | null;
  /** When it was created, in milliseconds since the epoch. */
  createdAt?: number;
  /** Why the model stopped, on a reply. */
  finishReason?: ChatFinishReason;
  /** What went wrong, on a message whose status is `error`. */
  error?: ChatMessageError;
  /**
   * The app's own data. The hook never reads it, and keeps what you set
   * on a reply still streaming.
   */
  metadata?: TMetadata;
}

/** A piece of a message. */
export type ChatPart =
  | ChatTextPart
  | ChatReasoningPart
  | ChatToolCallPart
  | ChatSourcePart
  | ChatFilePart
  | ChatStepPart
  | ChatDataPart;

/** What every part has. */
export interface ChatPartBase {
  /** Unique within the message. */
  id: string;
  /**
   * What the adapter needs to send this part back exactly as it arrived,
   * such as a thinking block's signature. Keep it when storing a message,
   * and don't change it.
   */
  providerData?: unknown;
}

/** Text the model wrote, or the user's own words. */
export interface ChatTextPart extends ChatPartBase {
  /** Marks a text part. */
  type: 'text';
  /** The text, which grows while it streams. */
  text: string;
  /** `streaming` while more may arrive. */
  state: 'streaming' | 'done';
  /** The ids of the source parts this text cites. */
  citations?: string[];
}

/** The model's reasoning before it answers. */
export interface ChatReasoningPart extends ChatPartBase {
  /** Marks a reasoning part. */
  type: 'reasoning';
  /**
   * What the provider shows of the reasoning. It can be empty: some
   * providers send the block with no text.
   */
  text: string;
  /** `streaming` while more may arrive. */
  state: 'streaming' | 'done';
  /** When it started, in milliseconds since the epoch. */
  startedAt?: number;
  /** When it ended, for "Thought for 12s". */
  endedAt?: number;
  /** `true` when the provider sent the reasoning encrypted, with no text. */
  redacted?: boolean;
}

/** A decision on a tool call. */
export interface ChatToolApproval {
  /** The approval's id, the server's when it asked for one. */
  id: string;
  /** Why the call needs a decision, when the server said. */
  reason?: string;
  /** What the user decided, once they did. It's set once. */
  decision?: 'approved' | 'denied';
  /**
   * The input the user approved, when they changed it. It's what runs: the
   * model's own `input` on the part never changes.
   */
  input?: unknown;
  /** A note from the user, which the model sees with a denial. */
  note?: string;
  /**
   * `true` when the server asked for this decision (the AI SDK's stream
   * does). Approved with no edit and no `execute`, only such a call goes
   * back to the server to run; one the browser asked for runs in the
   * browser or waits for `addToolOutput`.
   */
  fromServer?: boolean;
}

/** The model asking to run a tool, and what came of it. */
export interface ChatToolCallPart extends ChatPartBase {
  /** Marks a tool call. */
  type: 'tool-call';
  /** The provider's id for the call. */
  toolCallId: string;
  /** The tool's name. */
  toolName: string;
  /**
   * `input-streaming` while the input arrives, `input-available` once it has
   * (and, after the reply, while the call waits for `addToolOutput`),
   * `awaiting-approval` while it waits for a decision, `running` once
   * approved and until its output arrives, then `output-available`,
   * `output-error` or `denied`.
   */
  state:
    | 'input-streaming'
    | 'input-available'
    | 'awaiting-approval'
    | 'denied'
    | 'running'
    | 'output-available'
    | 'output-error';
  /** The input as it streamed, raw. */
  inputText: string;
  /** The model's input, parsed once it's complete. It's never changed. */
  input?: unknown;
  /** What the tool returned. */
  output?: unknown;
  /** Why the call failed. */
  errorText?: string;
  /** The decision on the call, when it needs one. */
  approval?: ChatToolApproval;
  /** `true` when the provider ran the tool itself, such as a web search. */
  providerExecuted?: boolean;
  /** When the call started, in milliseconds since the epoch. */
  startedAt?: number;
  /** When its output or error arrived. */
  endedAt?: number;
}

/** Something the reply drew on. */
export interface ChatSourcePart extends ChatPartBase {
  /** Marks a source. */
  type: 'source';
  /** Where it is. Check it before making it a link. */
  url?: string;
  /** Its title, as the provider gave it. */
  title?: string;
  /** The passage cited. */
  quote?: string;
  /** Its media type, for a document rather than a page. */
  mediaType?: string;
}

/** A file in a message. */
export interface ChatFilePart extends ChatPartBase {
  /** Marks a file. */
  type: 'file';
  /** Where it is: a URL on the app's storage, or a `data:` URL. */
  url: string;
  /** Its media type, such as `image/png`. */
  mediaType: string;
  /** Its file name. */
  name?: string;
  /** Its size in bytes. */
  size?: number;
}

/** The start of a step, one call to the model, after the first. */
export interface ChatStepPart extends ChatPartBase {
  /** Marks a step. */
  type: 'step';
}

/** The app's own data, such as a task list, keyed by `name`. */
export interface ChatDataPart<T = unknown> extends ChatPartBase {
  /** Marks a data part. */
  type: 'data';
  /** What kind of data it is, such as `tasks`, which picks its renderer. */
  name: string;
  /** The data itself, untrusted like everything a reply holds. */
  data: T;
}

/**
 * One normalized piece of a stream, which an adapter's parser makes from the
 * provider's events. `key` names a text or reasoning part within the
 * response, and `toolCallId` a tool call.
 *
 * - `start`: the reply began.
 * - `part-start`, `delta`, `part-end`: a text or reasoning part opens, grows
 *   and closes, the end carrying what the adapter needs to send it back.
 * - `tool-start`, `tool-delta`, `tool-input`: a tool call begins, its input
 *   streams, and its input is complete and parsed.
 * - `tool-approval`: the server asks for a decision on a call.
 * - `tool-output`, `tool-error`, `tool-denied`: what came of a call.
 * - `source`, `file`, `data`: parts that arrive whole. A `data` update with
 *   an `id` replaces the data part with that id and name.
 * - `step-start`: another call to the model begins; `step-reset` drops the
 *   parts since the last step.
 * - `metadata`: the reply's `metadata`, laid over what it had one level
 *   deep, as a route sends it.
 * - `finish`: why the model stopped. `error`: the reply failed. `abort`: the
 *   server stopped it. `end`: the stream finished as it should.
 */
export type ChatUpdate =
  | { type: 'start'; messageId?: string }
  | {
      type: 'part-start';
      key: string;
      kind: 'text' | 'reasoning';
      providerData?: unknown;
      redacted?: boolean;
    }
  | { type: 'delta'; key: string; text: string }
  | { type: 'part-end'; key: string; providerData?: unknown }
  | {
      type: 'tool-start';
      toolCallId: string;
      toolName: string;
      providerExecuted?: boolean;
      providerData?: unknown;
    }
  | { type: 'tool-delta'; toolCallId: string; text: string }
  | {
      type: 'tool-input';
      toolCallId: string;
      input: unknown;
      /** Starts the call when no `tool-start` came first. */
      toolName?: string;
      providerExecuted?: boolean;
      providerData?: unknown;
    }
  | {
      type: 'tool-approval';
      toolCallId: string;
      approvalId: string;
      reason?: string;
      providerData?: unknown;
    }
  | { type: 'tool-output'; toolCallId: string; output: unknown }
  | { type: 'tool-error'; toolCallId: string; errorText: string }
  | { type: 'tool-denied'; toolCallId: string; providerData?: unknown }
  | {
      type: 'source';
      source: Omit<ChatSourcePart, 'type' | 'id'> & { id?: string };
      /** The key of the text part that cites it. */
      citedBy?: string;
    }
  | { type: 'file'; file: Omit<ChatFilePart, 'type' | 'id'> & { id?: string } }
  | { type: 'data'; name: string; id?: string; data: unknown }
  | { type: 'step-start' }
  | { type: 'step-reset' }
  | { type: 'metadata'; metadata: unknown }
  | { type: 'finish'; reason: ChatFinishReason }
  | { type: 'error'; message: string; code?: string; retryable?: boolean }
  | { type: 'abort' }
  | { type: 'end' };

/** One event from a stream: an SSE event, or a chunk of a text stream. */
export interface ChatStreamEvent {
  /** The SSE event type, `message` when the event named none. */
  event: string;
  /** The event's data, its `data` lines joined with newlines. */
  data: string;
  /** The last event id the stream set, or `''`. */
  id: string;
}

/**
 * A response parser: called with each event, it returns the updates the
 * event makes. Each response gets a fresh one, so it can keep state.
 */
export interface ChatStreamParser {
  (event: ChatStreamEvent): ChatUpdate[];
  /** Called once the body has ended, for anything the end itself means. */
  end?: () => ChatUpdate[];
}

/** What a request is for. */
export type ChatTrigger = 'send' | 'regenerate' | 'continue';

/** What an adapter builds a request from. */
export interface ChatRequestContext {
  /**
   * The visible branch, oldest first, ending where the reply goes: the
   * user's message for `send` and `regenerate`, and the reply itself, with
   * its tool results, for `continue`.
   */
  messages: ChatMessage[];
  /** What the request is for. */
  trigger: ChatTrigger;
  /** Extra fields from the hook's `body` option. */
  body?: Record<string, unknown>;
  /** The reply `regenerate` replaces. */
  messageId?: string;
}

/**
 * Reads a provider's wire format from your own server route. An adapter
 * builds the request and makes a parser for the response, and the hook does
 * the fetching, the byte decoding and the SSE framing.
 */
export interface ChatAdapter {
  /** `sse` parses server-sent events; `text` hands over each decoded chunk. */
  format: 'sse' | 'text';
  /** The URL and the fetch options for a request. */
  buildRequest(context: ChatRequestContext): { url: string; init: RequestInit };
  /** A fresh parser for one response. */
  createParser(): ChatStreamParser;
  /** Used in place of the global `fetch`, such as a scripted one. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /**
   * `true` when the request carries approval decisions to the server, which
   * runs an approved tool itself (the AI SDK's stream does).
   */
  sendsApprovals?: boolean;
  /**
   * The media types of the files the request can carry, each exact or a
   * `type/*` pattern, as an `<input>`'s `accept` lists them. Left out, any
   * file goes; empty, none does. The hook refuses any other file before it
   * sends, rather than drop it from the request.
   */
  accept?: readonly string[];
}
