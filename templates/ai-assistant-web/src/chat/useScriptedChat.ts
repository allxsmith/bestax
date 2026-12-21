// One chat's conversation: bestax-ai's useChat on the scripted adapter, so
// it runs with no server and no key. The chat answers from its own replies
// and a new chat's starting points, thinking first, and each reply carries
// the model picked.
//
// To make it real, replace `scriptedAdapter(...)` with one of bestax-ai's
// adapters pointed at your own server route (README, "A real model"). The
// key stays on that server: nothing here holds one.
import { useEffect, useMemo } from 'react';
import {
  scriptedAdapter,
  useChat,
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
  const ids = chatState.messages.map(message => message.id).join();
  useEffect(() => {
    show(chat.id, ids ? ids.split(',') : []);
  }, [show, chat.id, ids]);
  return chatState;
}
