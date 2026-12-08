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
[`Markdown`](./markdown.md). The kit's own message component, `ChatEntry`, is on its way, and goes
in the same place.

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

The question is the first message added since the last reply ended. `useChat` adds the question
and its reply in the update that starts the reply, so that's the question. If your app shows the
question first and sets `isStreaming` in a later update, the thread holds the start of the reply in
view instead. The question stops where the stylesheet's scroll padding puts it,
`--bulma-chat-thread-scroll-padding` below the top.

### Following and the Jump Button

At the bottom, the thread follows whatever arrives: a new message, a reply growing, a message that
grows as an image loads. Scroll up and it stays where you left it, scroll back to the bottom and it
follows again. When a reply starts, it goes back to the bottom, as it does when you send a message
in a chat app.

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

### Height

A thread needs a height to scroll in. Pass `height`, or `maxHeight` for one that grows with its
messages up to a point, or let your layout size it: in a flex column, give it `flexGrow="1"` and the
column a height. A thread with no height grows with its messages and the page scrolls instead, so it
has nothing to follow.

### Saying How a Reply Ended

The thread announces "Reply finished" when `isStreaming` turns off, however the reply ended. To say
it failed, or was stopped, pass those words in `labels.replyFinished` in the same render that turns
`isStreaming` off:

```tsx
<ChatThread
  isStreaming={busy}
  labels={{
    replyFinished: status === 'error' ? 'Reply failed' : 'Reply finished',
  }}
>
  {children}
</ChatThread>
```

### Labels

`labels` translates the words the thread draws and announces: the thread's name, the jump button's
name, and the two announcements.

```tsx live
<ChatThread
  height={160}
  labels={{
    thread: 'Unterhaltung',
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

## Styles

The thread's styles are in the AI kit's stylesheet, on Bulma's variables, so they follow dark mode,
`Theme` and your class prefix. These CSS variables are registered on `.chat-thread`:

| Variable                             | Default                      | What it sets                                                         |
| ------------------------------------ | ---------------------------- | -------------------------------------------------------------------- |
| `--bulma-chat-thread-gap`            | `var(--bulma-block-spacing)` | The space between messages.                                          |
| `--bulma-chat-thread-padding`        | Half the block spacing       | The space around the messages, inside the part that scrolls.         |
| `--bulma-chat-thread-scroll-padding` | Half the block spacing       | How far below the top a question stops while its reply streams.      |
| `--bulma-chat-thread-jump-offset`    | Half the block spacing       | How far above the bottom the jump button floats.                     |
| `--bulma-chat-thread-jump-shadow`    | `var(--bulma-shadow)`        | The jump button's shadow.                                            |
| `--bulma-chat-thread-jump-z-index`   | `1`                          | Keeps the jump button over a message that sets a z-index of its own. |

The messages sit in a [`Stack`](../layout/stack.md), so their own top and bottom margins are zeroed
and the gap is the only space between them.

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
  can tab to and scroll with the arrow keys, named "Conversation" (`labels.thread`). It's a
  [`ScrollArea`](../components/scrollarea.md), whose Accessibility section has the rest.
- **The jump button:** a real button, named "Jump to latest", with its arrow hidden from screen
  readers. It comes after the messages in the tab order. When it goes, as you reach the bottom,
  with focus on it, focus moves to the thread rather than to the page.
- **Reduced motion:** the jump button scrolls at once, not smoothly, when the reader asks for reduced
  motion. Following a reply is always instant, so nothing animates.
- **Order:** the messages are in the page in the order they were sent, so reading and tabbing go
  oldest to newest.

---

## Related Components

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

| Prop                 | Type                                                                                        | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`          | `string`                                                                                    | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                         |
| `children`           | `React.ReactNode`                                                                           | —       | The messages, oldest first, each one child: a message component, `Markdown`, or elements of your own. The thread spaces them, and reads each child as a message, so a message that renders as several siblings counts as several.                                                                                                                                                                                                        |
| `isStreaming`        | `boolean`                                                                                   | `false` | Set while a reply is on its way. With `useChat`, that's while `status` is `submitted` or `streaming`. The thread is `aria-busy`, so a screen reader doesn't read the reply as it changes, and it announces once when this turns on and once when it turns off. Turning on takes the thread to the bottom, as a sent message would, while `autoScroll` is set.                                                                            |
| `autoScroll`         | `boolean`                                                                                   | `true`  | Follows new content down while you're at the bottom, starts at the bottom, and goes back to it when a reply starts. Scroll up and it stays where you left it, scroll back to the bottom and it follows again. Off, it only moves when you scroll it or use the jump button.                                                                                                                                                              |
| `keepQuestionInView` | `boolean`                                                                                   | `true`  | While a reply streams, stops following it once the question would scroll out of the top, so you read a long reply from its start. The question is the first message added since the last reply ended: render the question and its reply in the same update that sets `isStreaming`, as `useChat` does, or the reply is kept in view in its place. Scroll to the bottom, or use the jump button, and it follows to the end of that reply. |
| `height`             | `number` \| `string`                                                                        | —       | The thread's height. A number is pixels, and a string is any CSS length (`"30rem"`, `"100%"`). Leave it out in a layout that sizes the thread, such as a flex column, since a thread with no height to scroll in grows with its messages and never follows them.                                                                                                                                                                         |
| `maxHeight`          | `number` \| `string`                                                                        | —       | The height it grows to with its messages, then scrolls past. A number is pixels.                                                                                                                                                                                                                                                                                                                                                         |
| `labels`             | `{ thread?: string; jumpToLatest?: string; replyStarted?: string; replyFinished?: string }` | —       | Translations for the words the thread draws and announces.                                                                                                                                                                                                                                                                                                                                                                               |
| `textColor`          | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                     | —       | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `bgColor`            | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                     | —       | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ref`                | `React.Ref<HTMLDivElement>`                                                                 | —       | Ref forwarded to the root `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `...`                | All standard `<div>` attributes and Bulma helper props                                      | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                        |

<!-- /bestax:generated props -->
