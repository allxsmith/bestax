import {
  useInsertionEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { createId } from './chat/util';

/** One conversation in the list. */
export interface ChatConversation<TMetadata = unknown> {
  /** Unique within the list. Pass it as the chat's `key`. */
  id: string;
  /** The title to show. Empty until it's given one. */
  title: string;
  /** When it was created, in milliseconds since the epoch. */
  createdAt: number;
  /** When it last changed, set by `update` and `rename`. */
  updatedAt?: number;
  /** Whether it's pinned. */
  pinned?: boolean;
  /** The app's own data. The hook never reads it. */
  metadata?: TMetadata;
}

/** Options for useConvos. */
export interface UseConvosOptions<TMetadata = unknown> {
  /**
   * The conversations, when you hold the list. Each call builds on the list
   * you pass, so a change you don't pass back is dropped, and two changes
   * in one handler, a `create` then a `rename`, need the first passed back
   * before the second.
   */
  conversations?: ChatConversation<TMetadata>[];
  /** The conversations to start with, when the hook holds the list. */
  defaultConversations?: ChatConversation<TMetadata>[];
  /** Called with the new list each time it changes. */
  onConversationsChange?: (
    conversations: ChatConversation<TMetadata>[]
  ) => void;
  /** The open conversation's id, or `null` for none, when you hold it. */
  activeId?: string | null;
  /**
   * The conversation open to start with, when the hook holds it.
   * @defaultValue null
   */
  defaultActiveId?: string | null;
  /** Called with the open conversation's id each time it changes. */
  onActiveIdChange?: (activeId: string | null) => void;
  /** Makes the id of each new conversation. */
  generateId?: () => string;
}

/** What `create` takes. */
export interface ChatConversationInit<TMetadata = unknown> {
  /**
   * The title to show.
   * @defaultValue ''
   */
  title?: string;
  /** The app's own data for it. */
  metadata?: TMetadata;
  /**
   * Whether the new conversation opens.
   * @defaultValue true
   */
  activate?: boolean;
}

/** What useConvos returns. */
export interface UseConvosResult<TMetadata = unknown> {
  /** The conversations, in the order they're held: a new one goes first. */
  conversations: ChatConversation<TMetadata>[];
  /** The open conversation's id, or `null`. */
  activeId: string | null;
  /** The open conversation, when it's in the list. */
  active: ChatConversation<TMetadata> | undefined;
  /** Opens a conversation, or none with `null`. */
  setActiveId: (activeId: string | null) => void;
  /** Adds a conversation at the start of the list, opens it, and returns it. */
  create: (
    init?: ChatConversationInit<TMetadata>
  ) => ChatConversation<TMetadata>;
  /** Gives a conversation a new title. */
  rename: (id: string, title: string) => void;
  /** Pins or unpins a conversation. */
  pin: (id: string, pinned?: boolean) => void;
  /** Removes a conversation. Removing the open one leaves none open. */
  remove: (id: string) => void;
  /**
   * Changes a conversation's fields, such as its metadata, and sets its
   * `updatedAt`, such as when a message is sent in it.
   */
  update: (
    id: string,
    changes: Partial<Omit<ChatConversation<TMetadata>, 'id'>>
  ) => void;
  /**
   * Replaces the list. A function gets the newest list, and React may run
   * it again, as it does any state update, so keep it pure.
   */
  setConversations: (
    next:
      | ChatConversation<TMetadata>[]
      | ((
          previous: ChatConversation<TMetadata>[]
        ) => ChatConversation<TMetadata>[])
  ) => void;
}

/** The state setters the store drives. */
interface ConvosSetters<TMetadata> {
  setList: Dispatch<SetStateAction<ChatConversation<TMetadata>[]>>;
  setActive: Dispatch<SetStateAction<string | null>>;
}

/**
 * The list, open id and options that calls read. Held by the caller,
 * they're what the newest render passed, so a change the caller didn't
 * take is never built on. Held by the hook, they're the store's own, with
 * every change made so far, so a `create` and a `rename` in one handler
 * both see the new conversation, and no render takes them back.
 */
class ConvosStore<TMetadata> {
  options: UseConvosOptions<TMetadata>;
  /**
   * The list and the open id the hook holds, once React renders every
   * change made so far. Only the store's calls change them. A render can
   * be behind them, such as an urgent one while a change made in a
   * transition waits, so taking what it had would undo that change.
   */
  private ownList: ChatConversation<TMetadata>[];
  private ownActive: string | null;
  private readonly set: ConvosSetters<TMetadata>;

  constructor(
    set: ConvosSetters<TMetadata>,
    options: UseConvosOptions<TMetadata>,
    ownList: ChatConversation<TMetadata>[],
    ownActive: string | null
  ) {
    this.set = set;
    this.options = options;
    this.ownList = ownList;
    this.ownActive = ownActive;
  }

  /** Takes the options a commit passes, and the list and open id with them. */
  sync(options: UseConvosOptions<TMetadata>) {
    this.options = options;
  }

  get conversations() {
    return this.options.conversations ?? this.ownList;
  }

  get activeId() {
    return this.options.activeId !== undefined
      ? this.options.activeId
      : this.ownActive;
  }

  setConversations = (
    next:
      | ChatConversation<TMetadata>[]
      | ((
          previous: ChatConversation<TMetadata>[]
        ) => ChatConversation<TMetadata>[])
  ) => {
    const list = typeof next === 'function' ? next(this.conversations) : next;
    // Held here, the change is the list now, and React applies it to the
    // list it has, so one it hasn't rendered yet stays under it. Held by
    // the caller, it's a proposal until they pass it back, so the next
    // call builds on theirs.
    if (this.options.conversations === undefined) {
      this.ownList = list;
      this.set.setList(next);
    }
    this.options.onConversationsChange?.(list);
  };

  setActiveId = (id: string | null) => {
    if (this.options.activeId === undefined) {
      this.ownActive = id;
      this.set.setActive(id);
    }
    this.options.onActiveIdChange?.(id);
  };

  update = (
    id: string,
    changes: Partial<Omit<ChatConversation<TMetadata>, 'id'>>
  ) => {
    // Once, so React applying the change again gives the same list.
    const updatedAt = Date.now();
    this.setConversations(list =>
      list.map(conversation =>
        conversation.id === id
          ? { ...conversation, updatedAt, ...changes, id }
          : conversation
      )
    );
  };

  create = (init: ChatConversationInit<TMetadata> = {}) => {
    const conversation: ChatConversation<TMetadata> = {
      id: (this.options.generateId ?? createId)(),
      title: init.title ?? '',
      createdAt: Date.now(),
      ...(init.metadata !== undefined ? { metadata: init.metadata } : {}),
    };
    this.setConversations(list => [conversation, ...list]);
    // `onConversationsChange` is the app's, and may have removed it again.
    // The caller's own list is a proposal until they pass it back, so only
    // the hook's own is checked.
    const kept =
      this.options.conversations !== undefined ||
      this.ownList.some(entry => entry.id === conversation.id);
    if (init.activate !== false && kept) this.setActiveId(conversation.id);
    return conversation;
  };

  rename = (id: string, title: string) => this.update(id, { title });

  pin = (id: string, pinned = true) =>
    this.setConversations(list =>
      list.map(conversation =>
        conversation.id === id ? { ...conversation, pinned } : conversation
      )
    );

  remove = (id: string) => {
    this.setConversations(list =>
      list.filter(conversation => conversation.id !== id)
    );
    if (this.activeId === id) this.setActiveId(null);
  };
}

/**
 * Holds the list of conversations for a sidebar: the conversations, which
 * one is open, and creating, renaming, pinning and removing them. It holds
 * no messages. Give each conversation's chat the conversation's id as its
 * `key`, so switching starts the chat afresh and stops a reply still
 * streaming, and load and save each conversation's messages in your app.
 *
 * Hold the list yourself with `conversations` and `onConversationsChange`,
 * and the open one with `activeId` and `onActiveIdChange`, or let the hook
 * hold either.
 *
 * @function useConvos
 * @param options - The list, the open conversation, and the callbacks.
 * @returns The conversations, the open one, and what to do with them.
 */
export function useConvos<TMetadata = unknown>(
  options: UseConvosOptions<TMetadata> = {}
): UseConvosResult<TMetadata> {
  const [ownList, setOwnList] = useState<ChatConversation<TMetadata>[]>(
    () => options.defaultConversations ?? []
  );
  const [ownActive, setOwnActive] = useState<string | null>(
    () => options.defaultActiveId ?? null
  );
  const conversations = options.conversations ?? ownList;
  const activeId =
    options.activeId !== undefined ? options.activeId : ownActive;

  const [store] = useState(
    () =>
      new ConvosStore<TMetadata>(
        { setList: setOwnList, setActive: setOwnActive },
        options,
        ownList,
        ownActive
      )
  );
  // In an insertion effect: React runs it in the commit before any layout
  // effect in the tree, a child's included, so a call a child's layout
  // effect makes builds on what the caller passes now, and only for a
  // render that commits, so a render React throws away, such as a
  // transition's that hasn't committed, never reaches the store.
  useInsertionEffect(() => {
    store.sync(options);
  });

  return {
    conversations,
    activeId,
    active: conversations.find(conversation => conversation.id === activeId),
    setActiveId: store.setActiveId,
    create: store.create,
    rename: store.rename,
    pin: store.pin,
    remove: store.remove,
    update: store.update,
    setConversations: store.setConversations,
  };
}
