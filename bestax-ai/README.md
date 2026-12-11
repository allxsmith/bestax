# @allxsmith/bestax-ai

[![npm version](https://img.shields.io/npm/v/@allxsmith/bestax-ai.svg)](https://www.npmjs.com/package/@allxsmith/bestax-ai)
[![npm downloads](https://img.shields.io/npm/dm/@allxsmith/bestax-ai.svg)](https://www.npmjs.com/package/@allxsmith/bestax-ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Socket Badge](https://badge.socket.dev/npm/package/@allxsmith/bestax-ai/latest)](https://socket.dev/npm/package/@allxsmith/bestax-ai/overview)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/allxsmith/bestax/badge)](https://scorecard.dev/viewer/?uri=github.com/allxsmith/bestax)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/14361/badge)](https://www.bestpractices.dev/projects/14361)
[![npm provenance](https://img.shields.io/badge/npm-provenance-3fb950.svg)](https://www.npmjs.com/package/@allxsmith/bestax-ai#provenance)
[![Security policy](https://img.shields.io/badge/security-policy-blue.svg)](https://github.com/allxsmith/bestax/blob/main/SECURITY.md)

Components for building AI app interfaces with [bestax-bulma](https://bestax.io): chat, a streaming
markdown renderer, a chat hook with adapters for your own server endpoint, and views that show what
an agent is doing, in Bulma's look.

Its components arrive one at a time, and [the AI kit's tracker](https://github.com/allxsmith/bestax/issues/2459)
holds the plan. So far:

- **[`ChatEntry`](https://bestax.io/docs/api/ai/chatentry)** renders one message in a chat, a
  user's in a bubble and an assistant's as prose, with who sent it, an avatar, a time, its status
  and its actions.
- **[`ChatThread`](https://bestax.io/docs/api/ai/chatthread)** lays out a conversation's
  messages as a log that follows a reply as it streams in, stops before the question scrolls out of
  view, and jumps back to the latest.
- **[`Composer`](https://bestax.io/docs/api/ai/composer)** is the box where a message is written
  and sent: it grows with the text, sends on Enter, stops a reply while one streams, and takes
  files from its file button, a paste or a drop.
- **[`Markdown`](https://bestax.io/docs/api/ai/markdown)** renders markdown, such as a model's
  reply, as it streams in: CommonMark with GitHub's tables, strikethrough, task lists and bare-URL
  links, code in bestax-bulma's `CodeBlock`, and half-written markup held back until it's whole.
- **[`useChat`](https://bestax.io/docs/api/ai/usechat)** holds a chat and streams each reply from
  your own server route, through an adapter for Anthropic's Messages API, OpenAI-compatible chat
  completions, the Vercel AI SDK's UI message stream, or plain text and server-sent events.
- **[`useConvos`](https://bestax.io/docs/api/ai/useconvos)** holds the list of conversations.

```tsx
import {
  ChatEntry,
  Markdown,
  useChat,
  anthropicAdapter,
} from '@allxsmith/bestax-ai';

function Chat() {
  const { messages, send } = useChat({
    adapter: anthropicAdapter({ url: '/api/chat' }),
  });
  // Call `send` from your form, and render each message in a ChatEntry, with
  // its text as markdown.
  return messages.map(message => (
    <ChatEntry key={message.id} sender={message.role} status={message.status}>
      {message.parts.map(part =>
        part.type === 'text' ? (
          <Markdown
            key={part.id}
            content={part.text}
            isStreaming={part.state === 'streaming'}
          />
        ) : null
      )}
    </ChatEntry>
  ));
}
```

The kit's stylesheet loads after bestax-bulma's. With `classPrefix="bestax-"`, load
`versions/bestax-ai-prefixed.css` beside bestax-bulma's prefixed build instead.

```tsx
import '@allxsmith/bestax-bulma/bestax.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
```

## Design

- **No runtime dependencies.** React, React DOM and `@allxsmith/bestax-bulma` are peers, the copies
  your app already has. The markdown renderer and the chat hook are written for this package.
- **Model output stays text.** A reply renders as React elements, never as HTML.
- **Your keys stay on your server.** An adapter takes your own route's URL, never a provider's API
  key, and tool calls wait for the user's decision unless you say they needn't.
- **bestax-bulma underneath.** The components build on bestax-bulma's and follow its conventions,
  so they take Bulma's colors, dark mode and your `ConfigProvider` class prefix. The kit's own
  stylesheet reads Bulma's `--bulma-*` variables and holds none of Bulma.

## Documentation

- [AI kit overview](https://bestax.io/docs/api/ai/overview)
- [ChatEntry](https://bestax.io/docs/api/ai/chatentry)
- [ChatThread](https://bestax.io/docs/api/ai/chatthread)
- [Composer](https://bestax.io/docs/api/ai/composer)
- [Markdown](https://bestax.io/docs/api/ai/markdown)
- [useChat](https://bestax.io/docs/api/ai/usechat), with a server route for each provider
- [useConvos](https://bestax.io/docs/api/ai/useconvos)

## License

MIT
