// One chat's conversation: bestax-ai's useChat on the scripted adapter, so
// it runs with no server and no key. The chat answers from its own replies
// and a new chat's starting points, each reply carries the model picked,
// and a command waits for a yes unless Settings lets tests run on their own.
//
// To make it real, replace `scriptedAdapter(...)` with one of bestax-ai's
// adapters pointed at your own server route (README, "A real model").
import { useMemo } from 'react';
import {
  scriptedAdapter,
  useChat,
  type ChatRequestContext,
  type ScriptedChunk,
} from '@allxsmith/bestax-ai';
import { usePrefersReducedMotion } from '@allxsmith/bestax-bulma';
import {
  actionsOf,
  normalize,
  replyTo,
  textOf,
  type DemoScript,
} from '../blocks/chat-demo';
import { useSettings } from '../settings.tsx';
import { scriptAsRun } from './edited.ts';
import { FALLBACK, FILES_REPLY, READ_ONLY_TOOLS, STARTERS } from './seed.ts';
import { modelById, useChats, type Chat } from './store.tsx';

/** What every chat's script shares: who answers, and what it says to anything else. */
const BASE: Omit<DemoScript, 'prompts'> = {
  name: 'Slatewing',
  icon: 'feather-pointed',
  workspace: 'Quillwren Studio',
  docs: [],
  greeting: '',
  emptyTitle: 'What should we fix or build?',
  emptyText:
    "Slatewing reads this project's files and asks before it runs anything.",
  fallback: FALLBACK,
  files: FILES_REPLY,
  placeholder: 'Ask Slatewing to change, explain or write code',
  note: 'A scripted demo: what you type stays in your browser.',
};

/** A reply's chunks with the model that wrote it on their start. */
const withModel = (chunks: ScriptedChunk[], model: string): ScriptedChunk[] =>
  chunks.map(chunk =>
    chunk.type === 'start' ? { ...chunk, messageMetadata: { model } } : chunk
  );

/**
 * The request with the files off its last message when the script knows the
 * question: it answers a message with files by naming them, and a question
 * it knows has a reply of its own.
 */
function asKnown(
  script: DemoScript,
  context: ChatRequestContext
): ChatRequestContext {
  const last = context.messages[context.messages.length - 1];
  if (last?.role !== 'user') return context;
  const asked = normalize(textOf(last));
  if (!script.prompts.some(p => normalize(p.prompt) === asked)) return context;
  return {
    ...context,
    messages: [
      ...context.messages.slice(0, -1),
      { ...last, parts: last.parts.filter(part => part.type !== 'file') },
    ],
  };
}

export function useScriptedChat(chat: Chat) {
  const store = useChats();
  const { settings } = useSettings();
  const reduced = usePrefersReducedMotion();
  const ownPrompts = chat.metadata?.prompts;
  const script = useMemo<DemoScript>(
    () => ({
      ...BASE,
      prompts: [...(ownPrompts ?? []), ...STARTERS.map(s => s.prompt)],
    }),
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
          withModel(
            replyTo(scriptAsRun(script, context), asKnown(script, context)),
            typeof context.body?.model === 'string' ? context.body.model : ''
          ),
        delay: reduced ? 0 : 22,
      }),
    [script, reduced]
  );
  const actions = useMemo(() => actionsOf(script), [script]);
  const tools = useMemo(
    () =>
      Object.fromEntries(
        [...actions.keys()].map(tool => [
          tool,
          {
            // "Ask for changes only" lets a command that changes no file
            // run without asking. Anything else asks, whatever Settings holds.
            needsApproval:
              settings.askFor !== 'changes' || !READ_ONLY_TOOLS.has(tool),
            // Approved, the command "runs": in the demo, nothing does.
            execute: async () => ({ done: true }),
          },
        ])
      ),
    [actions, settings.askFor]
  );
  const result = useChat({
    adapter,
    tools,
    body: { model },
    defaultMessages: store.messagesOf(chat.id),
    onMessagesChange: list => store.save(chat.id, list),
  });
  return { ...result, actions };
}
