// INTERNAL: not exported from src/index.ts.
import type { ChatMessage } from './types';

/** The key the messages that start a conversation share as their parent. */
export const ROOT = '';

/**
 * The parent of each message, by id, with `ROOT` for none. A message with
 * no `parentId` follows the one before it in the array, and one whose parent
 * isn't in the list starts the conversation.
 */
export function parentsOf(messages: ChatMessage[]): Map<string, string> {
  const ids = new Set(messages.map(message => message.id));
  const parents = new Map<string, string>();
  messages.forEach((message, index) => {
    const parent =
      message.parentId === undefined
        ? (messages[index - 1]?.id ?? ROOT)
        : message.parentId;
    parents.set(message.id, parent !== null && ids.has(parent) ? parent : ROOT);
  });
  return parents;
}

/** Each parent's children, in array order. */
export function childrenOf(
  messages: ChatMessage[],
  parents = parentsOf(messages)
): Map<string, ChatMessage[]> {
  const children = new Map<string, ChatMessage[]>();
  for (const message of messages) {
    const parent = parents.get(message.id)!;
    const list = children.get(parent);
    if (list) list.push(message);
    else children.set(parent, [message]);
  }
  return children;
}

/**
 * The visible branch, oldest first: from the start, at each fork the child
 * `selected` names, or the newest one when it names none there.
 */
export function visiblePath(
  messages: ChatMessage[],
  selected: Record<string, string>
): ChatMessage[] {
  const children = childrenOf(messages);
  const path: ChatMessage[] = [];
  const seen = new Set<string>();
  let at = ROOT;
  for (;;) {
    const list = children.get(at);
    if (!list) return path;
    const pick =
      list.find(message => message.id === selected[at]) ??
      list[list.length - 1];
    // A `parentId` cycle would loop for ever.
    if (seen.has(pick.id)) return path;
    seen.add(pick.id);
    path.push(pick);
    at = pick.id;
  }
}

/**
 * The parent a new message needs, written so a plain thread stays plain:
 * left out when the parent is the last message in the array already.
 */
export function linkTo(
  messages: ChatMessage[],
  parentId: string | null
): { parentId?: string | null } {
  const last = messages[messages.length - 1];
  if (last ? last.id === parentId : parentId === null) return {};
  return { parentId };
}
