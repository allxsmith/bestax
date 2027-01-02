---
title: ChatEntry
sidebar_label: ChatEntry
description: "The `ChatEntry` component renders one message in a chat: a user's in a bubble and an assistant's as prose, with who sent it, an avatar, a time, its status and its actions."
---

# ChatEntry

## Overview

<!-- bestax:generated overview -->

The `ChatEntry` component renders one message in a chat: a user's in a bubble and an assistant's as prose, with who sent it, an avatar, a time, its status and its actions.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-ai` package, the [AI kit](./overview.md). It takes what a
message holds as props rather than reading a message itself, so a message from
[`useChat`](./usechat.md) maps onto it in a line or two: its `role` is `sender`, its `status` is
`status`, its `createdAt` is `time`, and its text goes in as children, through
[`Markdown`](./markdown.md) for a reply. Its styles are in the AI kit's stylesheet, on Bulma's
variables, so it follows dark mode, `Theme` and your class prefix.

:::note[Named ChatEntry]

`Message` is Bulma's, and `ChatMessage` is already the AI kit's type for a message that `useChat`
holds, so the component that draws one is `ChatEntry`: an entry in the chat's log.

:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { ChatEntry } from '@allxsmith/bestax-ai';
```

<!-- /bestax:generated import -->

It needs the AI kit's stylesheet, after bestax-bulma's.
[The AI kit guide](../../guides/library/ai.md#stylesheet) has its prefixed build and its Sass.

```tsx
import '@allxsmith/bestax-bulma/bestax.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
```

---

## Usage

### Basic Usage

`sender` says who sent the message, and sets its look: a user's message is a bubble at the inline
end, and an assistant's is prose across the width. A reply's text goes in through `Markdown`.

```tsx live
<>
  <ChatEntry sender="user">What should I pack for a weekend hike?</ChatEntry>
  <ChatEntry sender="assistant">
    <Markdown
      topHeadingAs="h3"
      content={`Pack for the weather you'll meet at the top, not the trailhead:

- **Layers:** a warm one and a shell for wind and rain
- **Water:** two liters, more in summer
- **A headlamp,** even for a day hike`}
    />
  </ChatEntry>
</>
```

### Look

`hasBubble` puts any message in a bubble, or takes a user's out of one, the way a support chat
draws both sides in bubbles. A `system` message is small and centered.

```tsx live
<>
  <ChatEntry sender="system">
    You're chatting with the store's helper.
  </ChatEntry>
  <ChatEntry sender="user">Is the store open on Sunday?</ChatEntry>
  <ChatEntry sender="assistant" hasBubble>
    Yes, from 10 to 4.
  </ChatEntry>
</>
```

### Names, Avatars and Times

Each message is named after its sender, "You" or "Assistant", and `name` names it otherwise. The
name is visually hidden and still read, unless `showName` shows it. `avatar` sits at the message's
own edge, and `time` takes a `Date` or a message's `createdAt` and writes it in the
[`LocaleProvider`](../helpers/localeprovider.md)'s locale. The name already says who sent it, so
an avatar that's only a picture gets an empty `alt`.

```tsx live
<>
  <ChatEntry
    sender="user"
    name="Ada"
    avatar={<Avatar name="Ada Lovelace" alt="" size="32x32" />}
    time={new Date(2026, 2, 4, 15, 6)}
  >
    Can you check my packing list?
  </ChatEntry>
  <ChatEntry
    sender="assistant"
    name="Trail Guide"
    showName
    avatar={<Avatar initials="TG" alt="" size="32x32" color="primary" />}
    time={new Date(2026, 2, 4, 15, 7)}
  >
    <Markdown content="Of course. Paste it in and I'll look for gaps." />
  </ChatEntry>
</>
```

`timeFormat` takes `Intl.DateTimeFormat`'s options, `{ timeStyle: 'short' }` by default. A page
rendered on the server writes the time once it hydrates, since the server's time zone isn't the
reader's.

### Status

`status` takes a message's `status` from `useChat`. While it's `pending` or `streaming`, a user's
message says it's sending, a reply draws three dots, and the message is `aria-busy`. An `aborted`
message says it stopped, and one with `error` says what went wrong, `error` if you give it.

```tsx live
<>
  <ChatEntry sender="user" status="pending">
    Which trail has the best view?
  </ChatEntry>
  <ChatEntry sender="assistant" status="pending" />
  <ChatEntry sender="assistant" status="streaming">
    <Markdown content="The ridge trail, if the weather" isStreaming />
  </ChatEntry>
  <ChatEntry sender="assistant" status="aborted">
    <Markdown content="The ridge trail, if" />
  </ChatEntry>
  <ChatEntry
    sender="assistant"
    status="error"
    error="The connection dropped before the reply finished."
  />
</>
```

### Your Own Indicator

`indicator` takes what a reply on its way draws in place of the three dots, such as a
[`ThinkingMark`](./thinkingmark.md) of your logo. It shows while the status is `pending` or
`streaming`, under any message but a user's. It's decoration, so give it no name: "Replying" is
still said beside it, and the message is still `aria-busy`.

```tsx live
<>
  <ChatEntry
    sender="assistant"
    status="pending"
    indicator={<ThinkingMark src="/img/logo.svg" />}
  />
  <ChatEntry
    sender="assistant"
    status="streaming"
    indicator={<ThinkingMark src="/img/logo.svg" />}
  >
    <Markdown content="The ridge trail, if the weather" isStreaming />
  </ChatEntry>
</>
```

### Retrying a Failed Message

`onRetry` adds a Retry button to a failed message, such as `useChat`'s `regenerate` for a reply.
Leave it out when trying again won't help, as a message's `error.retryable` says.

```tsx live
function example() {
  const [status, setStatus] = useState<'error' | 'done'>('error');

  return (
    <ChatEntry
      sender="assistant"
      status={status}
      error="The model is busy. Try again in a minute."
      onRetry={() => setStatus('done')}
    >
      {status === 'done' && (
        <Markdown content="Here's that trail again: the **ridge loop**, 9 km." />
      )}
    </ChatEntry>
  );
}
```

### Actions

`actions` holds the message's own controls, under it, such as a copy button.

```tsx live
<ChatEntry
  sender="assistant"
  actions={
    <CopyButton value="Leave a note of your route with someone." size="small" />
  }
>
  <Markdown content="Leave a note of your route with someone." />
</ChatEntry>
```

### With useChat

Each message from `useChat` maps onto a `ChatEntry`. This one answers from a script, with
`scriptedAdapter`, so it runs in the page with no server. Its first answer to every second
question fails, to show Retry.

```tsx live
function example() {
  const [draft, setDraft] = useState('How long is the ridge loop?');
  const { messages, status, send, regenerate } = useChat({
    adapter: scriptedAdapter({
      reply: ({ messages: sent, trigger }) => {
        const asked = sent.filter(message => message.role === 'user').length;
        if (asked % 2 === 0 && trigger === 'send') {
          throw new Error('The model is busy.');
        }
        return 'About **9 km**, with 600 m of climbing. Allow four hours.';
      },
    }),
    maxRetries: 0,
  });
  const busy = status === 'submitted' || status === 'streaming';

  return (
    <Box>
      <Block role="log" aria-busy={busy}>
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
      </Block>
      <form
        onSubmit={event => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <Input
          label="Message"
          value={draft}
          onChange={event => setDraft(event.target.value)}
        />
        <Button type="submit" color="primary" mt="3" isDisabled={busy}>
          Send
        </Button>
      </form>
    </Box>
  );
}
```

### Headings

Each message's name is a heading, an `h2` by default, so a screen reader can move from message to
message. Set `nameAs` to fit your page's outline, and the reply's `Markdown` `topHeadingAs` a level
below it, so a heading in a reply sits inside its message.

```tsx live
<ChatEntry sender="assistant" nameAs="h3">
  <Markdown topHeadingAs="h4" content={'# Gear\n\nA shell and a warm layer.'} />
</ChatEntry>
```

### Translations

`labels` holds every word the message draws or says, each with an English default.

```tsx live
<>
  <ChatEntry
    sender="user"
    status="pending"
    labels={{ user: 'Du', sending: 'Wird gesendet' }}
  >
    Wie lang ist die Runde?
  </ChatEntry>
  <ChatEntry
    sender="assistant"
    status="error"
    onRetry={() => {}}
    labels={{
      assistant: 'Assistent',
      failed: 'Etwas ist schiefgelaufen.',
      retry: 'Erneut versuchen',
    }}
  />
</>
```

---

## Accessibility

- **Each message says who sent it:** it's an `<article>` named by its heading, "You", "Assistant"
  or the `name` you give, so a screen reader can move from message to message by heading and hears
  who sent each. The heading is visually hidden unless `showName` is set. Set `nameAs` to fit the
  page's outline.
- **A status is words, not only a color:** "Sending", "Stopped", and what went wrong on a failed
  message, which is also in Bulma's danger text color. The dots under a reply on its way are
  `aria-hidden`, beside visually hidden text, "Replying". An `indicator` of your own takes the
  dots' place and not the words', so give it no name.
- **Busy while it arrives:** a `pending` or `streaming` message is `aria-busy`, so a screen reader
  doesn't read each change. Announcing when a reply starts and when it's done is the thread's job,
  once, not the message's.
- **Retry names how to try again:** it's a real button, which the keyboard reaches, described by
  what went wrong through `aria-describedby`.
- **Motion:** the dots fade in turn, and hold still for a reader who asks for reduced motion. An
  `indicator` of your own answers for its own motion, as `ThinkingMark` does.
- **Forced colors:** a bubble keeps its edge, and the dots take the text color, where Windows'
  contrast themes drop backgrounds.
- **Time:** the time is a `<time>` element whose `datetime` holds the full date and time.
- **Avatars:** the heading already names the sender, so give an avatar that's only a picture an
  empty `alt`, and a screen reader doesn't hear the name twice.
- **Line breaks:** a user's message keeps the line breaks it was typed with.

---

## Related Components

- [`ChatThread`](./chatthread.md): The log the messages sit in, which follows a reply as it streams
  in.
- [`Markdown`](./markdown.md): Renders a reply's text inside a message as it streams in.
- [`useChat`](./usechat.md): Holds the chat whose messages map onto ChatEntry.
- [`ThinkingMark`](./thinkingmark.md): Your logo, moving, for the `indicator` of a reply on its
  way.
- [`Avatar`](../components/avatar.md): A picture or initials beside a message.
- [`CopyButton`](../elements/copybutton.md): Copies a message's text, in its `actions`.
- [`Message`](../components/message.md): Bulma's message box, for a notice rather than a chat.
- [`LocaleProvider`](../helpers/localeprovider.md): Sets the locale the time is written in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: ChatEntry Stories](https://bestax.io/storybook/?path=/story/ai-chatentry--default)
- [MDN: The Article Element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/article)
- [MDN: The Time Element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/time)
- [WAI-ARIA: aria-busy](https://www.w3.org/TR/wai-aria-1.2/#aria-busy)

---

## Props

<!-- bestax:generated props -->

| Prop         | Type                                                                                        | Default                  | Description                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`  | `string`                                                                                    | —                        | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `sender`     | `'user'` \| `'assistant'` \| `'system'`                                                     | —                        | **Required.** Who sent the message, as `useChat` gives it in a message's `role`. It sets the look: a user's message is a bubble at the inline end, an assistant's is prose across the width, and a system message is small and centered.                                                                                                                                                                                           |
| `name`       | `React.ReactNode`                                                                           | —                        | Who sent it, in words, such as a person's or an assistant's name. It's the message's heading, which a screen reader moves between and names the message by. Left out, it's the `labels` word for `sender`.                                                                                                                                                                                                                         |
| `showName`   | `boolean`                                                                                   | `false`                  | Shows `name` above the message. Left off, the name is visually hidden and still read, the way chat apps leave it to the layout to say who wrote what.                                                                                                                                                                                                                                                                              |
| `nameAs`     | `'h1'` \| `'h2'` \| `'h3'` \| `'h4'` \| `'h5'` \| `'h6'`                                    | `'h2'`                   | The element the name renders as. Each message is a heading so a screen reader can move from one to the next, so set it to fit the page's outline, and set a reply's `Markdown` `topHeadingAs` a level below it.                                                                                                                                                                                                                    |
| `avatar`     | `React.ReactNode`                                                                           | —                        | An avatar beside the message, such as bestax-bulma's `Avatar`, at the same edge as the message. The name already says who sent it, so give an avatar that's only a picture an empty `alt`.                                                                                                                                                                                                                                         |
| `time`       | `Date` \| `number`                                                                          | —                        | When it was sent, as a `Date` or milliseconds since the epoch, like a message's `createdAt`. It shows beside the name in a `<time>` element, written for the `LocaleProvider`'s locale. A page rendered on the server shows it once it hydrates, since the server's time zone and locale aren't the reader's.                                                                                                                      |
| `timeFormat` | `Intl.DateTimeFormatOptions`                                                                | `{ timeStyle: 'short' }` | How `time` is written, as `Intl.DateTimeFormat` takes it.                                                                                                                                                                                                                                                                                                                                                                          |
| `status`     | `'pending'` \| `'streaming'` \| `'awaiting-action'` \| `'done'` \| `'error'` \| `'aborted'` | `'done'`                 | Where the message is in its life, as `useChat` gives it in a message's `status`. While it's `pending` or `streaming`, a user's message says it's sending, any other draws three dots, or its `indicator`, and the message is `aria-busy`. `error` says what went wrong and offers `onRetry`, and `aborted` says it stopped. `done` and `awaiting-action` add nothing.                                                              |
| `indicator`  | `React.ReactNode`                                                                           | —                        | What a reply on its way draws in place of the three dots, such as a `ThinkingMark` of your logo. It shows while the status is `pending` or `streaming`, under any message but a user's. It's decoration, inside a paragraph: give it an inline element with no name of its own, since `labels.replying` is still said beside it. Pass `null` or `false` to keep the dots. An element takes their place even if it renders nothing. |
| `error`      | `React.ReactNode`                                                                           | —                        | What went wrong, shown under a message whose status is `error` in place of `labels.failed`, such as a message's `error.message`, or your own words for its `error.code`.                                                                                                                                                                                                                                                           |
| `onRetry`    | `() => void`                                                                                | —                        | Adds a button that tries a failed message again, such as `useChat`'s `regenerate` for a reply. It shows only while the status is `error`, so leave it out for an error that trying again won't fix (a message's `error.retryable` is `false`).                                                                                                                                                                                     |
| `hasBubble`  | `boolean`                                                                                   | `sender === 'user'`      | Draws the message in a bubble. Left out, a user's message has one and any other doesn't.                                                                                                                                                                                                                                                                                                                                           |
| `actions`    | `React.ReactNode`                                                                           | —                        | Controls under the message, such as a copy button or a thumbs up, for the message's own actions.                                                                                                                                                                                                                                                                                                                                   |
| `labels`     | `ChatEntryLabels`                                                                           | —                        | Translations for the words the message draws or says.                                                                                                                                                                                                                                                                                                                                                                              |
| `children`   | `React.ReactNode`                                                                           | —                        | What the message says: text, or a reply's `Markdown`. ChatEntry doesn't read a message's parts itself, so a reply's text goes in as `Markdown`.                                                                                                                                                                                                                                                                                    |
| `textColor`  | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                     | —                        | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `bgColor`    | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                     | —                        | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ref`        | `React.Ref<HTMLElement>`                                                                    | —                        | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                               |
| `...`        | All standard HTML attributes and Bulma helper props                                         | —                        | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                  |

**Types:**

- `ChatEntryLabels`: The words ChatEntry draws, or says to assistive technology, each with an English default. A key left out, or set to an empty string, keeps its default. Its fields:
  - `user`: `string` — Names a message whose `sender` is `user` when there's no `name`. Default `'You'`.
  - `assistant`: `string` — Names a message whose `sender` is `assistant` when there's no `name`. Default `'Assistant'`.
  - `system`: `string` — Names a message whose `sender` is `system` when there's no `name`. Default `'System'`.
  - `sending`: `string` — Shown under a user's message while it's `pending` or `streaming`. Default `'Sending'`.
  - `replying`: `string` — Said, visually hidden, beside the dots, or the `indicator`, drawn under any other message while it's `pending` or `streaming`. Default `'Replying'`.
  - `failed`: `string` — Shown under a message whose status is `error` when there's no `error`. Default `'Something went wrong.'`.
  - `stopped`: `string` — Shown under a message whose status is `aborted`. Default `'Stopped'`.
  - `retry`: `string` — The button `onRetry` adds to a failed message. Default `'Retry'`.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`ChatEntry` registers these variables on its own `.chat-entry` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                           | Sass Variable                   | Default                         |
| -------------------------------------- | ------------------------------- | ------------------------------- |
| `--bulma-chat-entry-spacing`           | `$chat-entry-spacing`           | `var(--bulma-block-spacing)`    |
| `--bulma-chat-entry-gap`               | `$chat-entry-gap`               | `0.75rem`                       |
| `--bulma-chat-entry-part-spacing`      | `$chat-entry-part-spacing`      | `0.25rem`                       |
| `--bulma-chat-entry-meta-gap`          | `$chat-entry-meta-gap`          | `0.5em`                         |
| `--bulma-chat-entry-actions-gap`       | `$chat-entry-actions-gap`       | `0.25rem`                       |
| `--bulma-chat-entry-bubble-background` | `$chat-entry-bubble-background` | `var(--bulma-background)`       |
| `--bulma-chat-entry-bubble-color`      | `$chat-entry-bubble-color`      | `var(--bulma-text)`             |
| `--bulma-chat-entry-bubble-radius`     | `$chat-entry-bubble-radius`     | `var(--bulma-radius-large)`     |
| `--bulma-chat-entry-bubble-padding`    | `$chat-entry-bubble-padding`    | `0.75em 1em`                    |
| `--bulma-chat-entry-bubble-max-width`  | `$chat-entry-bubble-max-width`  | `80%`                           |
| `--bulma-chat-entry-name-color`        | `$chat-entry-name-color`        | `var(--bulma-text-strong)`      |
| `--bulma-chat-entry-name-weight`       | `$chat-entry-name-weight`       | `var(--bulma-weight-semibold)`  |
| `--bulma-chat-entry-meta-color`        | `$chat-entry-meta-color`        | `var(--bulma-text-weak)`        |
| `--bulma-chat-entry-meta-size`         | `$chat-entry-meta-size`         | `var(--bulma-size-small)`       |
| `--bulma-chat-entry-failed-color`      | `$chat-entry-failed-color`      | `var(--bulma-danger-on-scheme)` |
| `--bulma-chat-entry-dot-size`          | `$chat-entry-dot-size`          | `0.5em`                         |
| `--bulma-chat-entry-dot-duration`      | `$chat-entry-dot-duration`      | `1.4s`                          |
| `--bulma-chat-entry-dot-still-opacity` | `$chat-entry-dot-still-opacity` | `0.6`                           |

<!-- /bestax:generated cssvars -->
