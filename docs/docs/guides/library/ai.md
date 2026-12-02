---
title: AI kit
sidebar_label: AI kit
sidebar_position: 9
description: The AI kit, @allxsmith/bestax-ai, is a package for building the interface of an AI app with bestax-bulma, starting with Markdown, which renders a model's reply as it streams in.
---

# AI kit

The **AI kit** is a package of its own, `@allxsmith/bestax-ai`, for building the interface of an
AI app with bestax-bulma. Its components arrive one at a time, and the first is
[`Markdown`](../../api/ai/markdown.md), which renders a model's reply as it streams in. The reply
comes out as React elements, never as HTML, with its code in bestax-bulma's `CodeBlock` and its
tables in `Table`. [The AI kit overview](../../api/ai/overview.md) lists what's there so far and
links the plan for what comes next.

```tsx live
function example() {
  const reply = `## Debouncing a search box

Wait until the typing stops, then search:

~~~ts
function debounce(run: () => void, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
}
~~~

- Pick a delay that feels **quick** but skips most keystrokes
- Clear the timer when the component _unmounts_`;
  const [length, setLength] = useState(reply.length);

  useEffect(() => {
    if (length >= reply.length) return;
    const timer = setTimeout(() => setLength(n => n + 4), 30);
    return () => clearTimeout(timer);
  }, [length, reply.length]);

  return (
    <>
      <Button size="small" mb="3" onClick={() => setLength(0)}>
        Stream it again
      </Button>
      <Markdown
        content={reply.slice(0, length)}
        isStreaming={length < reply.length}
        showCaret
      />
    </>
  );
}
```

---

## Installation

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-ai
```

</PackageManagerTabs>

The kit takes React, React DOM and bestax-bulma as peers, the copies your app already has, and
installs nothing else. It has no stylesheet of its own to import either: it renders bestax-bulma's
components, so the bestax-bulma stylesheet your app loads styles it.

```tsx
import { Markdown } from '@allxsmith/bestax-ai';
```

---

## What It Holds To

The kit is built to a few decisions, which
[the overview](../../api/ai/overview.md#what-it-holds-to) sets out. In short:

- **Replies stay text.** Whatever a model writes renders as React elements, never as HTML, since a
  prompt injection can put anything in a reply.
- **Your keys stay on your server.** A provider's API key belongs on your server, and no example in
  these docs puts one in the browser.
- **Accessible by default.** A reply is marked busy while it streams, rather than read out token by
  token. [Markdown's Accessibility section](../../api/ai/markdown.md#accessibility) covers the rest.

---

## Rendering a Reply

`Markdown` takes the reply so far as `content`, and `isStreaming` while more is on its way. It's
written for streaming, so half-written markup waits until it's whole rather than flashing on
screen, and [the markdown it reads](../../api/ai/markdown.md#what-it-renders) is CommonMark plus
GitHub's tables, strikethrough, task lists and bare-URL links. A few props you'll likely reach for
in a chat:

- **`topHeadingAs`** sets the level a reply's headings start at, so they sit below your page's
  own. [Heading Levels](../../api/ai/markdown.md#heading-levels) shows it.
- **`allowUrl`** checks each address a reply links to or loads, after Markdown's own checks, and
  **`showImages`** turns on images, which are off by default.
  [Links](../../api/ai/markdown.md#links) and [Images](../../api/ai/markdown.md#images) say how,
  and [Security](../../api/ai/markdown.md#security) says what Markdown refuses whatever you set.
- **`components`** renders elements with your own components, by the element's name, such as
  `pre` for code blocks. [Your Own Components](../../api/ai/markdown.md#your-own-components) shows
  how.

---

## The Pieces in bestax-bulma

Some of what an AI interface needs isn't specific to AI, so it lives in bestax-bulma, where any
app can use it.

### A Composer That Grows

`TextArea` takes `hasAutoSize`, which grows the field with its text from `minRows` up to
`maxRows`, then scrolls, so a composer can start at one line. Here it's paired with `Markdown`,
which renders what you type.

```tsx live
function example() {
  const [draft, setDraft] = useState(
    'Try **bold**, a `code` span, or a list:\n\n- one\n- two'
  );

  return (
    <>
      <TextArea
        label="Message"
        hasAutoSize
        minRows={1}
        maxRows={6}
        value={draft}
        onChange={e => setDraft(e.target.value)}
      />
      <Box>
        <Markdown content={draft} size="small" />
      </Box>
    </>
  );
}
```

[TextArea's Auto Size section](../../api/form/textarea.md#auto-size) says where the bounds come
from and what stops the field growing.

### Code in a Reply

A reply's fenced code renders in [`CodeBlock`](../../api/components/codeblock.md), with the
fence's language as its label and a button that copies it. While a block is still streaming in,
CodeBlock holds the copy button until the code is whole. bestax ships no highlighter: you pass one
to a block, or to `ConfigProvider` as `codeHighlighter` for the whole app, and Markdown's code
blocks use that one too. [CodeBlock's Highlighting section](../../api/components/codeblock.md#highlighting)
shows how to write one.

CodeBlock works on its own as well, such as for a change a model suggests:

```tsx live
<CodeBlock
  title="retry.ts"
  language="ts"
  showLineNumbers
  removedLines={[2]}
  addedLines={[3]}
  code={`export const retry = {
  attempts: 3,
  attempts: 5,
  delay: 250,
};`}
/>
```

---

## API Pages

- [AI kit overview](../../api/ai/overview.md): what the kit is, and the decisions it's built to.
- [`Markdown`](../../api/ai/markdown.md): renders a reply as it streams in.
- [`TextArea`](../../api/form/textarea.md): the field a composer builds on.
- [`CodeBlock`](../../api/components/codeblock.md): code in a reply, or on its own.
- [`ConfigProvider`](../../api/helpers/config.md#a-default-code-highlighter): one highlighter for
  every code block in the app.
