// One chat's conversation: bestax-ai's useChat on the scripted adapter, so
// it runs with no server and no key. The chat answers from its own replies
// and a new chat's starting points, thinking first, and each reply carries
// the model picked.
//
// To make it real, replace `scriptedAdapter(...)` with one of bestax-ai's
// adapters pointed at your own server route (README, "A real model"). The
// key stays on that server: nothing here holds one.
import { useLayoutEffect, useMemo, useState } from 'react';
import {
  scriptedAdapter,
  useChat,
  type ChatMessage,
  type ChatRequestContext,
  type ScriptedChunk,
} from '@allxsmith/bestax-ai';
import { usePrefersReducedMotion } from '@allxsmith/bestax-bulma';
import { normalize, replyChunks, textOf } from '../blocks/chat-demo';
import { thinkingChunks } from './parts.ts';
import {
  COMMON,
  FALLBACK,
  FILES_REPLY,
  STARTERS,
  modelById,
  type SkimPrompt,
  type SkimReply,
} from './seed.ts';
import { useChats, type Chat } from './store.tsx';

/** The reply the script holds for the last message, or what it says to anything else. */
function replyFor(
  prompts: SkimPrompt[],
  { messages }: ChatRequestContext
): SkimReply {
  const last = [...messages].reverse().find(m => m.role === 'user');
  const files = (last?.parts ?? []).flatMap(part =>
    part.type === 'file' ? [part.name ?? 'a file'] : []
  );
  if (files.length) return FILES_REPLY(files);
  const asked = last ? normalize(textOf(last)) : '';
  return prompts.find(p => normalize(p.prompt) === asked)?.reply ?? FALLBACK;
}

/** A reply's chunks: the model on its start, its thinking, then the answer. */
function chunksOf(reply: SkimReply, model: string): ScriptedChunk[] {
  const [start, ...rest] = replyChunks({ ...reply, metadata: { model } });
  return [
    start,
    ...(reply.thinking ? thinkingChunks(reply.thinking) : []),
    ...rest,
  ];
}

/**
 * Each message's parent, as useChat reads it: the one it names, or the
 * message before it where it names none.
 */
function parentsOf(list: ChatMessage[]) {
  const parents = new Map<string, string | null>();
  list.forEach((message, index) =>
    parents.set(
      message.id,
      message.parentId === undefined
        ? (list[index - 1]?.id ?? null)
        : message.parentId
    )
  );
  return parents;
}

/** The first take a chat was left showing that isn't on show, if there is one. */
function takeToRestore(
  left: { all: ChatMessage[]; shown: string[] },
  messages: ChatMessage[]
) {
  const parents = parentsOf(left.all);
  const showing = new Set(messages.map(message => message.id));
  const missing = left.shown.find(id => !showing.has(id) && parents.has(id));
  if (!missing) return undefined;
  const parent = parents.get(missing);
  // The take on show in the missing one's place has the same parent.
  const inPlace = messages.find(message => parents.get(message.id) === parent);
  if (!inPlace) return undefined;
  const takes = left.all.filter(message => parents.get(message.id) === parent);
  return {
    from: inPlace.id,
    index: takes.findIndex(message => message.id === missing),
  };
}

export function useScriptedChat(chat: Chat) {
  const store = useChats();
  const reduced = usePrefersReducedMotion();
  const ownPrompts = chat.metadata?.prompts;
  const prompts = useMemo<SkimPrompt[]>(
    () => [...(ownPrompts ?? []), ...STARTERS.map(s => s.prompt), ...COMMON],
    [ownPrompts]
  );
  // The model rides in each request's body, which useChat reads as the
  // request is made, so a pick mid-chat reaches the next reply without
  // starting the chat over.
  const model = modelById(store.modelOf(chat.id)).name;
  const adapter = useMemo(
    () =>
      scriptedAdapter({
        reply: context =>
          chunksOf(
            replyFor(prompts, context),
            typeof context.body?.model === 'string' ? context.body.model : ''
          ),
        delay: reduced ? 0 : 22,
      }),
    [prompts, reduced]
  );
  const chatState = useChat({
    adapter,
    body: { model },
    defaultMessages: store.messagesOf(chat.id),
    onMessagesChange: list => store.save(chat.id, list),
  });
  // The store keeps every take of a rewritten reply. It is told which ones
  // the page shows, so a shared link and the search read the chat as it reads.
  const { show } = store;
  const { messages, switchBranch } = chatState;
  const ids = messages.map(message => message.id).join();
  // A chat opened again starts on the newest take of each reply. It is put
  // back on the takes it showed when it was left, one at a time, before the
  // store is told anything or the page draws the chat, so a place kept in it
  // is still there to go back to.
  const [left] = useState(() => ({
    all: store.messagesOf(chat.id),
    shown: store.threadOf(chat.id).map(message => message.id),
  }));
  const [ready, setReady] = useState(false);
  const next = ready ? undefined : takeToRestore(left, messages);
  if (!ready && !next) setReady(true);
  useLayoutEffect(() => {
    if (next) switchBranch(next.from, next.index);
    else show(chat.id, ids ? ids.split(',') : []);
    // `next` is made anew at each render and `messages` at every word of a
    // reply. Both change with `ids`, which is when the takes on show do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, chat.id, ids, ready, switchBranch]);
  return { ...chatState, ready };
}
