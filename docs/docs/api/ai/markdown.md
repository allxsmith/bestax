---
title: Markdown
sidebar_label: Markdown
description: The `Markdown` component renders markdown, such as a model's reply, as it streams in.
---

# Markdown

## Overview

<!-- bestax:generated overview -->

The `Markdown` component renders markdown, such as a model's reply, as it streams in.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-ai` package, the [AI kit](./overview.md), and renders a
reply as React elements inside Bulma's [`Content`](../elements/content.md), with code blocks in
[`CodeBlock`](../components/codeblock.md) and tables in [`Table`](../elements/table.md). Its parser
is written for streaming: while a reply arrives, each update parses again only the block still
arriving, and half-written markup waits rather than flashing on screen. Whatever the reply says is
treated as untrusted, so raw HTML shows as text and every address is checked before it becomes a
link.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Markdown } from '@allxsmith/bestax-ai';
```

<!-- /bestax:generated import -->

The package takes React, React DOM and `@allxsmith/bestax-bulma` as peers, the copies your app
already has, and installs nothing else.

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-ai
```

</PackageManagerTabs>

---

## Usage

### Basic Usage

Pass the markdown as `content`. A top-level `#` heading renders as an `h2`, since a reply sits
inside a page that has its own `h1`.

```tsx live
<Markdown
  content={`# Trip plan

Three days in **Lisbon**, with time for the _coast_:

1. Belém and the river
2. Alfama, then a tram up the hill
3. A day in Sintra

| Day | Area | Getting there |
| --- | --- | --- |
| 1 | Belém | Tram 15 |
| 2 | Alfama | On foot |
| 3 | Sintra | Train from Rossio |

> Book the Sintra palaces a day ahead.`}
/>
```

### Streaming

Set `isStreaming` while the reply is still arriving, and clear it when it ends. Each update that
adds to the end parses again only the last block, so a long reply costs about as much per chunk as
its last block. Half-written markup waits: a link shows its text and no address until its `)`
arrives, and markers that don't mean anything yet are held back. `showCaret` draws a caret after
the text while the reply streams.

```tsx live
function example() {
  const reply = `## Making cold brew

Coarsely grind **100 g** of coffee, then stir it into a litre of _cold_ water.
Steep it for 12 to 18 hours, then strain it twice. The [ratio guide](https://bestax.io)
has more on strength.

~~~text
100 g coffee : 1 l water
~~~

- [x] Grind
- [ ] Steep
- [ ] Strain`;
  const [length, setLength] = useState(reply.length);

  useEffect(() => {
    if (length >= reply.length) return;
    const timer = setTimeout(() => setLength(n => n + 5), 40);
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

### Heading Levels

`topHeadingAs` sets the element a `#` heading renders as, and shifts every level with it. In a chat
whose messages carry their own headings, start a reply's at `h3`. A level past `h6` stays `h6`.

```tsx live
<Markdown topHeadingAs="h3" content={'# Summary\n\n## Details\n\nThe body.'} />
```

### Code Blocks

Code renders in [`CodeBlock`](../components/codeblock.md), with the fence's language as its label.
`codeBlockProps` passes props to every block, and `highlighter` takes a highlighter as CodeBlock
does. Left out, it's the one a `ConfigProvider` sets with `codeHighlighter`, so one highlighter
serves the docs and the chat alike. The [CodeBlock page](../components/codeblock.md#highlighting)
shows highlighters built on Prism and Shiki.

```tsx live
<Markdown
  codeBlockProps={{ showLineNumbers: true, showWrapToggle: true }}
  content={`Start the server:

~~~js
import { createServer } from 'node:http';

createServer((req, res) => res.end('ok')).listen(3000);
~~~`}
/>
```

### Links

Links open in a new tab, with visually hidden text that says so, and every link gets
`rel="noopener noreferrer"`. `linkTarget="_self"` opens them in place. An address must use `http`,
`https` or `mailto`, or the schemes you list in `allowedProtocols`, and `allowUrl` can narrow that
further. A relative address, such as a link to one of your own pages, is dropped unless `allowUrl`
admits it, and only one rooted at the site (`/docs`), or only a fragment (`#top`), can be. A path
relative to the page (`docs/x`) is refused, and so is a query on its own (`?page=2`): it renders
relative, so the browser resolves it when the link is followed, against whatever page it's on then,
which in an app that changes pages without reloading may be one `allowUrl` never saw. One that
resolves to another site, such as `//host`, is refused before `allowUrl` is asked. A relative
address resolves against the page's base URL, the document's `baseURI`, which a `<base>` element
moves. A refused link renders its text.

When Markdown renders on the server, which has no base URL, a relative address resolves against a
placeholder origin. There, an `allowUrl` that can't know the page's should refuse relative
addresses, or render the reply on the client. Otherwise, with `showImages`, a root-relative image on
an `http` page can be in the server's HTML and load over `http` before hydration takes it out. One
that runs on both must still check the `origin` of an absolute address, since an image in the
server's HTML loads before the page hydrates.

```tsx live
<Markdown
  linkTarget="_self"
  allowedProtocols={['https', 'mailto', 'tel']}
  allowUrl={(url, kind) =>
    kind === 'link' &&
    (url.protocol !== 'https:' || url.hostname === 'bestax.io')
  }
  content={`- [The docs](https://bestax.io/docs/api/ai/overview) link.
- [Another site](https://example.com) doesn't, since allowUrl refuses it.
- [Call us](tel:+15550100) links, since allowedProtocols lists tel.
- [This](javascript:alert(1)) never links, whatever the options say.`}
/>
```

### Images

Images are off by default: an image shows as a link to it, with its description as the text. Set
`showImages` to load them. Only `https` images load, with no referrer, and `allowUrl` decides which.
Here it admits the site's own pictures. It checks the origin as well as the path, since a reply's
`https://another.example/img/…` has the same path on someone else's site.

```tsx live
<Markdown
  showImages
  allowUrl={url =>
    url.origin === window.location.origin && url.pathname.startsWith('/img/')
  }
  content="![Portrait of Ada Lovelace](/img/portrait-ada-lovelace.jpg)"
/>
```

### Your Own Components

`components` renders elements with your own components, by the element's name: `a` for links,
`pre` for code blocks, `p`, `h1` to `h6`, `table` and the rest. Each gets the props Markdown would
give the element, its `children` included, plus `isPending`, which is `true` while the block it's
in is still arriving. A code block's `pre` gets the props Markdown would give `CodeBlock`. Define
the object at module scope or in a `useMemo`, so each render passes the same components.

```tsx live
import type { MarkdownComponents } from '@allxsmith/bestax-ai';

function example() {
  const [components] = useState<MarkdownComponents>(() => ({
    pre: ({ isPending, ...props }) => (
      <CodeBlock {...props} title={isPending ? 'Writing…' : 'Ready to copy'} />
    ),
  }));
  return (
    <Markdown
      components={components}
      content={'Run it:\n\n~~~bash\npnpm add @allxsmith/bestax-ai\n~~~'}
    />
  );
}
```

### Size

`size` sizes the text, as it does on `Content`.

```tsx live
<Markdown size="small" content="A **small** reply, for a narrow side panel." />
```

---

## What It Renders

All of [CommonMark](https://spec.commonmark.org/0.31.2/) except raw HTML, plus GitHub's
[tables](https://github.github.com/gfm/#tables-extension-),
[strikethrough](https://github.github.com/gfm/#strikethrough-extension-),
[task lists](https://github.github.com/gfm/#task-list-items-extension-) and
[bare-URL links](https://github.github.com/gfm/#autolinks-extension-).

- **Raw HTML** shows as the text it was written as. The one exception is a bare `<br>`, which
  breaks the line, since that's how a table cell holds more than one line.
- **Character references** such as `&copy;` and `&#169;` are read for the HTML 4 set of names and
  every number. A name outside that set stays as written.
- **Tables** fill out a row with fewer cells than the header with empty ones, up to 10,000 of
  them in a table. Past that the table ends and the rest reads as text, so a wide header over many
  short rows can't make work out of proportion to the reply.
- **Not yet:** footnotes, math and Mermaid diagrams. They show as the markdown they're written in.
- **Conformance:** the parser is checked against the CommonMark spec's own examples in CI, and an
  example it passes must keep passing.

---

## Streaming Behavior

While `isStreaming` is set, the end of the reply is read with care, so nothing flashes and nothing
loads early:

| The end of the reply so far                                 | What shows                                          |
| ----------------------------------------------------------- | --------------------------------------------------- |
| `**bold`, `*emphasis`, `~~gone` after a marker that opens   | Styled to the end                                   |
| A run of `*`, `_`, `~` or backticks, a `\`, or `&amp`       | Nothing, until the next character says what it is   |
| `` `code `` with no closing backtick                        | Code to the end                                     |
| `[text`, `[text](https://exa`                               | The text, never a link                              |
| `![alt](https://img`                                        | Nothing, so no request goes out for half an address |
| A bare `https://exa` as the last word                       | Text, until a space or the end of the line          |
| A line of only `#`, `-`, `1.`, `>`, `===` or `---`          | Nothing, until the line says what it starts         |
| A table's header before its delimiter row, or a partial row | Nothing, until the line ends                        |
| A fence's opening line                                      | Nothing, until its language is whole                |
| An open fence                                               | A `CodeBlock` with `isStreaming` set                |

When `isStreaming` clears, the reply renders exactly as a one-shot render of it would.

---

## Security

A reply is untrusted: a prompt injection can put anything in it. Markdown renders React elements and
text only, and never hands a string to the browser's HTML parser.

- **Raw HTML is text,** so `<script>`, `<img onerror>` and their kind show as written.
- **Addresses are checked** after the browser's own URL parser reads them, which strips the tabs,
  line breaks and control characters that would otherwise hide a scheme, and after character
  references are read, so `&#106;avascript:` is caught. `javascript`, `vbscript`, `data`, `file`
  and `blob` are refused whatever `allowedProtocols` says.
- **Relative addresses are dropped** unless `allowUrl` admits them, so a reply can't link into your
  app's own pages unasked. Only one rooted at the site, or only a fragment, can be admitted, and
  one that resolves to another site, such as `//host` or `/\host`, is refused outright. What renders
  resolves to exactly the URL `allowUrl` was shown, and an address that wouldn't, such as a path
  that dot segments leave starting with `//`, is refused, so a `\` or a `..` can't make the element
  load something else.
- **Images don't load** unless you set `showImages`, since an image loads with no click and its
  address can carry what a reply was tricked into leaking. With it set, only `https` images load,
  with `referrerPolicy="no-referrer"`.
- **Nothing from a reply becomes an id, a name or a class,** and headings get no ids, so a reply
  can't take one the page uses.
- **Nesting is capped,** so a reply of thousands of `>` or `*` can't build a tree that freezes the
  tab or overflows the stack.

---

## Accessibility

- **Headings follow the page:** a `#` heading renders as an `h2` by default, below the page's own
  `h1`, and `topHeadingAs` moves every level together so the outline stays in order.
- **Busy while streaming:** the root carries `aria-busy` while `isStreaming` is set, so a screen
  reader doesn't read each change, and an open code block is busy too. Announcing when a reply
  starts and ends is the chat thread's job.
- **Links are underlined,** with Bulma's `is-underlined` helper, so a link in a sentence is told
  apart from the words around it by more than its color
  ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)). A build without
  Bulma's helpers has no such class, so there give `components.a` a link that underlines itself.
- **New tabs say so:** a link that opens in a new tab ends with visually hidden text, "(opens in a
  new tab)", which `labels.newTab` translates.
- **Tables:** a table is Bulma's responsive table, which, while it's wider than the reply, is a
  region the keyboard can scroll, named by `labels.table`. Each header cell is a `th` with
  `scope="col"`.
- **Task lists:** each item's checkbox is disabled, shows its state, and is named by the item's
  text through `aria-labelledby`.
- **The caret is decoration:** it's `aria-hidden`, doesn't blink, and isn't text, so a copy of the
  reply leaves it out.
- **Images:** an image that loads takes its description as `alt`. Off, its description is the
  link's text, and `labels.image` names a link to an image that has none.
- **Stable elements:** finished blocks keep their elements as the reply grows, so a link someone has
  focused stays focused.

---

## Related Components

- [`CodeBlock`](../components/codeblock.md): The code blocks a reply's fences render in.
- [`Content`](../elements/content.md): Bulma's typography for the prose, which Markdown renders in.
- [`Table`](../elements/table.md): The responsive table a reply's tables render in.
- [`ConfigProvider`](../helpers/config.md): Sets the highlighter for every code block inside.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: Markdown Stories](https://bestax.io/storybook/?path=/story/ai-markdown--default)
- [CommonMark Spec 0.31.2](https://spec.commonmark.org/0.31.2/)
- [GitHub Flavored Markdown Spec](https://github.github.com/gfm/)
- [OWASP: Improper Output Handling in LLM applications](https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/)

---

## Props

<!-- bestax:generated props -->

<!-- /bestax:generated props -->
