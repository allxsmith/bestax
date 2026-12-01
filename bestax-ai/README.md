# @allxsmith/bestax-ai

Components for building AI app interfaces with [bestax-bulma](https://bestax.io): chat, a streaming
markdown renderer, a chat hook with adapters for your own server endpoint, and views that show what
an agent is doing, in Bulma's look.

**It has no components yet.** They arrive one at a time, starting with the markdown renderer and
the chat hook, and [the AI kit's tracker](https://github.com/allxsmith/bestax/issues/2459) holds the
plan.

## Design

- **No runtime dependencies.** React, React DOM and `@allxsmith/bestax-bulma` are peers, the copies
  your app already has. The markdown renderer and the chat hook are written for this package.
- **Model output stays text.** A reply renders as React elements, never as HTML.
- **bestax-bulma underneath.** The components build on bestax-bulma's and follow its conventions,
  so they take Bulma's colors, dark mode and your `ConfigProvider` class prefix.

## Documentation

- [AI kit overview](https://bestax.io/docs/api/ai/overview)

## License

MIT
