/**
 * What a chat demo says, and how it says it with no server: a script of
 * starter prompts and their replies, turned into the AI SDK's stream for
 * bestax-ai's `scriptedAdapter`, so each reply streams in word by word with
 * its sources, and an action waits for the user's yes or no.
 */
import type {
  ChatMessage,
  ChatPart,
  ChatRequestContext,
  ChatToolCallPart,
  ScriptedChunk,
} from '@allxsmith/bestax-ai';

/** A doc a reply drew on, shown under it as a source. */
export interface DemoSource {
  /** The doc's name, with its extension, `Returns policy.pdf`. */
  title: string;
  /** The page the answer came from, if the doc has pages. */
  page?: number;
}

/**
 * Something a reply offers to do that waits for the user, as a tool call
 * that needs approval: what it is, what it will send, and what the reply
 * says once the user has decided.
 */
export interface DemoAction {
  /**
   * The tool's name, as the model would call it, `send_email`. A call
   * carries only this name, so each action in a script has a name of its
   * own, and a script that gives two actions one name is refused. One action
   * may still be offered by more than one reply.
   */
  tool: string;
  /** What it does, as the card's heading, `Send an email`. */
  title: string;
  /** A Font Awesome icon's name for the card. */
  icon: string;
  /** Labelled facts about it, such as who it goes to. */
  fields: { label: string; value: string }[];
  /** The text it will send, which the user can edit before saying yes. */
  body: string;
  /** The approve button's words, `Send it`. */
  confirm: string;
  /** The card's line once approved, and once refused. */
  doneNote: string;
  refusedNote: string;
  /** What the reply goes on to say once approved, and once refused, in markdown. */
  done: string;
  refused: string;
}

/**
 * A piece of an app's own data in a reply, such as the steps the reply took
 * or a file it changed, which arrives as a data part (`ChatDataPart`) named
 * `name`. The app draws it by that name.
 */
export interface DemoData {
  /** What it is, which picks how the app draws it, `steps`. */
  name: string;
  /** The data as it stands once the reply is done. */
  data: unknown;
  /**
   * Earlier states it streams through on its way to `data`, each shown for a
   * moment, so a list of steps can tick off one at a time. Each replaces the
   * one before it. A stored reply shows only `data`.
   */
  frames?: unknown[];
}

/** A part of a reply, in the order it arrives: markdown, or a piece of data. */
export type DemoPart = { text: string } | DemoData;

/**
 * A reply: markdown, the docs it drew on, and an action it offers. Give its
 * words as `text`, or the whole reply as `parts` in order.
 */
export interface DemoReply {
  /** The reply's markdown. */
  text?: string;
  /**
   * The reply as parts in order, markdown and data, in place of `text`, for
   * an app that shows more than words: the steps a reply took before its
   * answer, say, and a file it changed after it.
   */
  parts?: DemoPart[];
  sources?: DemoSource[];
  action?: DemoAction;
  /**
   * The reply's `metadata`, such as the model that wrote it, which the
   * stream carries as the AI SDK's message metadata.
   */
  metadata?: unknown;
}

/** A starter prompt, its icon, a hint such as the doc it reads, and its reply. */
export interface DemoPrompt {
  icon: string;
  prompt: string;
  hint?: string;
  reply: DemoReply;
}

/** Everything a chat demo says. */
export interface DemoScript {
  /** The assistant's name, the window's heading and each reply's. */
  name: string;
  /** A Font Awesome icon's name for the assistant's avatar. */
  icon: string;
  /** The line under the name, such as the workspace it answers from. */
  workspace: string;
  /** The docs it answers from, which the composer's toolbar lists, with sizes in bytes. */
  docs: { title: string; size: number }[];
  /** The first message, in markdown, which the chat opens with. */
  greeting: string;
  /** The starter prompts. The first is asked and answered as the demo opens. */
  prompts: DemoPrompt[];
  /** The heading and line of a new, empty chat. */
  emptyTitle: string;
  emptyText: string;
  /** The reply to anything the script doesn't know. */
  fallback: DemoReply;
  /**
   * The reply to a message that carries files, given their names. It offers
   * no action, since the actions a demo can wait on are the starter prompts'
   * and the fallback's.
   */
  files?: (names: string[]) => Omit<DemoReply, 'action'>;
  /** The composer's placeholder. */
  placeholder: string;
  /** The line under the window, which says the demo is scripted. */
  note: string;
}

let next = 0;
/** An id for a scripted part, unique in the page. */
const nextId = (kind: string) => `demo-${kind}-${++next}`;

/** A source's media type, from its extension. */
export function mediaTypeOf(title: string): string {
  const ext = title.split('.').pop()?.toLowerCase();
  // Own keys only, so a file named after one of an object's built-ins
  // falls back as an unknown kind.
  const known: Record<string, string> = {
    pdf: 'application/pdf',
    csv: 'text/csv',
    md: 'text/markdown',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    png: 'image/png',
    jpg: 'image/jpeg',
    txt: 'text/plain',
    log: 'text/plain',
    json: 'application/json',
  };
  const key = ext ?? '';
  return Object.hasOwn(known, key) ? known[key] : 'application/octet-stream';
}

/** A reply's words as stream chunks, one per word, so it types itself out. */
function textChunks(text: string): ScriptedChunk[] {
  const id = nextId('text');
  const words = text.match(/\s*\S+\s*/g) ?? [];
  return [
    { type: 'text-start', id },
    ...words.map(delta => ({ type: 'text-delta', id, delta })),
    { type: 'text-end', id },
  ];
}

/** A source as the stream carries it: a document, named for its page. */
function sourceChunk(source: DemoSource): ScriptedChunk {
  return {
    type: 'source-document',
    sourceId: sourceKey(source),
    title: source.title,
    filename: source.title,
    mediaType: mediaTypeOf(source.title),
  };
}

/**
 * The key a source travels under, which carries its page, so a reply's
 * source parts can be matched back to the script's sources.
 */
export const sourceKey = (source: DemoSource) =>
  source.page !== undefined
    ? `${source.title}#page=${source.page}`
    : source.title;

/** A source back from the key it travelled under: its title and page. */
export function sourceFromKey(key: string, title?: string): DemoSource {
  const match = /^(.*)#page=(\d+)$/.exec(key);
  return match
    ? { title: title ?? match[1], page: Number(match[2]) }
    : { title: title ?? key };
}

/**
 * How many times a data part's earlier state is sent before the next, so
 * each shows for a moment at the stream's pace.
 */
export const FRAME_HOLD = 10;

/** Whether a part of a reply is data, rather than markdown. */
export const isDemoData = (part: DemoPart): part is DemoData => 'name' in part;

/** A reply's parts in order: its `parts`, or its `text` alone. */
export const partsOf = (reply: DemoReply): DemoPart[] =>
  reply.parts ?? [{ text: reply.text ?? '' }];

/**
 * A data part as the stream's chunks: each earlier state held for a moment,
 * then the data itself, all under one id, so each replaces the last.
 */
function dataChunks(part: DemoData): ScriptedChunk[] {
  const id = nextId('data');
  const type = `data-${part.name}`;
  const frames = (part.frames ?? []).flatMap(data =>
    Array.from({ length: FRAME_HOLD }, () => ({ type, id, data }))
  );
  return [...frames, { type, id, data: part.data }];
}

/** A whole reply as the stream's chunks. */
export function replyChunks(reply: DemoReply): ScriptedChunk[] {
  const chunks: ScriptedChunk[] = [
    reply.metadata === undefined
      ? { type: 'start' }
      : { type: 'start', messageMetadata: reply.metadata },
  ];
  for (const part of partsOf(reply))
    chunks.push(
      ...(isDemoData(part) ? dataChunks(part) : textChunks(part.text))
    );
  for (const source of reply.sources ?? []) chunks.push(sourceChunk(source));
  if (reply.action) {
    const { tool, fields, body } = reply.action;
    chunks.push({
      type: 'tool-input-available',
      toolCallId: nextId('call'),
      toolName: tool,
      input: { fields, body },
    });
    chunks.push({ type: 'finish', finishReason: 'tool-calls' });
  } else {
    chunks.push({ type: 'finish' });
  }
  return chunks;
}

/** A message's text: its text parts, a blank line between each. */
export const textOf = (message: ChatMessage) =>
  message.parts
    .flatMap(part => (part.type === 'text' ? [part.text] : []))
    .join('\n\n');

/** A prompt as the script compares it: trimmed, in lower case. */
export const normalize = (text: string) => text.trim().toLowerCase();

/**
 * Every action the script's replies offer, by tool name. It throws on two
 * actions that share a name, since a call names only its tool, and one would
 * take the other's words.
 */
export function actionsOf(script: DemoScript): Map<string, DemoAction> {
  const actions = new Map<string, DemoAction>();
  for (const reply of [...script.prompts.map(p => p.reply), script.fallback]) {
    const action = reply.action;
    if (!action) continue;
    const known = actions.get(action.tool);
    if (known && known !== action)
      throw new Error(
        `Two actions in the demo script use the tool "${action.tool}": give each a name of its own.`
      );
    actions.set(action.tool, action);
  }
  return actions;
}

/**
 * The script's reply to a request: the reply to a starter prompt, to files,
 * or to anything else; and, once the user has decided on an action, what
 * the reply says next.
 */
export function replyTo(
  script: DemoScript,
  { messages }: ChatRequestContext
): ScriptedChunk[] {
  const last = messages[messages.length - 1];
  if (last?.role === 'assistant') {
    const call = [...last.parts]
      .reverse()
      .find((part): part is ChatToolCallPart => part.type === 'tool-call');
    const action = call && actionsOf(script).get(call.toolName);
    if (call && action) {
      const approved = call.state === 'output-available';
      return [
        { type: 'start' },
        { type: 'start-step' },
        ...textChunks(approved ? action.done : action.refused),
        { type: 'finish' },
      ];
    }
  }
  const files = (last?.parts ?? []).flatMap(part =>
    part.type === 'file' ? [part.name ?? 'a file'] : []
  );
  if (files.length && script.files) return replyChunks(script.files(files));
  const asked = last ? normalize(textOf(last)) : '';
  const prompt = script.prompts.find(p => normalize(p.prompt) === asked);
  return replyChunks(prompt?.reply ?? script.fallback);
}

/** A finished assistant message, as the hook would have stored it. */
function storedReply(
  id: string,
  reply: DemoReply,
  createdAt: number
): ChatMessage {
  const parts: ChatPart[] = reply.parts
    ? reply.parts.map((part, i) =>
        isDemoData(part)
          ? {
              id: `${id}-data-${i}`,
              type: 'data',
              name: part.name,
              data: part.data,
            }
          : {
              id: `${id}-text-${i}`,
              type: 'text',
              text: part.text,
              state: 'done',
            }
      )
    : [
        {
          id: `${id}-text`,
          type: 'text',
          text: reply.text ?? '',
          state: 'done',
        },
      ];
  return {
    id,
    role: 'assistant',
    status: 'done',
    createdAt,
    ...(reply.metadata === undefined ? {} : { metadata: reply.metadata }),
    parts: [
      ...parts,
      ...(reply.sources ?? []).map((source, i) => ({
        id: `${id}-source-${i}`,
        type: 'source' as const,
        title: source.title,
        mediaType: mediaTypeOf(source.title),
        providerData: { aiSdk: { sourceId: sourceKey(source) } },
      })),
    ],
  };
}

/** A file a user attached, as a stored message names it. */
export interface DemoFile {
  /** Its name, with its extension, `ci-run.png`. */
  name: string;
  /** Its size in bytes. */
  size: number;
}

/**
 * One turn of a stored conversation: what the user wrote, with any files, or
 * a reply. `at` is when, in milliseconds since the epoch.
 */
export type DemoTurn =
  | { role: 'user'; text: string; files?: DemoFile[]; at: number }
  | {
      role: 'assistant';
      reply: DemoReply;
      at: number;
      /**
       * The reply stopped partway with this error, keeping what arrived, as a
       * dropped connection leaves one. The chat offers to write it again.
       */
      error?: { message: string; code?: string };
    };

/**
 * A stored conversation's messages, as the hook would have kept them, for an
 * app of several conversations, each opening on its own history: the user's
 * turns with their files, and the replies with their parts, sources and
 * metadata. A reply that offers an action is still waiting for the user's
 * decision, so give one only as the last turn, and offer the same action in
 * the script that conversation runs, so a decision finds its words. A reply
 * with `error` failed partway.
 *
 * @param id - The conversation's id, which starts each message's id.
 * @param turns - Its turns, oldest first.
 */
export function conversationMessages(
  id: string,
  turns: DemoTurn[]
): ChatMessage[] {
  return turns.map((turn, index): ChatMessage => {
    const messageId = `${id}-${index}`;
    if (turn.role === 'user') {
      return {
        id: messageId,
        role: 'user',
        status: 'done',
        createdAt: turn.at,
        parts: [
          ...(turn.files ?? []).map((file, i) => ({
            id: `${messageId}-file-${i}`,
            type: 'file' as const,
            url: '',
            mediaType: mediaTypeOf(file.name),
            name: file.name,
            size: file.size,
          })),
          {
            id: `${messageId}-text`,
            type: 'text',
            text: turn.text,
            state: 'done',
          },
        ],
      };
    }
    const message = storedReply(messageId, turn.reply, turn.at);
    if (turn.error)
      return {
        ...message,
        status: 'error',
        error: { ...turn.error, retryable: true },
      };
    const action = turn.reply.action;
    if (!action) return message;
    const input = { fields: action.fields, body: action.body };
    return {
      ...message,
      status: 'awaiting-action',
      finishReason: 'tool-calls',
      parts: [
        ...message.parts,
        {
          id: `${messageId}-call`,
          type: 'tool-call',
          toolCallId: `${messageId}-call`,
          toolName: action.tool,
          state: 'awaiting-approval',
          inputText: JSON.stringify(input),
          input,
          approval: { id: `${messageId}-approval` },
        },
      ],
    };
  });
}

/**
 * The messages the demo opens with: the greeting, and the first starter
 * prompt asked and answered, so the window shows a reply at once. With
 * `answered` off, only the greeting.
 */
export function openingMessages(
  script: DemoScript,
  answered: boolean,
  now = Date.now()
): ChatMessage[] {
  const greeting = storedReply(
    'demo-greeting',
    { text: script.greeting },
    now - 120_000
  );
  const first = script.prompts[0];
  if (!answered || !first || first.reply.action) return [greeting];
  return [
    greeting,
    {
      id: 'demo-first-question',
      role: 'user',
      status: 'done',
      createdAt: now - 60_000,
      parts: [
        {
          id: 'demo-first-question-text',
          type: 'text',
          text: first.prompt,
          state: 'done',
        },
      ],
    },
    storedReply('demo-first-reply', first.reply, now - 55_000),
  ];
}

/**
 * How the last reply ended, in words for a screen reader. ChatThread says
 * "Reply finished" however a reply ended, so an app hands it these as
 * `labels.replyFinished`.
 */
export function replyEnded(messages: ChatMessage[]): string {
  switch (messages.at(-1)?.status) {
    case 'aborted':
      return 'Reply stopped';
    case 'error':
      return 'Reply failed';
    case 'awaiting-action':
      return 'Waiting for your answer';
    default:
      return 'Reply finished';
  }
}
