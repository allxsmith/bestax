---
title: AI kit
sidebar_label: Overview
sidebar_position: 1
description: The AI kit, @allxsmith/bestax-ai, is a package of its own for building the interface of an AI app with bestax-bulma. Its pieces arrive one at a time, starting with Markdown and a chat hook with adapters for your own server route.
---

# AI kit

## Overview

The AI kit is a package of its own, `@allxsmith/bestax-ai`, for building the interface of an AI app
with bestax-bulma: a chat thread and a composer, replies that render markdown as they stream in, and
views that show what an agent is doing and ask before it acts. Its components build on
bestax-bulma's, so they take Bulma's colors, dark mode and your class prefix, and the package
installs nothing else.

Its pieces arrive one at a time, and each one gets its page in this section.
[The AI kit's tracker](https://github.com/allxsmith/bestax/issues/2459) holds the plan and the
order.

- [`ChatEntry`](./chatentry.md) renders one message in a chat, a user's in a bubble and an
  assistant's as prose, with who sent it, an avatar, a time, its status and its actions.
- [`ChatThread`](./chatthread.md) lays out a conversation's messages, and follows a reply as it
  streams in.
- [`Composer`](./composer.md) is the box where a message is written and sent, with its
  attachments, and stopped while the reply streams.
- [`FileCard`](./filecard.md) shows a file in a chat, as an attachment in the composer or in a sent
  message.
- [`Markdown`](./markdown.md) renders markdown, such as a model's reply, as it streams in.
- [`ThinkingMark`](./thinkingmark.md) animates your logo while the assistant thinks, with effects
  that combine and a series of frames that change shape from one to the next.
- [`useChat`](./usechat.md) holds a chat and streams each reply from your own server route, through
  an adapter for Anthropic's Messages API, OpenAI-compatible chat completions, the Vercel AI SDK's
  stream, or plain text.
- [`useConvos`](./useconvos.md) holds the list of conversations.

---

## Import

Each export of the AI kit imports from `@allxsmith/bestax-ai`, beside what you import from
`@allxsmith/bestax-bulma`. The package takes React, React DOM and bestax-bulma as peers, the copies
your app already has.

```tsx
import { Markdown, useChat, anthropicAdapter } from '@allxsmith/bestax-ai';
```

The kit's stylesheet loads after bestax-bulma's.
[The AI kit guide](../../guides/library/ai.md#stylesheet) has its prefixed build and its Sass.

```tsx
import '@allxsmith/bestax-bulma/bestax.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
```

---

## What It Holds To

These are the decisions [the tracker](https://github.com/allxsmith/bestax/issues/2459) records for
the whole kit, for what's here and what's still to come.

- **Replies stay text.** Whatever a model writes renders as React elements, never as HTML, so
  markup inside a reply shows as text. [`Markdown`](./markdown.md#security) checks every address
  before it becomes a link, and loads no image unless you allow it.
- **Your keys stay on your server.** The chat hook reads a stream from your own route, and no
  adapter takes a provider's API key. [`useChat`](./usechat.md#server-routes) shows the route for
  each provider.
- **Accessible by default.** A reply is busy while it streams rather than read token by token, and
  [`ChatThread`](./chatthread.md#accessibility) announces when a reply starts and when it's done.
  Every disclosure will be a real button, and motion follows the reader's reduced-motion setting.
