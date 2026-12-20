// INTERNAL: not exported from src/index.ts.
import type { ChatMessage } from './types';

/**
 * The key the messages that start a conversation share as their parent. A
 * symbol, so no message id, `''` included, can be mistaken for it. Stored
 * messages say the same with `parentId: null`.
 */
export const ROOT: unique symbol = Symbol('root');

/** A message's parent: another message's id, or `ROOT`. */
export type ParentKey = string | typeof ROOT;

/** Which child shows at each fork, by its parent. */
export type Selection = ReadonlyMap<ParentKey, string>;

/**
 * The parent of each message, by id, with `ROOT` for none. A message with
 * no `parentId` follows the one before it in the array, and one whose parent
 * isn't in the list starts the conversation.
 */
export function parentsOf(messages: ChatMessage[]): Map<string, ParentKey> {
  const ids = new Set(messages.map(message => message.id));
  const parents = new Map<string, ParentKey>();
  messages.forEach((message, index) => {
    const parent =
      message.parentId === undefined
        ? (messages[index - 1]?.id ?? null)
        : message.parentId;
    parents.set(message.id, parent !== null && ids.has(parent) ? parent : ROOT);
  });
  return parents;
}

/** Each parent's children, in array order. */
export function childrenOf(
  messages: ChatMessage[],
  parents = parentsOf(messages)
): Map<ParentKey, ChatMessage[]> {
  const children = new Map<ParentKey, ChatMessage[]>();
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
 * `selected` names, or the newest one when it names none there. Every step
 * follows a message to its own child, so the walk can't come back round to
 * one it passed, even through a `parentId` cycle in stored messages, which
 * nothing reachable from the start can be part of.
 */
export function visiblePath(
  messages: ChatMessage[],
  selected: Selection
): ChatMessage[] {
  const children = childrenOf(messages);
  const path: ChatMessage[] = [];
  let at: ParentKey = ROOT;
  for (;;) {
    const list = children.get(at);
    if (!list) return path;
    const pick =
      list.find(message => message.id === selected.get(at)) ??
      list[list.length - 1];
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
  parent: ParentKey
): { parentId?: string | null } {
  const parentId = parent === ROOT ? null : parent;
  const last = messages[messages.length - 1];
  if (last ? last.id === parentId : parentId === null) return {};
  return { parentId };
}
