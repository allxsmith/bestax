# @allxsmith/bestax-ai

Components for building AI app interfaces with [bestax-bulma](https://bestax.io): chat, a streaming
markdown renderer, a chat hook with adapters for your own server endpoint, and views that show what
an agent is doing, in Bulma's look.

Its components arrive one at a time, and [the AI kit's tracker](https://github.com/allxsmith/bestax/issues/2459)
holds the plan. So far:

- **[`Markdown`](https://bestax.io/docs/api/ai/markdown)** renders markdown, such as a model's
  reply, as it streams in: CommonMark with GitHub's tables, strikethrough, task lists and bare-URL
  links, code in bestax-bulma's `CodeBlock`, and half-written markup held back until it's whole.

```tsx
import { Markdown } from '@allxsmith/bestax-ai';

<Markdown content={reply} isStreaming={status === 'streaming'} />;
```

## Design

- **No runtime dependencies.** React, React DOM and `@allxsmith/bestax-bulma` are peers, the copies
  your app already has. The markdown renderer and the chat hook are written for this package.
- **Model output stays text.** A reply renders as React elements, never as HTML.
- **bestax-bulma underneath.** The components build on bestax-bulma's and follow its conventions,
  so they take Bulma's colors, dark mode and your `ConfigProvider` class prefix.

## Documentation

- [AI kit overview](https://bestax.io/docs/api/ai/overview)
- [Markdown](https://bestax.io/docs/api/ai/markdown)

## License

MIT
