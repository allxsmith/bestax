/**
 * What a chat demo says, and how it says it with no server: a script of
 * starter prompts and their replies, turned into the AI SDK's stream for
 * bestax-ai's `scriptedAdapter`, so each reply streams in word by word with
 * its sources, and an action waits for the user's yes or no.
 */
import type {
  ChatMessage,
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

/** A reply: markdown, the docs it drew on, and an action it offers. */
export interface DemoReply {
  text: string;
  sources?: DemoSource[];
  action?: DemoAction;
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
  return (
    {
      pdf: 'application/pdf',
      csv: 'text/csv',
      md: 'text/markdown',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }[ext ?? ''] ?? 'application/octet-stream'
  );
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

/** A whole reply as the stream's chunks. */
export function replyChunks(reply: DemoReply): ScriptedChunk[] {
  const chunks: ScriptedChunk[] = [
    { type: 'start' },
    ...textChunks(reply.text),
  ];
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
  return {
    id,
    role: 'assistant',
    status: 'done',
    createdAt,
    parts: [
      { id: `${id}-text`, type: 'text', text: reply.text, state: 'done' },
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
