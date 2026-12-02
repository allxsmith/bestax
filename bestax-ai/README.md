# @allxsmith/bestax-ai

Components for building AI app interfaces with [bestax-bulma](https://bestax.io): chat, a streaming
markdown renderer, a chat hook with adapters for your own server endpoint, and views that show what
an agent is doing, in Bulma's look.

Its components arrive one at a time, and [the AI kit's tracker](https://github.com/allxsmith/bestax/issues/2459)
holds the plan. So far:

- **[`Markdown`](https://bestax.io/docs/api/ai/markdown)** renders markdown, such as a model's
  reply, as it streams in: CommonMark with GitHub's tables, strikethrough, task lists and bare-URL
  links, code in bestax-bulma's `CodeBlock`, and half-written markup held back until it's whole.
- **[`useChat`](https://bestax.io/docs/api/ai/usechat)** holds a chat and streams each reply from
  your own server route, through an adapter for Anthropic's Messages API, OpenAI-compatible chat
  completions, the Vercel AI SDK's UI message stream, or plain text and server-sent events.
- **[`useConvos`](https://bestax.io/docs/api/ai/useconvos)** holds the list of conversations.

```tsx
import { Markdown, useChat, anthropicAdapter } from '@allxsmith/bestax-ai';

function Chat() {
  const { messages, send } = useChat({
    adapter: anthropicAdapter({ url: '/api/chat' }),
  });
  // Call `send` from your form, and render each reply's text as markdown.
  return messages.map(message =>
    message.parts.map(part =>
      part.type === 'text' ? (
        <Markdown
          key={part.id}
          content={part.text}
          isStreaming={part.state === 'streaming'}
        />
      ) : null
    )
  );
}
```

## Design

- **No runtime dependencies.** React, React DOM and `@allxsmith/bestax-bulma` are peers, the copies
  your app already has. The markdown renderer and the chat hook are written for this package.
- **Model output stays text.** A reply renders as React elements, never as HTML.
- **Your keys stay on your server.** An adapter takes your own route's URL, never a provider's API
  key, and tool calls wait for the user's decision unless you say they needn't.
- **bestax-bulma underneath.** The components build on bestax-bulma's and follow its conventions,
  so they take Bulma's colors, dark mode and your `ConfigProvider` class prefix.

## Documentation

- [AI kit overview](https://bestax.io/docs/api/ai/overview)
- [Markdown](https://bestax.io/docs/api/ai/markdown)
- [useChat](https://bestax.io/docs/api/ai/usechat), with a server route for each provider
- [useConvos](https://bestax.io/docs/api/ai/useconvos)

## License

MIT
