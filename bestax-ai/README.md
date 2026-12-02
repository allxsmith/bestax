# @allxsmith/bestax-ai

Components for building AI app interfaces with [bestax-bulma](https://bestax.io): chat, a streaming
markdown renderer, a chat hook with adapters for your own server endpoint, and views that show what
an agent is doing, in Bulma's look.

**The data layer is here; the components arrive one at a time.** `useChat` holds a chat and
streams each reply from your own server route, through an adapter for Anthropic's Messages API,
OpenAI-compatible chat completions, the Vercel AI SDK's UI message stream, or plain text and
server-sent events. `useConvos` holds the list of conversations. [The AI kit's
tracker](https://github.com/allxsmith/bestax/issues/2459) holds the plan.

```tsx
import { useChat, anthropicAdapter } from '@allxsmith/bestax-ai';

function Chat() {
  const { messages, status, send, stop } = useChat({
    adapter: anthropicAdapter({ url: '/api/chat' }),
  });
  // Render `messages`, and call `send` from your form.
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
- [useChat](https://bestax.io/docs/api/ai/usechat), with a server route for each provider
- [useConvos](https://bestax.io/docs/api/ai/useconvos)

## License

MIT
