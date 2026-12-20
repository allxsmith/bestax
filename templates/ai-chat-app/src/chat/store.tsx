// The demo's chats, held in the browser for the visit: the list in
// bestax-ai's useConvos, each chat's messages beside it, the first message of
// a chat just started, and the model and project picked. A real app loads
// and saves these through its own API instead; the README says where.
import {
  createContext,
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
import {
  conversationMessages,
  textOf,
  type DemoPrompt,
} from '../blocks/chat-demo';
import { useSettings } from '../settings.tsx';
import { MODELS, ENDPOINT, seedChats, type ProjectId } from './seed.ts';

/** What each conversation in the list carries beside its title. */
export interface ChatMeta {
  projectId: ProjectId;
  /** What it answers to next, beside a new chat's starting points. */
  prompts?: DemoPrompt[];
}

export type Chat = ChatConversation<ChatMeta>;

/** What a chat just started sends first, once its page opens. */
export interface FirstMessage {
  text: string;
  files: File[];
}

interface ChatStore {
  chats: Chat[];
  messagesOf: (id: string) => ChatMessage[];
  save: (id: string, messages: ChatMessage[]) => void;
  /** Starts a chat in a project with its first message, and returns its id. */
  start: (projectId: ProjectId, first: FirstMessage) => string;
  /** Hands over a chat's first message once, to the page that sends it. */
  takeFirst: (id: string) => FirstMessage | undefined;
  remove: (id: string) => void;
  rename: (id: string, title: string) => void;
  clear: () => void;
  modelId: string;
  setModelId: (id: string) => void;
  /** The project a new chat starts in. */
  projectId: ProjectId;
  setProjectId: (id: ProjectId) => void;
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

export function ChatStoreProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [seed] = useState(() => seedChats());
  const convos = useConvos<ChatMeta>({
    defaultConversations: seed.map(chat => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.turns[0].at,
      updatedAt: chat.turns[chat.turns.length - 1].at,
      metadata: { projectId: chat.projectId, prompts: chat.prompts },
    })),
    generateId: () => `chat-${Date.now().toString(36)}-${++made}`,
  });
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>(() =>
    Object.fromEntries(
      seed.map(chat => [chat.id, conversationMessages(chat.id, chat.turns)])
    )
  );
  // A ref, emptied as it's read, so a page that asks twice (React's strict
  // mode runs an effect twice in development) sends the message once.
  const firstsRef = useRef(new Map<string, FirstMessage>());
  const [modelId, setModelId] = useState(settings.defaultModel);
  const [projectId, setProjectId] = useState<ProjectId>('orders');

  const store: ChatStore = {
    chats: convos.conversations,
    messagesOf: id => messages[id] ?? [],
    save: (id, list) => {
      setMessages(current => ({ ...current, [id]: list }));
      const last = list[list.length - 1];
      const chat = convos.conversations.find(c => c.id === id);
      if (last?.createdAt && chat && last.createdAt !== chat.updatedAt)
        convos.update(id, { updatedAt: last.createdAt });
    },
    start: (project, first) => {
      const chat = convos.create({
        title: titleOf(first.text || first.files.map(f => f.name).join(', ')),
        metadata: { projectId: project },
      });
      firstsRef.current.set(chat.id, first);
      return chat.id;
    },
    takeFirst: id => {
      const first = firstsRef.current.get(id);
      firstsRef.current.delete(id);
      return first;
    },
    remove: id => {
      convos.remove(id);
      setMessages(current => {
        const { [id]: _gone, ...rest } = current;
        return rest;
      });
    },
    rename: convos.rename,
    clear: () => {
      convos.setConversations([]);
      setMessages({});
    },
    modelId,
    setModelId,
    projectId,
    setProjectId,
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

/** The model picked, by id, and its name. */
export function modelById(id: string) {
  return [...MODELS, ENDPOINT].find(model => model.id === id) ?? MODELS[1];
}

/**
 * Where a chat stands for the list: a reply on its way, or one waiting on
 * the user.
 */
export function statusOf(
  list: ChatMessage[]
): 'writing' | 'waiting' | undefined {
  const last = list[list.length - 1];
  if (!last || last.role !== 'assistant') return undefined;
  if (last.status === 'streaming' || last.status === 'pending')
    return 'writing';
  if (last.status === 'awaiting-action') return 'waiting';
  return undefined;
}

/** A chat's words, for the list's search. */
export const wordsOf = (list: ChatMessage[]) => list.map(textOf).join(' ');
