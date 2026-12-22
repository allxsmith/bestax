// The words for a command the user changed before running it. The script
// knows only its own commands, so an edited one gets a note that names what
// ran, and a reply that claims no result.
import type {
  ChatRequestContext,
  ChatToolCallPart,
} from '@allxsmith/bestax-ai';
import type { DemoAction, DemoScript } from '../blocks/chat-demo';

const EDITED_REPLY =
  "You changed the command, and this demo doesn't run anything, so I have no result to report. In your app, I'd read what the command printed and go on from there.";

/** The action as it was run: its own words, or an edited command's. */
export function asRun(action: DemoAction, call: ChatToolCallPart): DemoAction {
  const input = (call.approval?.input ?? call.input) as
    { body?: string } | undefined;
  const command = (input?.body ?? action.body).trim();
  if (command === action.body.trim()) return action;
  return {
    ...action,
    // A function, so a `$` in the command isn't read as a pattern.
    doneNote: command
      ? action.doneNote.replace(action.body, () => command)
      : 'The command was empty, so nothing ran.',
    done: EDITED_REPLY,
  };
}

/** The script with the words of the command a request goes on from. */
export function scriptAsRun(
  script: DemoScript,
  { messages }: ChatRequestContext
): DemoScript {
  const last = messages[messages.length - 1];
  if (last?.role !== 'assistant') return script;
  const call = [...last.parts]
    .reverse()
    .find((part): part is ChatToolCallPart => part.type === 'tool-call');
  const action = script.prompts.find(
    ({ reply }) => reply.action && reply.action.tool === call?.toolName
  )?.reply.action;
  if (!call || !action) return script;
  // One object for every reply that offers it: the script refuses two
  // actions that share a tool's name.
  const ran = asRun(action, call);
  return {
    ...script,
    prompts: script.prompts.map(prompt =>
      prompt.reply.action === action
        ? { ...prompt, reply: { ...prompt.reply, action: ran } }
        : prompt
    ),
  };
}
