# Chat demo

`ChatDemo` is a chat window on `@allxsmith/bestax-ai` that answers from a script, so it runs in the
browser with no server, no account and no key. It holds the conversation with bestax-ai's `useChat`
on `scriptedAdapter`, and draws it with the kit's `ChatThread`, `ChatEntry`, `Markdown`, `FileCard`
and `Composer`.

## The script

A `DemoScript` (in `script.ts`) says everything the assistant says: its name and icon, the docs it
answers from, the greeting, the starter prompts with their replies, the empty chat's words, a reply
for anything else and one for a message with files. A reply is markdown, the docs it drew on, and
optionally an action that waits for the user's yes, such as sending an email.

- The first starter prompt is asked and answered as the chat opens, so the window shows a reply at
  once. Pass `answered={false}` to open with the greeting alone.
- A reply's sources travel as the AI SDK stream's `source-document` chunks, and its action as a
  tool call (`tool-input-available`), which `useChat` holds for a decision because the tool needs
  approval. Approved, its `execute` runs, which in the demo does nothing, and the script's `done`
  words stream into the same reply; refused, its `refused` words do.
- With reduced motion asked for, a reply arrives whole.

## An app of several conversations

A chat app opens each conversation on its own history and answers from its own script. The
script's types and helpers carry that:

- A reply can be `parts` in order, markdown and data, in place of `text`: the steps it took
  before its answer, say, and a file it changed after it. A data part arrives as bestax-ai's data
  part under its `name`, and its `frames` are earlier states it streams through on the way, each
  held a moment, so a list of steps can tick off. A reply's `metadata`, such as the model that
  wrote it, rides on the stream's start.
- `conversationMessages(id, turns)` turns a stored conversation into the messages useChat opens
  with: the user's turns with their files, the replies with their parts, a reply that failed
  partway (`error`), and, as the last turn, one whose action still waits for a decision. Offer
  that action in the script the conversation runs, so the decision finds its words.
- `replyEnded(messages)` words how the last reply ended, for ChatThread's
  `labels.replyFinished`: without it, a reply the user stopped is announced as finished.
- `ChatDemo` opens on such a history with `history`, and draws data parts with `renderData`. An
  app with a layout of its own uses the helpers with `useChat` directly.

## Making it real

Swap `scriptedAdapter` for one of bestax-ai's adapters (`anthropicAdapter`, `openAIAdapter`,
`aiSdkAdapter`, `textAdapter` or `sseAdapter`) pointed at your own server route, which holds the
API key; the browser never sees one. Replace each tool's `execute` with the real action, and check
the call again on your server before acting on it. The bestax-ai docs (`useChat`, "Server
Routes") have a route for each provider.

## Pieces bestax-ai doesn't have yet

`parts.tsx` builds four pieces from bestax-bulma components until the kit ships its own (its plan
lists `Suggestions`, `MessageActions`, `Sources` and `Approval`): the starter prompts as chips or
cards, a reply's sources as Tags, the copy, rate and rewrite buttons under a reply, and the card an
action waits on. When the kit has them, use the kit's.
