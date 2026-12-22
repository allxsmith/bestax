---
title: AI kit
sidebar_label: AI kit
sidebar_position: 9
description: The AI kit, @allxsmith/bestax-ai, is a package for building the interface of an AI app with bestax-bulma, with ChatEntry for each message, ChatThread for the conversation it sits in, Composer for writing a message, FileCard for a file in a chat, Markdown for a model's reply as it streams in, ThinkingMark for your logo moving while it thinks, and useChat and useConvos for the chat behind it.
---

# AI kit

The **AI kit** is a package of its own, `@allxsmith/bestax-ai`, for building the interface of an
AI app with bestax-bulma. Its pieces arrive one at a time. [`Markdown`](../../api/ai/markdown.md)
renders a model's reply as it streams in, as React elements, never as HTML, with its code in
bestax-bulma's `CodeBlock` and its tables in `Table`. [`ChatEntry`](../../api/ai/chatentry.md)
draws each message, a user's in a bubble and a reply as prose,
[`ChatThread`](../../api/ai/chatthread.md) lays out the conversation and follows each reply as it
streams in, [`Composer`](../../api/ai/composer.md) is the box a message is written in, and
[`FileCard`](../../api/ai/filecard.md) shows a file the user attached or a reply carries.
[`ThinkingMark`](../../api/ai/thinkingmark.md) animates your logo while the assistant thinks.
[`useChat`](../../api/ai/usechat.md) and [`useConvos`](../../api/ai/useconvos.md) hold the chat
behind it and the list of conversations.
[The AI kit overview](../../api/ai/overview.md) lists what's there so far and links the plan for
what comes next.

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
installs nothing else.

```tsx
import { Markdown, useChat, useConvos } from '@allxsmith/bestax-ai';
```

### Stylesheet

The kit has a stylesheet of its own, for what its components draw beyond bestax-bulma's. It holds
none of Bulma: it reads Bulma's `--bulma-*` variables, so it follows dark mode, `Theme` and your
Bulma theme the way bestax-bulma does. Import it after bestax-bulma's stylesheet:

```tsx
import '@allxsmith/bestax-bulma/bestax.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
```

An app whose [`ConfigProvider`](../../api/helpers/config.md) sets `classPrefix="bestax-"` imports
the prefixed build of each instead, with every class prefixed:

```tsx
import '@allxsmith/bestax-bulma/versions/bestax-prefixed.css';
import '@allxsmith/bestax-ai/versions/bestax-ai-prefixed.css';
```

An app that builds Bulma from Sass can build the kit's stylesheet the same way, from the Sass the
package ships. That Sass loads Bulma's, so the app lists `bulma` and `sass` itself, as
[the Modular guide's Option C](../getting-started/modular.md#option-c--hand-rolled-modular-scss-advanced)
does. `@use` it after your Bulma, whose class prefix it takes:

```scss
@use '@allxsmith/bestax-ai/scss';
```

`Markdown` renders the same with the stylesheet or without it.

---

## What It Holds To

The kit is built to a few decisions, which
[the overview](../../api/ai/overview.md#what-it-holds-to) sets out. In short:

- **Replies stay text.** Whatever a model writes renders as React elements, never as HTML, since a
  prompt injection can put anything in a reply.
- **Your keys stay on your server.** The chat hook reads each reply from a route on your own
  server, through an adapter that takes the route's URL and not a provider's API key.
  [Your Own Route](#your-own-route) says how.
- **Accessible by default.** A reply is marked busy while it streams, rather than read out token by
  token, and the thread announces when it starts and when it's done.
  [Markdown's](../../api/ai/markdown.md#accessibility) and
  [ChatThread's](../../api/ai/chatthread.md#accessibility) Accessibility sections cover the rest.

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

## Showing a Message

[`ChatEntry`](../../api/ai/chatentry.md) draws one message: a user's in a bubble at the inline end,
and an assistant's as prose across the width, with an avatar, a time and actions if you give them.
It takes what a message holds as props, so a message from `useChat` maps onto it in a line or two:
its `role` is `sender`, its `status` is `status`, and its `createdAt` is `time`. It draws with the
kit's [stylesheet](#stylesheet).

```tsx live
<>
  <ChatEntry sender="user">Can I swap the main course?</ChatEntry>
  <ChatEntry sender="assistant" status="streaming">
    <Markdown
      topHeadingAs="h3"
      content="Yes. The **mushroom risotto** can take its place, and"
      isStreaming
    />
  </ChatEntry>
</>
```

A message still on its way says so, a failed one says what went wrong and offers Retry through
`onRetry`, and each one is named for a screen reader by who sent it.
[ChatEntry's Status section](../../api/ai/chatentry.md#status) shows each status, and
[its Accessibility section](../../api/ai/chatentry.md#accessibility) covers the rest.

---

## Holding a Conversation

[`useChat`](../../api/ai/usechat.md) holds a chat with a model: the messages and their branches,
the reply as it streams in, and the tool calls waiting on the user. It renders nothing. It hands
you plain data and functions, so the markup is yours: each message can go to a `ChatEntry`, and
each part of a reply's text straight to `Markdown` while it's still arriving.

This one answers from a script, with `scriptedAdapter`, so it runs in the page with no server and
no key, and lays the messages out in a [`ChatThread`](#a-thread-that-follows-the-reply):

```tsx live
function example() {
  const [draft, setDraft] = useState('How do I search as someone types?');
  const { messages, status, send, regenerate } = useChat({
    adapter: scriptedAdapter({
      reply:
        () => `Debounce the search: wait until the typing stops, then run it.

- Clear the timer on each keystroke
- Pick a delay that feels **quick** but skips most keystrokes`,
    }),
  });
  const busy = status === 'submitted' || status === 'streaming';

  return (
    <Box>
      <ChatThread height={240} isStreaming={busy}>
        {messages.map(message => (
          <ChatEntry
            key={message.id}
            sender={message.role}
            status={message.status}
            time={message.createdAt}
            error={message.error?.message}
            onRetry={() => void regenerate(message.id)}
          >
            {message.parts.map(part =>
              part.type === 'text' ? (
                <Markdown
                  key={part.id}
                  content={part.text}
                  isStreaming={part.state === 'streaming'}
                  topHeadingAs="h3"
                />
              ) : null
            )}
          </ChatEntry>
        ))}
      </ChatThread>
      <form
        onSubmit={event => {
          event.preventDefault();
          void send(draft);
          setDraft('');
        }}
      >
        <Input
          label="Message"
          value={draft}
          onChange={event => setDraft(event.target.value)}
        />
        <Button type="submit" color="primary" isDisabled={busy}>
          Send
        </Button>
      </form>
    </Box>
  );
}
```

### A Thread That Follows the Reply

[`ChatThread`](../../api/ai/chatthread.md) lays out the messages, one child each, and scrolls in the
height you give it. At the bottom, it follows each message and each word of a reply down. Scroll up
and it stays where you left it, with a button that jumps back to the latest. While a long reply
streams, it stops before the question scrolls out of the top, so the reply is read from its start.
Give it `isStreaming` while `status` is `submitted` or `streaming`: the thread is busy while the reply
arrives, and announces once when it starts and once when it's done.

### Your Own Route

In an app, swap `scriptedAdapter` for the adapter that reads what your route sends:
`anthropicAdapter` for Anthropic's Messages API, `openAIAdapter` for OpenAI-compatible chat
completions, `aiSdkAdapter` for a route built on the Vercel AI SDK, or `textAdapter` and
`sseAdapter` for plain text and server-sent events. An adapter takes your route's URL, so the key,
the model, the system prompt and the tools all stay on your server.
[useChat's Server Routes](../../api/ai/usechat.md#server-routes) has a short route for each, and
[Adapters](../../api/ai/usechat.md#adapters) says what each one sends and reads.

Tool calls wait for the user's decision unless you say a tool needs none, and branches, attachments
and holding the history yourself all have their place on the
[useChat page](../../api/ai/usechat.md).

### A List of Conversations

[`useConvos`](../../api/ai/useconvos.md) holds the list for a sidebar: the conversations, which one
is open, and creating, renaming, pinning and removing them. It holds no messages. Each
conversation's chat is a `useChat` of its own, with the conversation's id as its React `key`, so
opening another starts it afresh and stops a reply still streaming in the one you left. Your app
loads and saves each conversation's messages.

---

## Files in a Chat

[`FileCard`](../../api/ai/filecard.md) shows a file, with its name, kind and size, and an image's
thumbnail. In the composer it takes a `File` the user attached, or the stored file it became, with
a remove button, upload progress and an error in words. In a sent message it takes a message's file
part from `useChat` as it is, and opens or downloads it. Its look comes from
[the kit's stylesheet](#stylesheet).

```tsx live
function example() {
  const [files, setFiles] = useState([
    { name: 'budget.csv', size: 48_200, mediaType: 'text/csv' },
    { name: 'brief.pdf', size: 2_400_000, mediaType: 'application/pdf' },
  ]);

  return (
    <Group gap="2" flexWrap="wrap">
      {files.map((file, index) => (
        <FileCard
          key={file.name}
          file={file}
          isUploading={index === 0}
          progress={60}
          onRemove={() =>
            setFiles(current => current.filter(other => other !== file))
          }
        />
      ))}
      <FileCard
        file={{
          name: 'carousel-banner-1-1by1.jpg',
          size: 18_330,
          mediaType: 'image/jpeg',
          url: '/img/carousel/carousel-banner-1-1by1.jpg',
        }}
      />
    </Group>
  );
}
```

A file's URL is checked before it becomes a link or a thumbnail, and a `data:` URL, which `useChat`
makes for a file when you pass no `upload`, downloads rather than opens.
[FileCard's Security section](../../api/ai/filecard.md#security) says what it takes.

---

## Writing a Message

[`Composer`](../../api/ai/composer.md) is the box where someone writes a message and sends it. It
grows with the text, sends on Enter and adds a line on Shift+Enter, and its one submit button is
Send, or Stop while a reply streams. Files come from its paper clip, a paste or a drop anywhere on
it, each a `FileCard` with a remove button. `onSubmit` gets the text and the files, which is what
`useChat`'s `send` takes:

```tsx live
function example() {
  const { messages, status, send, stop } = useChat({
    adapter: scriptedAdapter({
      reply: () =>
        'Debounce the search: wait until the typing stops, then run it, so a **quick** typist sends one request rather than ten.',
      delay: 60,
    }),
  });
  const busy = status === 'submitted' || status === 'streaming';

  return (
    <Box>
      <Block role="log" aria-busy={busy}>
        {messages.map(message =>
          message.parts.map(part =>
            part.type !== 'text' ? null : message.role === 'user' ? (
              <Paragraph key={part.id}>
                <strong>You:</strong> {part.text}
              </Paragraph>
            ) : (
              <Markdown
                key={part.id}
                content={part.text}
                isStreaming={part.state === 'streaming'}
              />
            )
          )
        )}
      </Block>
      <Composer
        placeholder="How do I search as someone types?"
        onSubmit={send}
        isStreaming={busy}
        onStop={stop}
      />
    </Box>
  );
}
```

`accept`, `maxSize` and `maxFiles` check each file by the rules `Dropzone` uses, `toolbar` holds
your own controls beside the buttons, such as a menu of models, and `submitKey="mod+enter"` sends
on Ctrl or ⌘ with Enter instead. [Composer's page](../../api/ai/composer.md) shows each.

---

## The Pieces in bestax-bulma

Some of what an AI interface needs isn't specific to AI, so it lives in bestax-bulma, where any
app can use it.

### A Composer That Grows

`TextArea` takes `hasAutoSize`, which grows the field with its text from `minRows` up to
`maxRows`, then scrolls, so a composer can start at one line, as
[`Composer`](../../api/ai/composer.md) does. Here it's paired with `Markdown`, which renders what
you type.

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

Long code can collapse, so a whole file in a reply takes no more room than you give it until the
reader asks for the rest. On `Markdown`, `codeBlockProps={{ maxHeight: '16rem', isCollapsible: true }}`
cuts each block taller than that off under a "Show more" button of its own. A block still streaming
in starts collapsed too, so the code in view stays put as the rest arrives.
[Long Code Blocks](../../api/ai/markdown.md#long-code-blocks) shows one streaming in.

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
- [`ChatEntry`](../../api/ai/chatentry.md): one message in a chat, a user's or a reply.
- [`ChatThread`](../../api/ai/chatthread.md): lays out a conversation, and follows a reply as it
  streams in.
- [`Composer`](../../api/ai/composer.md): the box a message is written in, with send, stop and
  attachments.
- [`FileCard`](../../api/ai/filecard.md): a file in a chat, in the composer or in a message.
- [`Markdown`](../../api/ai/markdown.md): renders a reply as it streams in.
- [`ThinkingMark`](../../api/ai/thinkingmark.md): animates your logo while the assistant thinks.
- [`useChat`](../../api/ai/usechat.md): holds a chat with a model through your own server route.
- [`useConvos`](../../api/ai/useconvos.md): holds the list of conversations for a sidebar.
- [`TextArea`](../../api/form/textarea.md): the field a composer builds on.
- [`CodeBlock`](../../api/components/codeblock.md): code in a reply, or on its own.
- [`ConfigProvider`](../../api/helpers/config.md#a-default-code-highlighter): one highlighter for
  every code block in the app.
