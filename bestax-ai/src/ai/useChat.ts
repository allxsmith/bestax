import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import {
  applyUpdates,
  dropPending,
  isPending,
  type ReplyOutcome,
  type ReplyRun,
  settle,
  startRun,
  type ToolRoute,
} from './chat/reply';
import { runRequest } from './chat/request';
import {
  childrenOf,
  linkTo,
  type ParentKey,
  parentsOf,
  ROOT,
  type Selection,
  visiblePath,
} from './chat/tree';
import type {
  ChatAdapter,
  ChatFilePart,
  ChatMessage,
  ChatMessageStatus,
  ChatPart,
  ChatRequestContext,
  ChatToolCallPart,
} from './chat/types';
import { ChatError, createId } from './chat/util';

/** How the hook treats one tool the model may call. */
export interface ChatToolConfig {
  /**
   * Whether a call waits for the user's decision before it runs: `true`, or
   * a function of the call's input that returns `true` when this call
   * needs one. A tool that isn't listed in `tools` always waits, and so
   * does a call whose function throws or returns anything but `false`.
   * @defaultValue true
   */
  needsApproval?: boolean | ((input: unknown) => boolean);
  /**
   * Runs the tool in the browser with the input that was approved (the
   * user's edit, when they made one), and resolves with its output. It can
   * call your server. Without it, the call waits for `addToolOutput`, or,
   * when the server itself asked for the decision (an AI SDK route's
   * approval request) and the user made no edit, goes back to the server
   * once approved.
   */
  execute?: (
    input: unknown,
    options: { signal: AbortSignal }
  ) => Promise<unknown>;
}

/** What `send` and `edit` take: the text, and any files. */
export interface ChatInput<TMetadata = unknown> {
  /** The user's words. Empty, the message needs a file. */
  text: string;
  /** Files to attach, uploaded with `upload` first when it's given. */
  files?: File[];
  /** The app's own data for the user's message. */
  metadata?: TMetadata;
}

/** A file once it's stored, as `upload` resolves it. */
export type ChatUploadedFile = Omit<ChatFilePart, 'id' | 'type'>;

/** Options for useChat. */
export interface UseChatOptions<TMetadata = unknown> {
  /**
   * Reads your route's wire format: `anthropicAdapter`, `openAIAdapter`,
   * `aiSdkAdapter`, `textAdapter`, `sseAdapter`, or `scriptedAdapter` for a
   * chat with no server. It's read on each request, so it can change.
   */
  adapter: ChatAdapter;
  /**
   * Every message, every branch included, when you hold the history:
   * `onMessagesChange` gives you each new list to pass back. While a reply
   * streams that's about once a frame. Leave out a reply you've taken, or
   * a call whose tool is running, and it stops; a reply you haven't taken
   * yet streams on.
   */
  messages?: ChatMessage<TMetadata>[];
  /** The messages to start with, when the hook holds the history. */
  defaultMessages?: ChatMessage<TMetadata>[];
  /**
   * Called with every message, all branches, each time they change: at
   * most once a frame while a reply streams, and at once when it ends.
   */
  onMessagesChange?: (messages: ChatMessage<TMetadata>[]) => void;
  /**
   * The tools the browser knows, by name: whether each call needs a
   * decision, and how to run it here. A tool that isn't listed always
   * waits for a decision.
   */
  tools?: Record<string, ChatToolConfig>;
  /**
   * Stores a file the user attached, such as on your own storage, and
   * resolves where it is. Without it a file becomes a `data:` URL, which
   * suits a demo but makes every request carry the whole file, and one over
   * 5 MB fails.
   */
  upload?: (
    file: File,
    options: { signal: AbortSignal }
  ) => Promise<ChatUploadedFile>;
  /**
   * Extra fields for each request's body, or a function that returns them
   * when the request is made. Your route decides what to trust: a model or
   * a system prompt from the browser is anyone's to change.
   */
  body?: Record<string, unknown> | (() => Record<string, unknown>);
  /**
   * Called when a reply's stream has finished, with the reply, also when
   * it waits on a tool call. Not called when it fails or is stopped,
   * including when `onMessagesChange`, seeing the finished reply, stops the
   * chat or starts another turn.
   */
  onFinish?: (message: ChatMessage<TMetadata>) => void;
  /**
   * Called when a request fails, or a send is refused, with why. Its `code`
   * says what happened in a way an app can word for itself.
   */
  onError?: (error: ChatError) => void;
  /** Makes the id of each new message and part. */
  generateId?: () => string;
  /**
   * How many times a request is tried again after a network failure, a
   * 408, a 429 or a 5xx, before any of its reply has arrived. Once a reply
   * has started, trying again is up to the user, with `regenerate`. A
   * reply going on, sent back with its new tool results or decisions, is
   * never tried again, since the server may have acted on them before it
   * failed. A new message's request is, though its history holds results
   * from earlier turns.
   * @defaultValue 2
   */
  maxRetries?: number;
  /**
   * Milliseconds the server may take to answer, and then a reply may go
   * without a byte, before it fails, or `0` for no limit.
   * @defaultValue 0
   */
  idleTimeout?: number;
  /**
   * How many times in a row a reply goes back to the model by itself, after
   * tools that needed no decision ran in the browser. When it's reached,
   * the reply ends there, `done`, with those tools' results recorded, and
   * the next message the user sends carries them. Each message the user
   * sends, and each decision or output they give, starts the count again.
   * It stops a model that keeps calling tools from looping on its own.
   * @defaultValue 5
   */
  maxSteps?: number;
}

/**
 * Where the conversation is: `submitted` once a request is sent,
 * `streaming` while its reply arrives, `awaiting-action` while a tool call
 * waits for a decision or an output, `error` after a request fails, and
 * `idle` otherwise.
 */
export type ChatStatus =
  'idle' | 'submitted' | 'streaming' | 'awaiting-action' | 'error';

/** A decision on a tool call. */
export interface ChatToolDecision {
  /** `true` to run the call, `false` to tell the model it may not. */
  approved: boolean;
  /**
   * The input to run instead of the model's, when the user changed it. It
   * goes in the approval, never over the model's input. With no `execute`
   * for the tool, an approved call with an edit waits for `addToolOutput`,
   * since no adapter can hand an edit to a server's own tool runner.
   */
  input?: unknown;
  /** A note from the user, which the model sees with a denial. */
  note?: string;
}

/** What useChat returns. */
export interface UseChatResult<TMetadata = unknown> {
  /** The visible branch, oldest first. */
  messages: ChatMessage<TMetadata>[];
  /** Where the conversation is. */
  status: ChatStatus;
  /**
   * Why the last request failed, or the last send was refused, until the
   * next one or `clearError`. Its `code` is stable, for an app that words
   * errors itself; its `message` is English.
   */
  error: ChatError | undefined;
  /**
   * Adds the user's message and a reply to the end of the visible branch,
   * and streams the reply. A reply still streaming is stopped first, and
   * tool calls still waiting are given up on. A message with no text and
   * no file sends nothing, and a file the adapter can't carry is refused,
   * with `error` naming it, before anything stops.
   */
  send: (input: string | ChatInput<TMetadata>) => Promise<void>;
  /**
   * Stops the reply: it keeps what arrived, closed, and becomes `aborted`.
   * Waiting on tool calls, it gives them up.
   */
  stop: () => void;
  /**
   * Writes a new reply beside the given one (or the last visible one), as a
   * branch, and switches to it. Given a user message, it writes a new reply
   * to it.
   */
  regenerate: (messageId?: string) => Promise<void>;
  /**
   * Adds an edited copy of a user message beside it, as a branch, switches
   * to it and streams a reply. The original stays. Files carry over unless
   * the edit brings its own.
   */
  edit: (
    userMessageId: string,
    input: string | Omit<ChatInput<TMetadata>, 'metadata'>
  ) => Promise<void>;
  /**
   * Where a message sits among the messages that share its parent: its
   * index and their count, for a "2 / 3" branch picker.
   */
  getBranches: (messageId: string) => { index: number; count: number };
  /** Shows the branch at `index` among the message's siblings. */
  switchBranch: (messageId: string, index: number) => void;
  /**
   * Records the user's decision on a tool call waiting for one. A call that
   * isn't waiting for one, such as one whose input is still arriving, is
   * left as it is, and a decision applies once. Approved, the call runs;
   * denied, the model is told. Once no call waits, the reply goes on.
   *
   * It goes to the call on the branch on screen. A call on another branch
   * needs its reply's id as `messageId`: two replies can hold calls with
   * one id, such as branches restored from storage.
   */
  respond: (
    toolCallId: string,
    decision: ChatToolDecision,
    messageId?: string
  ) => void;
  /**
   * Records a tool call's output, or why it failed, for a call that waits
   * for one: one that needs no decision, or one that was approved. A call
   * still waiting for a decision is left as it is. Once no call waits, the
   * reply goes on. Like `respond`, it goes to the call on the branch on
   * screen, or in the reply `messageId` names.
   */
  addToolOutput: (
    toolCallId: string,
    result: { output: unknown } | { errorText: string },
    messageId?: string
  ) => void;
  /**
   * Replaces every message, all branches, as `onMessagesChange` reports. A
   * reply it drops stops streaming, and a tool running for a call it drops
   * stops. A reply still streaming keeps the `metadata` and `parentId` you
   * set on it here, while its parts and status stay the hook's to write. A function that
   * changes the history itself while it runs runs again on the history as
   * it then stands, so both changes hold, and one that changes it on that
   * run too throws, since what it returns would undo that change. Drop the
   * question a turn began
   * with, or move its reply off it, before its request goes out, and the
   * reply becomes `aborted` with nothing sent.
   */
  setMessages: (
    next:
      | ChatMessage<TMetadata>[]
      | ((previous: ChatMessage<TMetadata>[]) => ChatMessage<TMetadata>[])
  ) => void;
  /** Clears `error`, and a `status` of `error` with it. */
  clearError: () => void;
}

/** The largest file that becomes a `data:` URL when there's no `upload`. */
const DATA_URL_LIMIT = 5 * 1024 * 1024;

/** A file as a `data:` URL, when there's no `upload` to store it. */
async function inline(file: File): Promise<ChatUploadedFile> {
  if (file.size > DATA_URL_LIMIT) {
    throw new ChatError(
      `${file.name} is over 5 MB. Pass \`upload\` to store files before sending them.`,
      'file-too-large',
      false
    );
  }
  return {
    url: await readDataUrl(file),
    mediaType: file.type || 'application/octet-stream',
    name: file.name,
    size: file.size,
  };
}

const useClientLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

const now = () => Date.now();

/** Whether a message's status is one it ends in. */
const settled = (status: ChatMessageStatus) =>
  status === 'done' || status === 'error' || status === 'aborted';

const isAbort = (error: unknown) => (error as Error)?.name === 'AbortError';

const asError = (error: unknown) =>
  error instanceof Error ? error : new Error(String(error));

/** A call with its result: an output, or an error the model reads. */
const resultPart = (
  part: ChatToolCallPart,
  result: { output: unknown } | { errorText: string }
): ChatToolCallPart =>
  'errorText' in result
    ? {
        ...part,
        state: 'output-error',
        errorText: result.errorText,
        endedAt: now(),
      }
    : {
        ...part,
        state: 'output-available',
        output: result.output,
        endedAt: now(),
      };

/**
 * `message` with the app's own fields of a reply from `from`: its
 * `metadata` and its place in the tree, which the app may change while the
 * engine writes the rest.
 */
const withOwnFields = (
  message: ChatMessage,
  from: ChatMessage
): ChatMessage => {
  const { parentId: _old, ...rest } = message;
  return {
    ...rest,
    metadata: from.metadata,
    ...(from.parentId === undefined ? {} : { parentId: from.parentId }),
  };
};

/**
 * Records on `run` what a request's building or reading threw: the runner
 * reports what fetching and reading did as a ChatError, and anything else
 * is code that threw building the request or handling the reply, the app's
 * among it, which no retry fixes.
 */
const failed = (run: ReplyRun, error: unknown) => {
  const reason =
    error instanceof ChatError
      ? error
      : new ChatError(asError(error).message, 'unexpected', false);
  run.error = {
    message: reason.message,
    code: reason.code,
    retryable: reason.retryable,
  };
};

/** The error a turn that ended with `outcome` reports, if it failed. */
const failure = (run: ReplyRun, outcome: ReplyOutcome) =>
  outcome === 'error' && run.error
    ? new ChatError(
        run.error.message,
        run.error.code ?? 'stream',
        Boolean(run.error.retryable)
      )
    : undefined;

/**
 * Whether a media type is one an adapter's `accept` list takes. Media
 * types take any case, as an `<input>`'s `accept` does.
 */
const accepts = (accept: readonly string[], type: string) => {
  const media = type.toLowerCase();
  return accept.some(item => {
    const entry = item.toLowerCase();
    return entry.endsWith('/*')
      ? media.startsWith(entry.slice(0, -1))
      : entry === media;
  });
};

/** A file as a `data:` URL. */
function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(
        new ChatError(`Couldn't read ${file.name}.`, 'file-unreadable', false)
      );
    reader.readAsDataURL(file);
  });
}

/** A frame, or a timeout where there are no frames. */
const frame = {
  request: (callback: () => void): (() => void) => {
    if (typeof requestAnimationFrame === 'function') {
      const id = requestAnimationFrame(callback);
      return () => cancelAnimationFrame(id);
    }
    const id = setTimeout(callback, 16);
    return () => clearTimeout(id);
  },
};

/** The state setters the engine drives. */
interface Setters {
  setOwn: (messages: ChatMessage[]) => void;
  setSelected: (selected: Selection) => void;
  setStatus: (status: ChatStatus) => void;
  setError: (error: ChatError | undefined) => void;
}

/**
 * A tool running in the browser: its controller, the reply and call it
 * runs for, and whether it ran with no decision, so its result goes on by
 * itself and counts toward `maxSteps`.
 */
interface Running {
  controller: AbortController;
  replyId: string;
  toolCallId: string;
  automatic: boolean;
}

/** The key a running tool is held under: two replies can reuse a call id. */
const callKey = (replyId: string, toolCallId: string) =>
  `${replyId}\u0000${toolCallId}`;

/** The request in flight: its controller, and the reply it writes. */
interface Active {
  controller: AbortController;
  run: ReplyRun;
  /**
   * The approved calls the request handed the server to run, as recorded
   * when it was sent, so the reply settles by what was sent rather than by
   * options that may have changed since.
   */
  serverCalls: ReadonlySet<string>;
}

/**
 * The hook's working state, which callbacks read between renders: the
 * newest list (ahead of a render, while a reply streams), the request in
 * flight, and the tools running in the browser.
 */
class ChatEngine {
  options: UseChatOptions;
  list: ChatMessage[];
  /** The caller's history as the engine last took it, to tell a new one. */
  seen: ChatMessage[];
  selected: Selection = new Map();
  mounted = false;
  active: Active | null = null;
  cancelFrame: (() => void) | null = null;
  uploads: AbortController | null = null;
  /** The tools running in the browser, by reply and call (`callKey`). */
  running = new Map<string, Running>();
  /** The status last set, which `clearError` reads. */
  current: ChatStatus = 'idle';
  /** Replies sent back by themselves since the user last acted. */
  autoSteps = 0;
  /**
   * The replies whose waiting calls include one the user acted on, by
   * deciding or by giving its output. Such a reply goes on once its last
   * call ends, whichever ends last.
   */
  acted = new Set<string>();
  /**
   * Who owns the conversation: every stop (`halt`), every new turn
   * (`begin`), and a history change that drops or settles a reply something
   * works on, takes the next number. A step that runs the app's code notes
   * the number first and checks it after, and does nothing more once it's
   * changed: no other callback, no id and no registration. Before it runs
   * the app's code it has made its own changes, so a callback that throws
   * leaves nothing of the engine's undone.
   */
  epoch = 0;

  private readonly set: Setters;

  constructor(set: Setters, options: UseChatOptions, list: ChatMessage[]) {
    this.set = set;
    this.options = options;
    this.list = list;
    this.seen = list;
  }

  /** The options the newest commit passed, until the engine next takes them. */
  latest?: UseChatOptions;

  /**
   * Keeps the options a committed render passes. The hook calls it from an
   * insertion effect, which React runs in the commit before any layout
   * effect in the tree, a child's included, and only for a render that
   * commits. So an action a child's layout effect takes builds on what the
   * caller passes now (every action takes them first, `sync`), and a render
   * React throws away, such as a transition's that hasn't committed, never
   * reaches the engine.
   */
  receive(options: UseChatOptions) {
    this.latest = options;
  }

  /**
   * Takes the options the newest commit passed, if it hasn't yet, and the
   * history with them when the caller holds it. The hook's own history and
   * branch choices are the engine's, and a render can be behind them, such
   * as an urgent one while a change made in a transition waits, so taking
   * what it had would undo that change.
   */
  sync() {
    const options = this.latest;
    if (!options) return;
    this.latest = undefined;
    // What the caller had: all of the hook's own history, while it held it.
    const before = this.options.messages ? this.seen : this.list;
    this.options = options;
    const list = options.messages;
    if (!list) return;
    this.seen = list;
    if (list === before) return;
    // A reply the caller had taken, and now leaves out, is one they
    // dropped. One they haven't taken yet may still be on its way to them.
    const stopped = this.reconcile(list, id =>
      before.some(message => message.id === id)
    );
    this.adopt(list);
    this.list = list;
    // What it stops is told last, once the history is in. An action takes
    // the history first, before it notes its epoch, so a turn an abort
    // listener starts here comes before the action, not inside it.
    for (const controller of stopped) controller.abort();
  }

  /**
   * Takes the app's own fields of the reply in flight from `list`, a
   * history the app set: its parts and status are the engine's to write,
   * but its `metadata` and its place in the tree are the app's, and it
   * streams on with them.
   */
  adopt(list: ChatMessage[]) {
    const active = this.active;
    const kept = active && list.find(m => m.id === active.run.message.id);
    if (active && kept) {
      active.run.message = withOwnFields(active.run.message, kept);
    }
  }

  /** Whether a step that noted `epoch` still owns the conversation. */
  owns(epoch: number) {
    return this.mounted && this.epoch === epoch;
  }

  /**
   * The reply with `id` as the list now holds it, if the step that noted
   * `epoch` still owns the conversation and the reply is still `status`:
   * what a step checks after any callback it ran, before it publishes a
   * status, calls another callback, starts a tool or goes on.
   */
  holds(
    epoch: number,
    id: string,
    status: ChatMessage['status']
  ): ChatMessage | undefined {
    if (!this.owns(epoch)) return undefined;
    const message = this.list.find(entry => entry.id === id);
    return message?.status === status ? message : undefined;
  }

  /**
   * Fits the engine to a new history: what it no longer holds stops. It
   * returns the request and tools to tell to stop, which the caller does
   * once it has applied the history, since their abort listeners are the
   * app's code, and a change one makes comes after this one.
   */
  reconcile(
    list: ChatMessage[],
    dropped: (id: string) => boolean
  ): AbortController[] {
    const stopped: AbortController[] = [];
    // A reply something works on, the one in flight or one waiting on the
    // browser, that the new list drops or settles: whatever works on it
    // stops owning the conversation.
    const working = this.list.filter(
      message =>
        message.id === this.active?.run.message.id ||
        message.status === 'awaiting-action'
    );
    if (
      working.some(message => {
        const now = list.find(entry => entry.id === message.id);
        return dropped(message.id) && now?.status !== message.status;
      })
    ) {
      this.epoch++;
      // A send still uploading would find the conversation taken and give
      // up; it stops now, so nothing waits on it.
      if (this.uploads) {
        stopped.push(this.uploads);
        this.uploads = null;
      }
    }
    const active = this.active;
    if (active) {
      const { id } = active.run.message;
      // The reply in flight, left out or marked done, failed or stopped:
      // its request and the frame it would write stop with it.
      const now = list.find(message => message.id === id);
      if (dropped(id) && (!now || settled(now.status))) {
        stopped.push(active.controller);
        this.active = null;
        this.cancelFrame?.();
        this.cancelFrame = null;
      }
    }
    for (const [key, entry] of this.running) {
      const holds = list.some(
        message =>
          message.id === entry.replyId &&
          message.status === 'awaiting-action' &&
          message.parts.some(
            part =>
              part.type === 'tool-call' &&
              part.toolCallId === entry.toolCallId &&
              part.state === 'running'
          )
      );
      if (!holds) {
        stopped.push(entry.controller);
        this.running.delete(key);
      }
    }
    // A status that waited on what's gone waits on what's left.
    if (this.current !== 'idle' && this.current !== 'error') this.rest(list);
    return stopped;
  }

  mount() {
    this.mounted = true;
    return () => {
      this.mounted = false;
      this.cancelFrame?.();
      this.cancelFrame = null;
      this.active?.controller.abort();
      this.active = null;
      this.uploads?.abort();
      for (const entry of this.running.values()) entry.controller.abort();
      this.running.clear();
    };
  }

  /** A new id. `generateId` is the app's code: see `ids`. */
  id = () => (this.options.generateId ?? createId)();

  /**
   * `count` new ids for the step that noted `epoch`, or none once the step
   * loses the conversation on the way: no id is made after `generateId`
   * stops the chat or starts a turn.
   */
  ids(epoch: number, count: number): string[] | undefined {
    const out: string[] = [];
    while (out.length < count) {
      out.push(this.id());
      if (!this.owns(epoch)) return undefined;
    }
    return out;
  }

  /**
   * Puts `next` in place and tells the app, and says whether nothing that
   * `onMessagesChange` did took the conversation over. A step makes its own
   * changes, the status and what it registers, before it commits, so the
   * callback finds them whole and an error it throws leaves none undone.
   */
  commit(next: ChatMessage[]): boolean {
    const epoch = this.epoch;
    this.list = next;
    if (!this.mounted) return false;
    if (this.options.messages === undefined) this.set.setOwn(next);
    this.options.onMessagesChange?.(next);
    return this.owns(epoch);
  }

  status(status: ChatStatus) {
    this.current = status;
    if (this.mounted) this.set.setStatus(status);
  }

  /**
   * The status once a reply settles that isn't the one in flight, or once
   * nothing is: a request or a send's upload still in flight keeps its
   * own; otherwise it's `awaiting-action` while a reply in `list`, the
   * history as the step leaves it, waits on the browser, and `idle` when
   * none does.
   */
  rest(list: ChatMessage[] = this.list) {
    if (this.active || this.uploads) return;
    this.status(
      list.some(message => message.status === 'awaiting-action')
        ? 'awaiting-action'
        : 'idle'
    );
  }

  /**
   * Reports a failure that came before any request. A refused file leaves
   * a reply that's streaming, and its status, as they are.
   */
  fail(reason: ChatError, status: ChatStatus) {
    this.set.setError(reason);
    this.status(status);
    this.options.onError?.(reason);
  }

  /**
   * An error for the first file the adapter can't carry, if any: a `File`,
   * or a file part an edit carries over.
   */
  refused(files: { name?: string; type: string }[]): ChatError | undefined {
    const { accept } = this.options.adapter;
    const file = accept && files.find(entry => !accepts(accept, entry.type));
    if (!file) return undefined;
    const name = file.name ?? 'A file';
    return new ChatError(
      accept!.length
        ? `${name} can't be sent: this chat takes ${accept!.join(', ')}.`
        : `${name} can't be sent: this chat takes no files.`,
      'file-refused',
      false
    );
  }

  select(parent: ParentKey, child: string) {
    this.selected = new Map(this.selected).set(parent, child);
    if (this.mounted) this.set.setSelected(this.selected);
  }

  /** The list with `message` in place of the one with its id. */
  replaced(message: ChatMessage): ChatMessage[] | undefined {
    const at = this.list.findIndex(entry => entry.id === message.id);
    if (at < 0) return undefined;
    const next = this.list.slice();
    next[at] = message;
    return next;
  }

  /**
   * The messages from the start of the conversation to `id`, inclusive, in
   * `list`, the history unless another is given.
   */
  pathTo(id: ParentKey, list = this.list): ChatMessage[] {
    const parents = parentsOf(list);
    const byId = new Map<ParentKey, ChatMessage>(
      list.map(message => [message.id, message])
    );
    const path: ChatMessage[] = [];
    let at = id;
    // No path is longer than the list: a `parentId` cycle in stored
    // messages would otherwise go round for ever.
    for (let n = 0; n < list.length && byId.has(at); n++) {
      const message = byId.get(at)!;
      path.unshift(message);
      at = parents.get(message.id)!;
    }
    return path;
  }

  /**
   * What a new reply answers: the messages before it on its path, as the
   * list holds them when its request is built, so a change the app made
   * to the history since the turn began, such as moving the reply, is in.
   */
  asked(id: string): ChatMessage[] {
    return this.pathTo(id).slice(0, -1);
  }

  body(): Record<string, unknown> | undefined {
    const { body } = this.options;
    return typeof body === 'function' ? body() : body;
  }

  flush = () => {
    this.cancelFrame = null;
    // A frame is only ever asked for while a request is in flight, and
    // cancelled when it ends. A reply the caller hasn't taken yet waits
    // for them; one they dropped was stopped when they did.
    const next = this.replaced(this.active!.run.message);
    if (next) this.commit(next);
  };

  /** Where a complete tool call goes when its reply ends. */
  route = (part: ChatToolCallPart): ToolRoute => {
    const tool = this.options.tools?.[part.toolName];
    if (!tool) return 'approval';
    let needs: boolean;
    try {
      needs =
        typeof tool.needsApproval === 'function'
          ? tool.needsApproval(part.input) !== false
          : tool.needsApproval !== false;
    } catch {
      // A check that throws can't clear a call.
      needs = true;
    }
    if (needs) return 'approval';
    return tool.execute ? 'execute' : 'output';
  };

  /**
   * Whether an approved call goes to the server to run: the server asked
   * for the decision, `adapter` carries decisions back, and the user made no
   * edit, with no `execute` to run it here.
   */
  serverRuns(part: ChatToolCallPart, adapter: ChatAdapter): boolean {
    const approval = part.approval;
    return (
      part.state === 'running' &&
      approval?.decision === 'approved' &&
      approval.fromServer === true &&
      !('input' in approval) &&
      !this.options.tools?.[part.toolName]?.execute &&
      adapter.sendsApprovals === true
    );
  }

  /**
   * Whether a call waits on the browser. An approved call the server will
   * run waits on the next request instead.
   */
  waitsHere(part: ChatPart): boolean {
    return isPending(part) && !this.serverRuns(part, this.options.adapter);
  }

  /**
   * Makes `message` the reply in flight, before anything is committed, so a
   * callback the commit runs (`onMessagesChange` calling `stop`) finds it
   * and stops it. Its caller has stopped any request already in flight: one
   * request at a time. It's a new turn, so it takes the next epoch, and a
   * step that noted the last one, such as a reply going on whose stop let
   * another start inside it, finds it changed and leaves this one be.
   * `launch` is the one caller.
   */
  begin(message: ChatMessage): Active {
    this.epoch++;
    const active: Active = {
      controller: new AbortController(),
      run: startRun(message),
      serverCalls: new Set(),
    };
    this.active = active;
    this.set.setError(undefined);
    this.status('submitted');
    return active;
  }

  /**
   * Starts the turn that writes `reply`, the answer to the question on its
   * path in `list` if there is one: registers it, selects the branch it
   * opens, puts `list` in place and tells the app, then sends what
   * `context` builds.
   * A callback that stops the chat finds the turn registered and stops it.
   * One that throws fails the turn, so no reply is left pending with no
   * request, and the error goes on to the caller, synchronously: only the
   * request runs after the first await.
   */
  launch(
    reply: ChatMessage,
    list: ChatMessage[],
    context: () => Omit<ChatRequestContext, 'body'>,
    select?: [ParentKey, string]
  ) {
    // The question it answers, which the request must still hold: the
    // nearest one before it.
    const question = this.pathTo(reply.id, list)
      .filter(message => message.role === 'user')
      .pop()?.id;
    const active = this.begin(reply);
    // Selected before the commit, whose callback may start a turn of its
    // own that a later selection would hide.
    if (select) this.select(...select);
    try {
      this.commit(list);
    } catch (error) {
      if (this.active === active) {
        const reason = new ChatError(
          asError(error).message,
          'unexpected',
          false
        );
        active.run.error = {
          message: reason.message,
          code: reason.code,
          retryable: false,
        };
        this.finish(active, 'error', reason);
      }
      throw error;
    }
    return this.dispatch(active, question, context);
  }

  /**
   * Sends the request for the reply `begin` registered, unless something
   * stopped it since. `question` is the one the reply answers, if one comes
   * before it. Up to the request it runs synchronously, so an error the
   * app's code throws ending the turn there reaches the action that
   * started it, as one the turn's commit throws does.
   */
  dispatch(
    active: Active,
    question: string | undefined,
    context: () => Omit<ChatRequestContext, 'body'>
  ): Promise<void> | undefined {
    if (this.active !== active || !this.mounted) return undefined;
    const { run } = active;
    // The app's code may have taken the question away, or moved the reply
    // off it, without taking the conversation. The turn has nothing to
    // answer then, so it ends the way a history change ends one, as
    // stopped: nothing failed, and trying again can't help. A reply with no
    // question before it as the turn began, such as a greeting the app
    // added, had none to lose.
    const lost = () =>
      question !== undefined &&
      !this.pathTo(run.message.id).some(message => message.id === question);
    let request: ChatRequestContext | undefined;
    let built: { url: string; init: RequestInit } | undefined;
    let outcome: ReplyOutcome | undefined;
    try {
      // `body` is the app's callback too: send only if it left this
      // request registered.
      const body = this.body();
      // The request is built from the list as it stands once `body` has
      // run, so it carries what the app's code changed. The adapter's
      // `buildRequest` can be the app's code too: one that changed the
      // history without taking the conversation builds again, once, on
      // the history as it then stands, so its change is in. A change the
      // second build makes is in the history, for the next request, but
      // not in this one, so one that changes it every time still sends.
      for (let pass = 0; pass < 2 && !outcome; pass++) {
        if (this.active !== active) return undefined;
        if (lost()) outcome = 'aborted';
        else {
          const list = this.list;
          request = { ...context(), body };
          built = this.options.adapter.buildRequest(request);
          if (this.list === list) break;
        }
      }
      // Each build is checked after, the last one too: a question it took
      // away ends the turn, whichever pass it came on.
      if (!outcome && this.active === active && lost()) outcome = 'aborted';
    } catch (error) {
      // One that stopped the chat first has had the reply settled by the
      // stop, and its error goes on. Otherwise the turn fails: it threw
      // building the request, which no retry fixes.
      if (this.active !== active) throw error;
      outcome = 'error';
      failed(run, error);
    }
    if (this.active !== active) return undefined;
    if (outcome) {
      this.finish(active, outcome, failure(run, outcome));
      return undefined;
    }
    return this.stream(active, request!, built!);
  }

  /**
   * Streams the reply for `request`, sent as `built`, records what the
   * request hands the server, and ends the turn.
   */
  async stream(
    active: Active,
    request: ChatRequestContext,
    built: { url: string; init: RequestInit }
  ) {
    const { run, controller } = active;
    const { adapter } = this.options;
    let streaming = false;
    let outcome: ReplyOutcome = 'complete';
    const last = request.messages[request.messages.length - 1];
    if (last?.role === 'assistant') {
      active.serverCalls = new Set(
        last.parts
          .filter(
            (part): part is ChatToolCallPart =>
              part.type === 'tool-call' && this.serverRuns(part, adapter)
          )
          .map(part => part.toolCallId)
      );
    }
    try {
      await runRequest({
        adapter,
        request: built,
        trigger: request.trigger,
        signal: controller.signal,
        maxRetries: Math.max(this.options.maxRetries ?? 2, 0),
        idleTimeout: Math.max(this.options.idleTimeout ?? 0, 0),
        onUpdates: updates => {
          if (this.active !== active) return false;
          // A part's id is the app's `generateId`: none once a call of it
          // has let go of this request.
          applyUpdates(
            run,
            updates,
            () => (this.active === active ? this.id() : ''),
            now
          );
          // One of those ids may have stopped the chat.
          if (this.active !== active) return false;
          if (!streaming) {
            streaming = true;
            this.status('streaming');
          }
          if (!this.cancelFrame) this.cancelFrame = frame.request(this.flush);
          return true;
        },
      });
      if (run.error) outcome = 'error';
      else if (run.aborted) outcome = 'aborted';
      else if (!run.ended) {
        outcome = 'error';
        run.error = {
          message: 'The reply ended before it was complete.',
          code: 'incomplete',
          retryable: true,
        };
      }
    } catch (error) {
      // A stop only when this request was stopped: an `AbortError` of the
      // app's own, from a parser or a fetch, is a failure. The runner
      // reports a stop as one wherever it lands, an error response's body
      // included, so any other error once the conversation was taken is
      // code that took it and then threw, such as a parser or an id that
      // stopped the chat: the reply is settled, and its error goes on.
      if (isAbort(error) && controller.signal.aborted) outcome = 'aborted';
      else if (this.active !== active) throw error;
      else {
        outcome = 'error';
        failed(run, error);
      }
    }
    if (this.active === active) {
      this.finish(active, outcome, failure(run, outcome));
    }
  }

  /**
   * Ends the request in flight: its reply settles and the list commits.
   * The engine's own changes come first (the request let go, the status,
   * the error, the tools to run), then the app's callbacks, each only while
   * none before it took the conversation over.
   */
  finish(active: Active, outcome: ReplyOutcome, failure?: ChatError) {
    const { run } = active;
    this.cancelFrame?.();
    this.cancelFrame = null;
    // `settle` calls `needsApproval` for each call, and each may stop the
    // chat or replace the history. The request stays registered until it
    // returns, so a stop finds it and settles it as stopped, and this step
    // leaves it at that. Once it's no longer registered, no call is asked
    // and none is routed to an approval, whose id is the app's
    // `generateId` too: the settlement left over is thrown away.
    const owned = () => this.active === active;
    const route = (part: ChatToolCallPart): ToolRoute => {
      if (!owned()) return 'output';
      const where = this.route(part);
      return owned() ? where : 'output';
    };
    const settled = (how: ReplyOutcome) =>
      settle(
        how === 'error' ? { ...run.message, error: run.error } : run.message,
        how,
        route,
        this.id,
        now
      );
    let message: ChatMessage;
    try {
      message = settled(outcome);
    } catch (error) {
      // `generateId` threw making an approval's id: the reply fails, and
      // no other id is asked for it. One that stopped the chat first has
      // had the reply settled by the stop, and its error goes on.
      if (!owned()) throw error;
      outcome = 'error';
      failure = new ChatError(asError(error).message, 'unexpected', false);
      run.error = {
        message: failure.message,
        code: failure.code,
        retryable: false,
      };
      message = settled('error');
    }
    if (!owned()) return;
    this.active = null;
    // The app's own fields, its data and its place in the tree, as it last
    // set them on the reply in flight, which the callbacks settling ran
    // may have done.
    message = withOwnFields(message, run.message);
    if (outcome === 'complete') {
      // An approved call the request handed the server, still with no
      // result once its response is over, has nothing left to wait for.
      const parts = message.parts.map(part =>
        isPending(part) && active.serverCalls.has(part.toolCallId)
          ? {
              ...part,
              state: 'output-error' as const,
              errorText: "The server didn't return this call's result.",
              endedAt: now(),
            }
          : part
      );
      message = {
        ...message,
        parts,
        status: parts.some(isPending) ? 'awaiting-action' : 'done',
      };
    }
    const next = this.replaced(message);
    if (!next) {
      // The caller dropped the reply, so nothing it holds runs or reports.
      this.rest();
      return;
    }
    // A failed request says so. Otherwise the chat rests by the whole
    // history, so another reply still waiting, on a tool running for it,
    // say, keeps it `awaiting-action`.
    if (outcome === 'error') this.status('error');
    else this.rest(next);
    if (failure) this.set.setError(failure);
    if (outcome === 'complete') {
      // Registered now, so a callback below that stops the chat or drops
      // the call stops the tool too; each runs on the next microtask.
      for (const part of message.parts) {
        if (part.type !== 'tool-call') continue;
        const tool =
          part.state === 'running' && !part.approval
            ? this.options.tools?.[part.toolName]?.execute
            : undefined;
        if (tool) this.execute(message.id, part, part.input, tool, true);
      }
    }
    const epoch = this.epoch;
    this.commit(next);
    // `onFinish` gets the reply as the history then holds it, with what
    // the commit's callback set on it, such as its `metadata`.
    const held = this.holds(epoch, message.id, message.status);
    if (!held) return;
    if (failure) this.options.onError?.(failure);
    else if (outcome === 'complete') this.options.onFinish?.(held);
  }

  /**
   * Runs a tool in the browser for a call in reply `replyId`, and records
   * what it returns there. `automatic` is a call that needed no decision.
   */
  execute(
    replyId: string,
    part: ChatToolCallPart,
    input: unknown,
    run: NonNullable<ChatToolConfig['execute']>,
    automatic: boolean
  ) {
    const key = callKey(replyId, part.toolCallId);
    const controller = new AbortController();
    this.running.set(key, {
      controller,
      replyId,
      toolCallId: part.toolCallId,
      automatic,
    });
    Promise.resolve()
      .then(() =>
        // Stopped, or its call replaced, before its turn came: it never runs.
        this.running.get(key)?.controller === controller &&
        !controller.signal.aborted
          ? run(input, { signal: controller.signal })
          : undefined
      )
      .then(
        output => this.resolve(key, controller, { output }),
        error =>
          this.resolve(key, controller, { errorText: asError(error).message })
      );
  }

  resolve(
    key: string,
    controller: AbortController,
    result: { output: unknown } | { errorText: string }
  ) {
    // A tool that was stopped, or whose output the app gave first, is no
    // longer in the map, and what it returns is dropped.
    const entry = this.running.get(key);
    if (entry?.controller !== controller) return;
    this.running.delete(key);
    const found = this.waiting(entry.toolCallId, ['running'], entry.replyId);
    if (found) this.record(found, result, entry.automatic);
  }

  /**
   * The message holding a tool call, and the call: in reply `replyId`, or
   * else the newest on the branch on screen. Two replies can hold calls
   * with one id, such as branches restored from storage, so a decision
   * goes to the call the user sees, and one on another branch needs its
   * reply named.
   */
  findCall(toolCallId: string, replyId?: string) {
    const holding = (message: ChatMessage) => {
      const index = message.parts.findIndex(
        part => part.type === 'tool-call' && part.toolCallId === toolCallId
      );
      return index < 0
        ? undefined
        : { message, index, part: message.parts[index] as ChatToolCallPart };
    };
    const newest = (messages: ChatMessage[]) => {
      for (let i = messages.length - 1; i >= 0; i--) {
        const found = holding(messages[i]);
        if (found) return found;
      }
      return undefined;
    };
    if (replyId !== undefined) {
      return newest(this.list.filter(message => message.id === replyId));
    }
    return newest(visiblePath(this.list, this.selected));
  }

  /**
   * A call in one of `states`, in a reply waiting on the browser, found as
   * `findCall` finds it.
   */
  waiting(
    toolCallId: string,
    states: ChatToolCallPart['state'][],
    replyId?: string
  ) {
    const found = this.findCall(toolCallId, replyId);
    return found &&
      found.message.status === 'awaiting-action' &&
      states.includes(found.part.state)
      ? found
      : undefined;
  }

  /** Writes a waiting call's result. */
  record(
    found: NonNullable<ReturnType<ChatEngine['findCall']>>,
    result: { output: unknown } | { errorText: string },
    automatic: boolean
  ) {
    this.update(
      found.message,
      found.index,
      resultPart(found.part, result),
      automatic
    );
  }

  /**
   * Puts `reply`, which isn't the one in flight, in the history with what
   * it holds, once the step carrying it on can't: still waiting while a
   * call in it does, so that call can be answered and the reply go on, and
   * otherwise ended as stopped, rather than show a tool running that isn't.
   * Another turn may be in flight: it keeps its status.
   */
  setAside(reply: ChatMessage) {
    const waits = reply.parts.some(part => this.waitsHere(part));
    const next = this.replaced(
      waits ? reply : { ...reply, status: 'aborted' }
    )!;
    if (!waits) this.acted.delete(reply.id);
    this.rest(next);
    this.commit(next);
  }

  /**
   * Ends `reply`, which isn't the one in flight, as failed by the app's
   * code that threw `error`, and reports it: the chat's status only when
   * nothing else is in flight. One with a call still waiting is set aside.
   */
  failReply(reply: ChatMessage, error: unknown) {
    // With a call in it still waiting, it waits on, the result in, and
    // goes on once that call is answered.
    if (reply.parts.some(part => this.waitsHere(part))) {
      this.setAside(reply);
      return;
    }
    const reason = new ChatError(asError(error).message, 'unexpected', false);
    const failed: ChatMessage = {
      ...reply,
      status: 'error',
      error: { message: reason.message, code: reason.code, retryable: false },
    };
    this.acted.delete(failed.id);
    if (!this.active && !this.uploads) this.status('error');
    this.set.setError(reason);
    const epoch = this.epoch;
    this.commit(this.replaced(failed)!);
    if (this.holds(epoch, failed.id, 'error')) this.options.onError?.(reason);
  }

  /**
   * Puts a changed call in its message, and goes on once nothing waits.
   * Results from tools that needed no decision go on by themselves, up to
   * `maxSteps` times in a row; past that, the reply ends with the results
   * recorded. Results the user acted on any of go on whatever the count.
   */
  update(
    message: ChatMessage,
    index: number,
    part: ChatToolCallPart,
    automatic = false
  ) {
    const withPart = (reply: ChatMessage, at: number): ChatMessage => {
      const parts = reply.parts.slice();
      parts[at] = part;
      return { ...reply, parts };
    };
    let changed = withPart(message, index);
    const epoch = this.epoch;
    const before = message.parts[index] as ChatToolCallPart;
    // The reply as it now stands, with the result in, while its call is
    // still as it was found: `generateId` may have changed it without
    // taking the conversation.
    const again = () => {
      const now = this.waiting(before.toolCallId, [before.state], message.id);
      return now && withPart(now.message, now.index);
    };
    // A reply left waiting on nothing goes on with a new step, whose id is
    // made first: `generateId` is the app's, and one that stops the chat
    // does so before the result is in.
    let step: string | undefined;
    if (!changed.parts.some(entry => this.waitsHere(entry))) {
      try {
        step = this.ids(epoch, 1)?.[0];
      } catch (error) {
        // One that throws leaves the reply no step to go on with, and a
        // tool that ran has no one to give its result again: the result
        // goes in and the reply fails, rather than wait on nothing, and
        // then the error goes on.
        const failed = this.owns(epoch) && again();
        if (failed) this.failReply(failed, error);
        throw error;
      }
      if (step === undefined) {
        // That code took the conversation, so the reply can't go on. A call
        // still waiting for its input can be answered again, but one whose
        // tool ran has no one to give its result again: the result goes in
        // and the reply is set aside.
        const stranded = before.state === 'running' && again();
        if (stranded) this.setAside(stranded);
        return;
      }
      const now = again();
      if (!now) return;
      changed = now;
    }
    if (!automatic) this.acted.add(changed.id);
    try {
      this.commit(this.replaced(changed)!);
    } catch (error) {
      // The result is in; the reply still goes on or ends, rather than
      // wait on nothing, and then the error goes on.
      this.onwards(epoch, changed.id, step);
      throw error;
    }
    this.onwards(epoch, changed.id, step);
  }

  /**
   * Once a call of reply `id` has its result: when nothing else in the
   * reply waits, it goes on, or ends at `maxSteps`. The commit's callback
   * may have stopped the chat, started another turn, or changed or dropped
   * the reply: only the reply as it now stands, still waiting on this
   * step, goes on.
   */
  onwards(epoch: number, id: string, step: string | undefined) {
    const current = this.holds(epoch, id, 'awaiting-action');
    if (
      !current ||
      step === undefined ||
      current.parts.some(entry => this.waitsHere(entry))
    ) {
      return;
    }
    // The calls the reply waited on have all ended.
    if (!this.acted.delete(current.id)) {
      if (this.autoSteps >= Math.max(this.options.maxSteps ?? 5, 0)) {
        const done = this.replaced({ ...current, status: 'done' })!;
        // Another reply may be in flight: it keeps its status.
        this.rest(done);
        this.commit(done);
        return;
      }
      this.autoSteps++;
    }
    void this.goOn(current, step);
  }

  /**
   * Sends the reply back with its tool results, in a new step with id
   * `step`, and streams the rest. Up to the request it runs synchronously,
   * so an error the app's code throws on the way reaches the action that
   * went on.
   */
  goOn(waiting: ChatMessage, step: string): Promise<void> | undefined {
    let message = waiting;
    let thrown: { error: unknown } | undefined;
    if (this.active || this.uploads) {
      // A reply streaming elsewhere stops first, and so does a send still
      // uploading its files, which is a turn in flight too. Stopping
      // commits, and what's stopped is told, both running the app's code,
      // so this reply goes on only as the list then holds it, still waiting
      // and with nothing left to wait for.
      const epoch = this.epoch + 1;
      try {
        this.halt(false);
      } catch (error) {
        // The stop is made, and telling the app threw: this reply goes on
        // all the same, rather than wait on nothing, and then the error
        // goes on, as when the commit recording its result throws.
        thrown = { error };
      }
      const current = this.holds(epoch, message.id, 'awaiting-action');
      if (!current || current.parts.some(part => this.waitsHere(part))) {
        if (thrown) throw thrown.error;
        return undefined;
      }
      message = current;
    }
    const reply: ChatMessage = {
      ...message,
      parts: [...message.parts, { id: step, type: 'step' }],
      status: 'pending',
    };
    // The request carries the reply as it stood, with its tool results,
    // and not the step just begun: a `pending` message is one with nothing
    // in it yet.
    const going = this.launch(reply, this.replaced(reply)!, () => ({
      messages: this.pathTo(reply.id).map(entry =>
        entry.id === reply.id
          ? {
              ...entry,
              status: message.status,
              parts: entry.parts.filter(part => part.id !== step),
            }
          : entry
      ),
      trigger: 'continue',
    }));
    if (thrown) throw thrown.error;
    return going;
  }

  /**
   * Stops what's in flight: the request and a send's uploads, and with
   * `everything`, the tools running and the calls still waiting, which it
   * gives up on. It takes the next epoch and returns it, and the caller
   * checks `owns` before going on.
   *
   * Its own changes come first: nothing stays registered, the reply in
   * flight is settled as stopped, the waiting calls are dropped, the list
   * is put in place and the status set. Then the app hears of them, once,
   * through `onMessagesChange`, and last what was stopped is told, in a
   * `finally`, since its abort listeners are the app's too. So a callback
   * that throws or starts a turn finds the stop whole, and one a listener
   * starts comes after it.
   */
  halt(everything = true): number {
    const epoch = ++this.epoch;
    const stopped: AbortController[] = [];
    const active = this.active;
    this.active = null;
    this.cancelFrame?.();
    this.cancelFrame = null;
    if (active) stopped.push(active.controller);
    if (this.uploads) stopped.push(this.uploads);
    this.uploads = null;
    if (everything) {
      for (const tool of this.running.values()) stopped.push(tool.controller);
      this.running.clear();
      this.acted.clear();
    }
    let next = this.list;
    const put = (message: ChatMessage) => {
      const at = next.findIndex(entry => entry.id === message.id);
      if (at < 0) return;
      next = next.slice();
      next[at] = message;
    };
    // `settle` asks nothing and makes no id for a reply that's stopped.
    if (active)
      put(settle(active.run.message, 'aborted', this.route, this.id, now));
    if (everything) {
      for (const message of next) {
        if (message.status === 'awaiting-action')
          put(dropPending(message, now));
      }
    }
    this.rest(next);
    try {
      if (next !== this.list) this.commit(next);
    } finally {
      for (const controller of stopped) controller.abort();
    }
    return epoch;
  }

  /**
   * The parts for attached files, once stored, if the step that noted
   * `epoch` still owns the conversation and the adapter that will send them
   * can carry them: the app may have switched adapters during the upload.
   */
  async uploaded(
    files: File[],
    epoch: number,
    ids: string[]
  ): Promise<ChatFilePart[] | undefined> {
    const parts = await this.fileParts(files, epoch, ids);
    if (!parts || !this.owns(epoch)) return undefined;
    const refused = this.refused(
      parts.map(part => ({ name: part.name, type: part.mediaType }))
    );
    if (refused) {
      this.fail(refused, 'error');
      return undefined;
    }
    return parts;
  }

  /**
   * The parts for attached files, uploaded or as `data:` URLs, for the step
   * that noted `epoch`, with the `ids` it made for them first. `upload` is
   * the app's code: after each, nothing goes on once the upload's been
   * told to stop or the step has lost the conversation.
   */
  async fileParts(
    files: File[],
    epoch: number,
    ids: string[]
  ): Promise<ChatFilePart[] | undefined> {
    const controller = new AbortController();
    this.uploads = controller;
    try {
      const parts: ChatFilePart[] = [];
      for (const [at, file] of files.entries()) {
        const { upload } = this.options;
        const stored: ChatUploadedFile = upload
          ? await upload(file, { signal: controller.signal })
          : await inline(file);
        // Told to stop while it was stored or read: nothing of it is kept,
        // and no other file is stored.
        if (controller.signal.aborted || !this.owns(epoch)) return undefined;
        parts.push({ ...stored, id: ids[at], type: 'file' });
      }
      return parts;
    } catch (error) {
      // Told to stop, or the conversation taken: nothing to report. An
      // `AbortError` of the upload's own is a failure like any other.
      if (controller.signal.aborted || !this.owns(epoch)) {
        return undefined;
      }
      this.fail(
        error instanceof ChatError
          ? error
          : new ChatError(asError(error).message, 'upload-failed', true),
        'error'
      );
      return undefined;
    } finally {
      if (this.uploads === controller) this.uploads = null;
    }
  }

  /** A new reply, waiting for its stream. */
  reply(id: string, extra: Partial<ChatMessage> = {}): ChatMessage {
    return {
      id,
      role: 'assistant',
      parts: [],
      status: 'pending',
      createdAt: now(),
      ...extra,
    };
  }

  /** A user message: its text, then its files, with `ids` from `ids`. */
  question(
    [id, textId]: string[],
    text: string,
    files: ChatFilePart[],
    extra: Partial<ChatMessage>
  ): ChatMessage {
    return {
      id,
      role: 'user',
      parts: [
        ...(text
          ? [
              {
                id: textId,
                type: 'text' as const,
                text,
                state: 'done' as const,
              },
            ]
          : []),
        ...files,
      ],
      status: 'done',
      createdAt: now(),
      ...extra,
    };
  }

  send = async (input: string | ChatInput) => {
    this.sync();
    const { text, files, metadata } =
      typeof input === 'string' ? { text: input } : (input as ChatInput);
    if (!this.mounted || (!text.trim() && !files?.length)) return;
    const refused = this.refused(files ?? []);
    if (refused) {
      this.fail(refused, this.current === 'idle' ? 'error' : this.current);
      return;
    }
    const epoch = this.halt();
    if (!this.owns(epoch)) return;
    // Every id first, the files' too, before anything shows as sent or is
    // uploaded: `generateId` is the app's, and may stop the chat or throw.
    const attached = files ?? [];
    const ids = this.ids(epoch, (text ? 3 : 2) + attached.length);
    if (!ids) return;
    const mine = ids.splice(0, text ? 3 : 2);
    this.autoSteps = 0;
    this.status('submitted');
    // With no files there's nothing to wait for, so the request starts in
    // this call, and a second send right after stops this one's reply.
    const fileParts = attached.length
      ? await this.uploaded(attached, epoch, ids)
      : [];
    // A stop may have come between the upload's end and this, with no
    // upload left to stop.
    if (!fileParts || !this.owns(epoch)) return;
    const path = visiblePath(this.list, this.selected);
    const parentId = path.length ? path[path.length - 1].id : ROOT;
    const user = this.question(mine, text, fileParts, {
      ...(metadata !== undefined ? { metadata } : {}),
      ...linkTo(this.list, parentId),
    });
    const reply = this.reply(mine[mine.length - 1]);
    await this.launch(
      reply,
      [...this.list, user, reply],
      () => ({ messages: this.asked(reply.id), trigger: 'send' }),
      [parentId, user.id]
    );
  };

  stop = () => {
    this.sync();
    this.halt();
  };

  /**
   * Where a regenerated reply goes for the message `id`: the question a
   * reply answers, or the question itself. A reply needs a question, and a
   * greeting the app added has none before it.
   */
  answering(id: string): ParentKey | undefined {
    const target = this.list.find(message => message.id === id);
    if (!target) return undefined;
    const parentId =
      target.role === 'assistant'
        ? parentsOf(this.list).get(target.id)!
        : target.id;
    return this.pathTo(parentId).some(message => message.role === 'user')
      ? parentId
      : undefined;
  }

  regenerate = async (messageId?: string) => {
    this.sync();
    if (!this.mounted) return;
    const target = messageId
      ? this.list.find(message => message.id === messageId)
      : visiblePath(this.list, this.selected).pop();
    if (!target || this.answering(target.id) === undefined) return;
    // Only now is there a reply to write, so only now does one stop.
    const epoch = this.halt();
    if (!this.owns(epoch)) return;
    // Stopping commits, and its callback may have changed the history: the
    // reply goes where the list now puts it, or nowhere.
    const parentId = this.answering(target.id);
    if (parentId === undefined) return;
    const ids = this.ids(epoch, 1);
    if (!ids) return;
    // `generateId` may have changed the history without taking the
    // conversation: the reply goes where the list now puts it, or nowhere.
    const placed = this.answering(target.id);
    if (placed === undefined) return;
    this.autoSteps = 0;
    const reply = this.reply(ids[0], linkTo(this.list, placed));
    await this.launch(
      reply,
      [...this.list, reply],
      () => ({
        messages: this.asked(reply.id),
        trigger: 'regenerate',
        ...(target.role === 'assistant' ? { messageId: target.id } : {}),
      }),
      [placed, reply.id]
    );
  };

  edit = async (
    userMessageId: string,
    input: string | Omit<ChatInput, 'metadata'>
  ) => {
    this.sync();
    const target = this.list.find(
      message => message.id === userMessageId && message.role === 'user'
    );
    if (!target || !this.mounted) return;
    const { text, files } =
      typeof input === 'string' ? { text: input, files: undefined } : input;
    const kept = target.parts.filter(part => part.type === 'file');
    // The rule `send` holds to: no text and no file sends nothing.
    if (!text.trim() && !files?.length && !kept.length) return;
    // Files carried over are checked too: the adapter may have changed.
    const refused = this.refused(
      files?.length
        ? files
        : kept.map(part => ({ name: part.name, type: part.mediaType }))
    );
    if (refused) {
      this.fail(refused, this.current === 'idle' ? 'error' : this.current);
      return;
    }
    const epoch = this.halt();
    if (!this.owns(epoch)) return;
    // Every id first, the new files' too, as `send` makes them.
    const attached = files ?? [];
    const ids = this.ids(epoch, (text ? 3 : 2) + attached.length);
    if (!ids) return;
    const mine = ids.splice(0, text ? 3 : 2);
    this.autoSteps = 0;
    this.status('submitted');
    const fileParts = attached.length
      ? await this.uploaded(attached, epoch, ids)
      : kept;
    if (!fileParts || !this.owns(epoch)) return;
    // The history may have changed during the upload: the edit goes beside
    // the question as it now stands, or nowhere if it's gone.
    if (!this.list.some(message => message.id === target.id)) {
      this.rest();
      return;
    }
    const parent = parentsOf(this.list).get(target.id)!;
    const user = this.question(mine, text, fileParts, {
      ...(target.metadata !== undefined ? { metadata: target.metadata } : {}),
      ...linkTo(this.list, parent),
    });
    const reply = this.reply(mine[mine.length - 1]);
    await this.launch(
      reply,
      [...this.list, user, reply],
      () => ({ messages: this.asked(reply.id), trigger: 'send' }),
      [parent, user.id]
    );
  };

  switchBranch = (messageId: string, index: number) => {
    this.sync();
    const parent = parentsOf(this.list).get(messageId);
    if (parent === undefined || !Number.isFinite(index)) return;
    const siblings = childrenOf(this.list).get(parent)!;
    const pick =
      siblings[Math.min(Math.max(Math.trunc(index), 0), siblings.length - 1)];
    this.select(parent, pick.id);
  };

  respond = (
    toolCallId: string,
    decision: ChatToolDecision,
    messageId?: string
  ) => {
    this.sync();
    const found = this.findCall(toolCallId, messageId);
    if (!found || found.message.status !== 'awaiting-action') return;
    const { part } = found;
    if (part.state !== 'awaiting-approval' || part.approval?.decision) return;
    // A decision is the user acting, so the step count starts again.
    this.autoSteps = 0;
    const approval = {
      ...part.approval!,
      decision: decision.approved ? ('approved' as const) : ('denied' as const),
      ...(decision.approved && decision.input !== undefined
        ? { input: decision.input }
        : {}),
      ...(decision.note ? { note: decision.note } : {}),
    };
    if (!decision.approved) {
      this.update(found.message, found.index, {
        ...part,
        state: 'denied',
        approval,
        endedAt: now(),
      });
      return;
    }
    const approved: ChatToolCallPart = { ...part, state: 'running', approval };
    const tool = this.options.tools?.[part.toolName];
    if (tool?.execute) {
      // The tool is registered before the commit, so a stop that the
      // commit's callback makes stops it too. It runs on the next microtask,
      // once the call is `running` in the list. An edit runs even when it's
      // `null`: what was given is what runs.
      this.execute(
        found.message.id,
        approved,
        'input' in approval ? approval.input : part.input,
        tool.execute,
        false
      );
      const parts = found.message.parts.slice();
      parts[found.index] = approved;
      const next = this.replaced({ ...found.message, parts })!;
      this.rest(next);
      this.commit(next);
      return;
    }
    this.update(found.message, found.index, approved);
  };

  addToolOutput = (
    toolCallId: string,
    result: { output: unknown } | { errorText: string },
    messageId?: string
  ) => {
    this.sync();
    const found = this.waiting(
      toolCallId,
      ['input-available', 'running'],
      messageId
    );
    if (!found) return;
    // The tool running for the call, if any, stops: taken out first, so
    // what it returns is dropped, then told. Its abort listeners are the
    // app's code and may change the history, so the call is found again.
    const key = callKey(found.message.id, toolCallId);
    const running = this.running.get(key);
    this.running.delete(key);
    const epoch = this.epoch;
    running?.controller.abort();
    if (!this.owns(epoch)) {
      // Those listeners took the conversation. A call whose tool they
      // stopped has no one to run it again: the output goes in, and the
      // reply waits on any other call in it or ends as stopped, as it does
      // in `update`.
      const left =
        running && this.waiting(toolCallId, ['running'], found.message.id);
      if (left) {
        const parts = left.message.parts.slice();
        parts[left.index] = resultPart(left.part, result);
        this.setAside({ ...left.message, parts });
      }
      return;
    }
    const current = this.waiting(
      toolCallId,
      ['input-available', 'running'],
      found.message.id
    );
    if (!current) return;
    // A valid result the app gives is the user acting: the count starts
    // again only now, so answering a call that's settled counts for nothing.
    this.autoSteps = 0;
    this.record(current, result, false);
  };

  setMessages = (
    next: ChatMessage[] | ((previous: ChatMessage[]) => ChatMessage[])
  ) => {
    this.sync();
    // A function is the app's code, and one that took the conversation over
    // has the last word. One that changed the history without taking it
    // runs again on the history as it now stands, so both changes hold.
    const epoch = this.epoch;
    const before = this.list;
    let list = typeof next === 'function' ? next(before) : next;
    if (this.epoch !== epoch) return;
    if (typeof next === 'function' && this.list !== before) {
      const again = this.list;
      list = next(again);
      if (this.epoch !== epoch) return;
      // One that changes it on that run too would undo its own change with
      // what it returns, so it's an error, and the history stays as its
      // own calls left it.
      if (this.list !== again) {
        throw new Error(
          'A setMessages function changed the history each time it ran. Return the new list from it instead.'
        );
      }
    }
    const stopped = this.reconcile(list, () => true);
    this.adopt(list);
    // Told once the history is in, and even when a callback of its
    // commit throws: nothing else holds them now.
    try {
      this.commit(list);
    } finally {
      for (const controller of stopped) controller.abort();
    }
  };

  clearError = () => {
    this.sync();
    this.set.setError(undefined);
    if (this.current === 'error') this.status('idle');
  };
}

/**
 * Holds a chat with a model through your own server route: the messages,
 * every branch of them, the request in flight and its streamed reply, and
 * the tool calls waiting on the user. Hand it an adapter for your route's
 * wire format. It stays out of the way of rendering: everything it returns
 * is plain data and functions.
 *
 * - A reply streams into `messages` as ordered parts (text, reasoning, tool
 *   calls, sources, files, steps and data), at most once a frame.
 * - Regenerating a reply or editing a question adds a branch beside it, with
 *   `parentId`, rather than replacing it, and `switchBranch` moves between
 *   them.
 * - Tool calls fail closed: a tool not listed in `tools` waits for the
 *   user's decision, `respond` takes a decision once and only once the input
 *   is complete, and an edit goes in the approval, never over the model's
 *   input.
 * - Hold the history yourself with `messages` and `onMessagesChange`, or
 *   let the hook hold it, starting from `defaultMessages`.
 *
 * @function useChat
 * @param options - The adapter, the history, the tools and the callbacks.
 * @returns The visible messages, the status, and what to do with them.
 */
export function useChat<TMetadata = unknown>(
  options: UseChatOptions<TMetadata>
): UseChatResult<TMetadata> {
  const [own, setOwn] = useState<ChatMessage[]>(
    () => (options.defaultMessages as ChatMessage[] | undefined) ?? []
  );
  const [selected, setSelected] = useState<Selection>(() => new Map());
  const [status, setStatus] = useState<ChatStatus>('idle');
  const [error, setError] = useState<ChatError | undefined>(undefined);
  const list = (options.messages as ChatMessage[] | undefined) ?? own;
  const [engine] = useState(
    () =>
      new ChatEngine(
        { setOwn, setSelected, setStatus, setError },
        options as UseChatOptions,
        list
      )
  );
  useInsertionEffect(() => {
    engine.receive(options as UseChatOptions);
  });
  useClientLayoutEffect(() => {
    engine.sync();
  });
  // A layout effect, so a child's effect that sends on mount, such as a
  // first prompt, finds the hook ready: React runs every layout effect of a
  // commit before any of its effects.
  useClientLayoutEffect(() => engine.mount(), [engine]);

  const messages = useMemo(() => visiblePath(list, selected), [list, selected]);
  const getBranches = useCallback(
    (messageId: string) => {
      const parent = parentsOf(list).get(messageId);
      if (parent === undefined) return { index: -1, count: 0 };
      const siblings = childrenOf(list).get(parent)!;
      return {
        index: siblings.findIndex(message => message.id === messageId),
        count: siblings.length,
      };
    },
    [list]
  );

  return {
    messages: messages as ChatMessage<TMetadata>[],
    status,
    error,
    send: engine.send as UseChatResult<TMetadata>['send'],
    stop: engine.stop,
    regenerate: engine.regenerate,
    edit: engine.edit,
    getBranches,
    switchBranch: engine.switchBranch,
    respond: engine.respond,
    addToolOutput: engine.addToolOutput,
    setMessages: engine.setMessages as UseChatResult<TMetadata>['setMessages'],
    clearError: engine.clearError,
  };
}
