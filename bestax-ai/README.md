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
