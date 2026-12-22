// The demo's chats, held in the browser for the visit: the list in
// bestax-ai's useConvos, each chat's messages and model beside it, the first
// message of a chat just started, what each model has sent in this window,
// and what a shared chat's link shows. A real app loads and saves these
// through its own API instead; the README says where.
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  useConvos,
  type ChatConversation,
  type ChatMessage,
} from '@allxsmith/bestax-ai';
import { conversationMessages, textOf } from '../blocks/chat-demo';
import { capOf, isDemoAccount, usePaid } from '../account/plans.ts';
import { useSession } from '../blocks/auth-kit';
import { useSettings } from '../settings.tsx';
import { withThinking } from './parts.ts';
import { USED, seedChats, type ProjectId, type SkimPrompt } from './seed.ts';

/** What each conversation in the list carries beside its title. */
export interface ChatMeta {
  projectId?: ProjectId;
  pinned?: boolean;
  archived?: boolean;
  /** It leaves the list once it's closed. */
  temporary?: boolean;
  /** The model it was switched to. Without one, the default in Settings. */
  modelId?: string;
  /** What it answers to next, offered under its last reply. */
  prompts?: SkimPrompt[];
  /** A message the rate limit holds back, sent once the wait is over. */
  queued?: string;
  /** What its shared link shows, while it's shared. */
  share?: ShareOptions;
}

/** A shared chat's link: a copy of the chat as it stood, and what it shows. */
export interface ShareOptions {
  /**
   * The messages the copy holds, by id: later ones aren't shared, and nor
   * is another take of a reply written since.
   */
  ids: string[];
  showName: boolean;
  showThinking: boolean;
  showFiles: boolean;
  at: number;
}

export type Chat = ChatConversation<ChatMeta>;

/** What a chat just started sends first, once its page opens. */
export interface FirstMessage {
  text: string;
  files: File[];
}

interface ChatStore {
  chats: Chat[];
  /** Every message of a chat, each rewritten reply's earlier takes included. */
  messagesOf: (id: string) => ChatMessage[];
  /**
   * The chat as it reads: the one take of each reply its page shows. What
   * shares, searches and lists a chat reads this, never a take set aside.
   */
  threadOf: (id: string) => ChatMessage[];
  save: (id: string, messages: ChatMessage[]) => void;
  /** Records which messages a chat's page shows, by id. */
  show: (id: string, ids: string[]) => void;
  /**
   * Marks a reply left on its way as stopped, with its text as it stood,
   * for a chat whose page closed before the reply finished.
   */
  settle: (id: string) => void;
  /** Starts a chat with its first message, and returns its id. */
  start: (first: FirstMessage, projectId?: ProjectId) => string;
  /** Hands over a chat's first message once, to the page that sends it. */
  takeFirst: (id: string) => FirstMessage | undefined;
  remove: (ids: string | string[]) => void;
  rename: (id: string, title: string) => void;
  /** Changes what a chat carries: its pin, its project, its share. */
  patch: (ids: string | string[], changes: Partial<ChatMeta>) => void;
  clear: () => void;
  /** The model a chat answers with. */
  modelOf: (id: string) => string;
  /** The model the next new chat starts with, until it starts. */
  modelId: string;
  setModelId: (id: string) => void;
  /** What each model has sent in this five-hour window. */
  used: Record<string, number>;
  /** Counts a message against its model's cap. */
  count: (modelId: string) => void;
  /** How many messages a model allows in the window, on the person's plan. */
  capOf: (modelId: string) => number;
  /** Whether a model has sent all its window allows. */
  capped: (modelId: string) => boolean;
}

const StoreContext = createContext<ChatStore | null>(null);

/** A chat's title from its first message: its first line, cut at a word. */
function titleOf(text: string) {
  const line = text
    .trim()
    .split('\n')[0]
    .replace(/[`*_#>]/g, '');
  if (line.length <= 48) return line || 'New chat';
  return `${line.slice(0, 48).replace(/\s+\S*$/, '')}…`;
}

let made = 0;

/** A reply cut off where it stood: stopped, its text and thinking no longer streaming. */
function stopped(message: ChatMessage, at: number): ChatMessage {
  return {
    ...message,
    status: 'aborted',
    parts: message.parts.map(part => {
      if (part.type === 'text' && part.state === 'streaming')
        return { ...part, state: 'done' };
      // Thinking cut short ends now, so its seconds stop counting.
      if (part.type === 'reasoning' && part.state === 'streaming')
        return { ...part, state: 'done', endedAt: at };
      return part;
    }),
  };
}

const many = (ids: string | string[]) => (Array.isArray(ids) ? ids : [ids]);

export function ChatStoreProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [seed] = useState(() => seedChats());
  const convos = useConvos<ChatMeta>({
    defaultConversations: seed.map(chat => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.turns[0].at,
      updatedAt: chat.turns[chat.turns.length - 1].at,
      metadata: {
        projectId: chat.projectId,
        pinned: chat.pinned,
        modelId: chat.modelId,
        prompts: chat.prompts,
        queued: chat.queued,
        // One chat starts out shared, so its link has a page to show.
        share:
          chat.id === 'sourdough'
            ? {
                ids: conversationMessages(chat.id, chat.turns).map(
                  message => message.id
                ),
                showName: true,
                showThinking: true,
                showFiles: false,
                at: chat.turns[chat.turns.length - 1].at,
              }
            : undefined,
      },
    })),
    generateId: () => `chat-${Date.now().toString(36)}-${++made}`,
  });
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>(() =>
    Object.fromEntries(
      seed.map(chat => [
        chat.id,
        conversationMessages(chat.id, chat.turns).map((message, i) => {
          const turn = chat.turns[i];
          return withThinking(
            message,
            turn.role === 'assistant' ? turn.reply.thinking : undefined
          );
        }),
      ])
    )
  );
  // A ref, emptied as it's read, so a page that asks twice sends the
  // message once.
  const firstsRef = useRef(new Map<string, FirstMessage>());
  // Null until picked, so a new chat follows the default in Settings.
  const [draftModel, setDraftModel] = useState<string | null>(null);
  const modelId = draftModel ?? settings.defaultModel;
  const { plan } = usePaid();
  // A new account has sent nothing yet.
  const isDemo = isDemoAccount(useSession());
  const [used, setUsed] = useState<Record<string, number>>(isDemo ? USED : {});
  // Stable, so a page can run them from an effect's cleanup and its timer
  // without the effect starting over at every render.
  const settle = useCallback(
    (id: string) =>
      setMessages(current => {
        const list = current[id];
        const last = list?.[list.length - 1];
        if (!last || (last.status !== 'streaming' && last.status !== 'pending'))
          return current;
        return {
          ...current,
          [id]: [...list.slice(0, -1), stopped(last, Date.now())],
        };
      }),
    []
  );
  const [shown, setShown] = useState<Record<string, string[]>>({});
  const show = useCallback(
    (id: string, ids: string[]) =>
      setShown(current =>
        current[id]?.join() === ids.join() ? current : { ...current, [id]: ids }
      ),
    []
  );
  const takeFirst = useCallback((id: string) => {
    const first = firstsRef.current.get(id);
    firstsRef.current.delete(id);
    return first;
  }, []);
  const count = useCallback(
    (model: string) =>
      setUsed(current => ({ ...current, [model]: (current[model] ?? 0) + 1 })),
    []
  );

  const store: ChatStore = {
    chats: convos.conversations,
    messagesOf: id => messages[id] ?? [],
    threadOf: id => {
      const list = messages[id] ?? [];
      // A chat not opened in this visit has one take of everything.
      const ids = shown[id];
      if (!ids) return list;
      const kept = new Set(ids);
      return list.filter(message => kept.has(message.id));
    },
    show,
    save: (id, list) => {
      setMessages(current => ({ ...current, [id]: list }));
      const last = list[list.length - 1];
      const chat = convos.conversations.find(c => c.id === id);
      if (last?.createdAt && chat && last.createdAt !== chat.updatedAt)
        convos.update(id, { updatedAt: last.createdAt });
    },
    settle,
    start: (first, projectId) => {
      const chat = convos.create({
        title: titleOf(first.text || first.files.map(f => f.name).join(', ')),
        metadata: { projectId, modelId },
      });
      firstsRef.current.set(chat.id, first);
      setDraftModel(null);
      return chat.id;
    },
    takeFirst,
    remove: ids => {
      const gone = new Set(many(ids));
      convos.setConversations(
        convos.conversations.filter(chat => !gone.has(chat.id))
      );
      setMessages(current =>
        Object.fromEntries(
          Object.entries(current).filter(([id]) => !gone.has(id))
        )
      );
    },
    rename: convos.rename,
    patch: (ids, changes) => {
      const changed = new Set(many(ids));
      convos.setConversations(
        convos.conversations.map(chat =>
          changed.has(chat.id)
            ? { ...chat, metadata: { ...chat.metadata, ...changes } }
            : chat
        )
      );
    },
    clear: () => {
      convos.setConversations([]);
      setMessages({});
    },
    modelOf: id =>
      convos.conversations.find(c => c.id === id)?.metadata?.modelId ??
      settings.defaultModel,
    modelId,
    setModelId: setDraftModel,
    used,
    count,
    capOf: model => capOf(plan, model),
    capped: model => (used[model] ?? 0) >= capOf(plan, model),
  };
  return (
    <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
  );
}

export function useChats() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useChats needs the ChatStoreProvider round it.');
  return store;
}

/** Where a chat stands for the list: a reply on its way. */
export function statusOf(list: ChatMessage[]): 'writing' | undefined {
  const last = list[list.length - 1];
  return last?.role === 'assistant' &&
    (last.status === 'streaming' || last.status === 'pending')
    ? 'writing'
    : undefined;
}

/** A chat's words, for the list's search. */
export const wordsOf = (list: ChatMessage[]) => list.map(textOf).join(' ');

/** The first words of a chat's last reply, for a list's second line. */
export function snippetOf(list: ChatMessage[]) {
  const reply = [...list].reverse().find(m => m.role === 'assistant');
  const text = (reply ? textOf(reply) : '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|.*\|/g, ' ')
    .replace(/[`*_#>|]|^\s*[-\d.]+\s/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 72
    ? `${text.slice(0, 72).replace(/\s+\S*$/, '')}…`
    : text;
}
