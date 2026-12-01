---
title: AI kit
sidebar_label: Overview
sidebar_position: 1
description: The AI kit, @allxsmith/bestax-ai, is a package of its own for building the interface of an AI app with bestax-bulma. Its components arrive one at a time.
---

# AI kit

## Overview

The AI kit is a package of its own, `@allxsmith/bestax-ai`, for building the interface of an AI app
with bestax-bulma: a chat thread and a composer, replies that render markdown as they stream in, and
views that show what an agent is doing and ask before it acts. Its components will build on
bestax-bulma's, so they take Bulma's colors, dark mode and your class prefix, and the package
installs nothing else.

It has no components yet. They arrive one at a time, starting with a streaming markdown renderer and
a chat hook with adapters for your own server endpoint, and each one gets its page in this section.
[The AI kit's tracker](https://github.com/allxsmith/bestax/issues/2459) holds the plan and the
order.

---

## Import

Each AI component imports from `@allxsmith/bestax-ai`, beside what you import from
`@allxsmith/bestax-bulma`. The package takes React, React DOM and bestax-bulma as peers, the copies
your app already has.

---

## What's planned

None of this has shipped yet. These are the decisions
[the tracker](https://github.com/allxsmith/bestax/issues/2459) records for the components to come,
and each one's page will say what it does once it lands.

- **Replies stay text.** Whatever a model writes will render as React elements, never as HTML, so
  markup inside a reply shows as text.
- **Your keys stay on your server.** The chat hook will read a stream from your own endpoint, and
  no example here will put a provider's API key in the browser.
- **Accessible by default.** The thread will announce when a reply starts and when it's done,
  rather than word by word, every disclosure will be a real button, and motion will follow the
  reader's reduced-motion setting.
