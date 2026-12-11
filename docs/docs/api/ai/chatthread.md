---
title: ChatThread
sidebar_label: ChatThread
description: The `ChatThread` component renders a conversation's messages as a log that follows a reply as it streams in.
---

# ChatThread

## Overview

<!-- bestax:generated overview -->

The `ChatThread` component renders a conversation's messages as a log that follows a reply as it streams in.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-ai` package, the [AI kit](./overview.md), and lays out a
conversation the way chat apps do. At the bottom, it follows each new message and each word of a
reply down. Scroll up to read something earlier and it stays where you left it, with a button that
jumps back to the latest. While a long reply streams in, it stops before the question you asked
scrolls out of the top, so you read the reply from its start.

It takes any children, one per message, so it works with [`useChat`](./usechat.md)'s messages and
with your own alike. These examples render the question in a `Box` and the reply in
[`Markdown`](./markdown.md). The kit's own message component, [`ChatEntry`](./chatentry.md), goes
in the same place: a bubble for the question and prose for the reply, with its sender, time and
status, as the [AI kit guide's chat](../../guides/library/ai.md#holding-a-conversation) shows.

---

## Import

<!-- bestax:generated import -->

```tsx
import { ChatThread } from '@allxsmith/bestax-ai';
```

<!-- /bestax:generated import -->

Its styles are in the AI kit's stylesheet, which loads after bestax-bulma's.
[The AI kit guide](../../guides/library/ai.md#stylesheet) says how to load it.

---

## Usage

### Basic Usage

Give it the messages as children, oldest first, and a `height` to scroll in. It starts at the
bottom, on the latest message. Scroll up and the jump button appears.

```tsx live
<ChatThread height={260}>
  <Box alignSelf="flex-end">
    <Paragraph>What should a packing list for a weekend hike hold?</Paragraph>
  </Box>
  <Markdown content="Start with the **ten essentials**: navigation, a headlamp, sun protection, first aid, a knife, fire, shelter, and extra food, water and clothes." />
  <Box alignSelf="flex-end">
    <Paragraph>And for the food?</Paragraph>
  </Box>
  <Markdown
    content={`Plan about **a pound a day** of light food that keeps:

- Oats and dried fruit for breakfast
- Wraps, cheese and nuts for lunch
- A dehydrated meal for dinner`}
  />
  <Box alignSelf="flex-end">
    <Paragraph>How much water should I carry?</Paragraph>
  </Box>
  <Markdown content="About half a litre an hour of walking in mild weather, more in heat. Carry two litres and a filter if the trail passes water." />
</ChatThread>
```

### With useChat

Set `isStreaming` while a reply is on its way, which with `useChat` is while `status` is
`submitted` or `streaming`. The thread is busy for that time, and it announces when the reply starts
and when it ends. This one answers from a script, with `scriptedAdapter`, so it runs with no server.
Send the question and watch the thread follow the reply until the question reaches the top.

```tsx live
function example() {
  const [draft, setDraft] = useState('How should I pace a long day?');
  const { messages, status, send } = useChat({
    adapter: scriptedAdapter({
      reply:
        () => `Start slower than feels right. The first hour sets the rhythm for the rest of the day, and a pace you can talk at is one you can hold.

1. **Warm up** for ten minutes on the flat before the first climb.
2. **Climb in small steps,** keeping your breathing even rather than your speed.
3. **Rest briefly and often:** five minutes an hour keeps your legs fresher than one long stop.
4. **Eat before you're hungry** and drink before you're thirsty.

On the way down, shorten your stride and keep your knees soft. Poles take a surprising amount of the load off them.`,
    }),
  });
  const busy = status === 'submitted' || status === 'streaming';

  return (
    <>
      <ChatThread height={260} isStreaming={busy}>
        {messages.map(message => {
          const text = message.parts
            .map(part => (part.type === 'text' ? part.text : ''))
            .join('');
          return message.role === 'user' ? (
            <Box key={message.id} alignSelf="flex-end">
              <Paragraph>{text}</Paragraph>
            </Box>
          ) : (
            <Markdown
              key={message.id}
              content={text}
              isStreaming={message.status === 'streaming'}
            />
          );
        })}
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
          mt="3"
          value={draft}
          onChange={event => setDraft(event.target.value)}
        />
        <Button type="submit" color="primary" isDisabled={busy || !draft}>
          Send
        </Button>
      </form>
    </>
  );
}
```

### Keeping the Question in View

While a reply streams, the thread follows it down only until the question would scroll out of the
top, then stays, so a long reply is read from its start rather than chased to its end. The jump
button takes you to the end, and so does scrolling to the bottom yourself, after which it follows
that reply to its end. `keepQuestionInView={false}` follows every reply to its end instead.

The question is the first message that arrives at the end while a reply is on its way and the reply
has none yet, or the first of several that arrive there at once. Older messages loaded above aren't
one. `useChat` adds the question and its reply
together, so that's the question, whether the reply started as you sent it, waited for a file to
upload, or replaced a reply still streaming. A question that arrives with its reply takes the
thread back to the bottom while `autoScroll` is set, and from there it follows the reply until the
question would leave the top. If your app shows the question first and sets `isStreaming` in a later
update, the thread holds the start of the reply in view instead, and a reader scrolled away stays
where they are. The question stops where the stylesheet's scroll padding puts
it, `--bulma-chat-thread-scroll-padding` below the top: a length, or a percentage of the thread's
height.

### Following and the Jump Button

At the bottom, the thread follows whatever arrives: a new message, a reply growing, a message that
grows as an image loads. Scroll up and it stays where you left it, scroll back to the bottom and it
follows again. When a question arrives with its reply, it goes back to the bottom, as a chat app does.

While you're away from the bottom, a button floats over it that takes you back, smoothly, or at
once when the reader has asked for reduced motion. `autoScroll={false}` turns the following off, so
the thread moves only when you scroll it or use the button.

```tsx live
<ChatThread height={200} autoScroll={false}>
  {Array.from({ length: 8 }, (_, index) => (
    <Paragraph key={index}>Message {index + 1}</Paragraph>
  ))}
</ChatThread>
```

### Another Conversation

Give the thread the conversation's id as its `key`, as you give `useChat`'s component, so opening
another conversation starts it afresh, at its bottom, rather than where you'd scrolled to in the
last one.

### Height

A thread needs a height to scroll in. Pass `height`, or `maxHeight` for one that grows with its
messages up to a point, or let your layout size it: in a flex column, give it `flexGrow="1"` and the
column a height. A thread with no height grows with its messages and the page scrolls instead, so it
has nothing to follow.

### Saying How a Reply Ended

The thread announces "Reply finished" when `isStreaming` turns off, however the reply ended. To say
it failed, or that a tool call is waiting for the user's approval, pass those words in
`labels.replyFinished` in the same render that turns `isStreaming` off:

```tsx
<ChatThread
  isStreaming={busy}
  labels={{
    replyFinished:
      status === 'error'
        ? 'Reply failed'
        : status === 'awaiting-action'
          ? 'Waiting for your approval'
          : 'Reply finished',
  }}
>
  {children}
</ChatThread>
```

When the user approves, `status` goes back to `streaming` with no new message, so the thread
announces the reply again and carries on from where the reader is: from the bottom, where the
approval was, it follows the rest of the reply down.

### Spacing

The messages sit in a [`Stack`](../layout/stack.md), so their own top and bottom margins are zeroed
and the thread's gap, `--bulma-chat-thread-gap`, is the space between them by default. A helper
margin on a message, such as `mb="2"`, is `!important` and adds to it. The thread's other
variables, under [CSS & Sass Variables](#css--sass-variables), set the space around the messages,
where a question stops, and the jump button's place and shadow.

### Labels

`aria-label` names the thread, "Conversation" by default, or `aria-labelledby` names it by a visible
heading. `labels` translates the rest of the words it draws and announces: the jump button's name and
the two announcements.

```tsx live
<ChatThread
  height={160}
  aria-label="Unterhaltung"
  labels={{
    jumpToLatest: 'Zum Neuesten',
    replyStarted: 'Antwort beginnt',
    replyFinished: 'Antwort fertig',
  }}
>
  {Array.from({ length: 6 }, (_, index) => (
    <Paragraph key={index}>Nachricht {index + 1}</Paragraph>
  ))}
</ChatThread>
```

---

## Accessibility

- **A log:** the messages are a `role="log"`, which a screen reader knows as a list of messages that
  grows at the end. It has `aria-relevant="additions"`, so a new message or block is read, rather
  than every change to the text of one already there.
- **Busy while a reply streams:** the log is `aria-busy` while `isStreaming` is set, so a screen
  reader doesn't read the reply word by word.
- **Announced twice:** the thread says "Reply started" when `isStreaming` turns on and "Reply
  finished" when it turns off, once each, in a visually hidden polite status region. `labels`
  changes the words, and can say how the reply ended.
- **A region you can scroll by keyboard:** while the messages overflow, the thread is a region you
  can tab to and scroll with the arrow keys, named "Conversation" (`aria-label`). It's a
  [`ScrollArea`](../components/scrollarea.md), whose Accessibility section has the rest.
- **The jump button:** a real button, named "Jump to latest", with its arrow hidden from screen
  readers. It comes after the messages in the tab order. When it goes, as you reach the bottom,
  with focus on it, focus moves to the thread rather than to the page, and the thread stays a tab
  stop until focus leaves it.
- **Reduced motion:** the jump button scrolls at once, not smoothly, when the reader asks for reduced
  motion. Following a reply is always instant, so nothing animates.
- **Order:** the messages are in the page in the order they were sent, so reading and tabbing go
  oldest to newest.

---

## Related Components

- [`ChatEntry`](./chatentry.md): One message in the thread: a question's bubble, or a reply.
- [`Markdown`](./markdown.md): Renders a reply as it streams in, inside a thread.
- [`useChat`](./usechat.md): Holds the messages a thread shows, and the status that sets
  `isStreaming`.
- [`ScrollArea`](../components/scrollarea.md): The box the thread scrolls in.
- [`Stack`](../layout/stack.md): Spaces the messages.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: ChatThread Stories](https://bestax.io/storybook/?path=/story/ai-chatthread--default)
- [WAI-ARIA 1.2: log role](https://www.w3.org/TR/wai-aria-1.2/#log)
- [WAI-ARIA 1.2: aria-busy](https://www.w3.org/TR/wai-aria-1.2/#aria-busy)
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

---

## Props

<!-- bestax:generated props -->

| Prop                 | Type                                                                       | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`          | `string`                                                                   | —                | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `children`           | `React.ReactNode`                                                          | —                | The messages, oldest first, each one child: `ChatEntry`, `Markdown`, or elements of your own. The thread spaces them, and reads each child as a message, so a message that renders as several siblings counts as several.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isStreaming`        | `boolean`                                                                  | `false`          | Set while a reply is on its way. With `useChat`, that's while `status` is `submitted` or `streaming`, so it's off while a tool call waits for the user's approval, which they can then read. The thread is `aria-busy`, so a screen reader doesn't read the reply as it changes, and it announces once when this turns on and once when it turns off. A question that arrives with its reply while it's on, as `keepQuestionInView` says which, takes the thread to the bottom, as a sent message would, while `autoScroll` is set, and a question that replaces a reply still on its way announces that reply's end and the new start. A reply already on its way as the thread mounts counts only when its message is `aria-busy`, as ChatEntry and Markdown mark one still arriving. A reply that goes on with no new message, as after an approval, carries on from where the reader is: following it down from the bottom, where the approval was, or staying put above it. |
| `autoScroll`         | `boolean`                                                                  | `true`           | Follows new content down while you're at the bottom, starts at the bottom, and goes back to it when a question arrives with its reply. Scroll up and it stays where you left it, scroll back to the bottom and it follows again. Off, it only moves when you scroll it or use the jump button. Give the thread the conversation's id as its `key`, so opening another conversation starts it afresh, at its bottom.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `keepQuestionInView` | `boolean`                                                                  | `true`           | While a reply streams, stops following it once the question would scroll out of the top, so you read a long reply from its start. The question is the first message added at the end while a reply is on its way and the reply has none yet, or the first of several added there at once, as `useChat` adds a question with its reply, including one sent while another reply streams. A question that arrives with its reply takes the thread back to the bottom while `autoScroll` is set, and from there it follows until that question would leave the top. Messages loaded above aren't one, and a question rendered before `isStreaming` is set isn't one either: the reply is kept in view in its place, and a reader scrolled away stays where they are. Scroll to the bottom, or use the jump button, and it follows to the end of that reply.                                                                                                                          |
| `height`             | `number` \| `string`                                                       | —                | The thread's height. A number is pixels, and a string is any CSS length (`"30rem"`, `"100%"`). Leave it out in a layout that sizes the thread, such as a flex column, since a thread with no height to scroll in grows with its messages and never follows them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `maxHeight`          | `number` \| `string`                                                       | —                | The height it grows to with its messages, then scrolls past. A number is pixels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `labels`             | `{ jumpToLatest?: string; replyStarted?: string; replyFinished?: string }` | —                | Translations for the words the thread draws and announces.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `textColor`          | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`    | —                | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `bgColor`            | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`    | —                | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ref`                | `React.Ref<HTMLDivElement>`                                                | —                | Ref forwarded to the root `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `aria-label`         | `string`                                                                   | `'Conversation'` | Names the thread, which is a region you can tab to and scroll while its messages overflow it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `aria-labelledby`    | `string`                                                                   | —                | The id of a visible heading that names the thread, in place of `aria-label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onScroll`           | `React.UIEventHandler<HTMLDivElement>`                                     | —                | Called as the thread scrolls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `...`                | All standard `<div>` attributes and Bulma helper props                     | —                | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`ChatThread` registers these variables on its own `.chat-thread` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                         | Sass Variable                 | Default                                  |
| ------------------------------------ | ----------------------------- | ---------------------------------------- |
| `--bulma-chat-thread-gap`            | `$chat-thread-gap`            | `var(--bulma-block-spacing)`             |
| `--bulma-chat-thread-padding`        | `$chat-thread-padding`        | `calc(var(--bulma-block-spacing) * 0.5)` |
| `--bulma-chat-thread-scroll-padding` | `$chat-thread-scroll-padding` | `$chat-thread-padding`                   |
| `--bulma-chat-thread-jump-offset`    | `$chat-thread-jump-offset`    | `$chat-thread-padding`                   |
| `--bulma-chat-thread-jump-shadow`    | `$chat-thread-jump-shadow`    | `var(--bulma-shadow)`                    |
| `--bulma-chat-thread-jump-z-index`   | `$chat-thread-jump-z-index`   | `1`                                      |

<!-- /bestax:generated cssvars -->
