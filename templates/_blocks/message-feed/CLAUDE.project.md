## A channel's feed: message-feed

`src/blocks/message-feed/` draws a channel as one feed: its days, messages, replies, files and
reactions, and the calls it held, with what was said and what was typed in the order it came.

- **`calls`** are drawn where they opened, and hold whatever was typed while they ran. `call` is
  the same for a channel with one. `callActions` is what stands on a call's card, or a function of
  the call that returns it.
- **A call that's over folds** into one entry: how long it took, who talked and who followed along
  (`members`), whatever `callSummary` and `callPicture` return for it, and a button that shows the
  words again. The folded words aren't in the page, so nothing in them takes the focus. `goTo` a
  message typed in the call opens it first. A call that ends in front of a reader stays open until
  they hide the words. To bring a reader back to the words they had open, keep what `onCallToggle`
  tells you and give it back as `openCalls`.
- **A private call** the reader isn't in has `canRead: false`. Its place in the feed says who and
  for how long. Leave its title, its lines and its shares out of what you hand over, since the feed
  can't hide what the page already holds.
- **`isCallOnly`** draws the words of the calls with no card, day or other message, for a column
  beside a call. Hand it only that call and its messages.
- **`renderUnder`** draws what hangs on a message, under its words: a call it planned, or a question
  it put to the channel. It's the app's own, so the feed needs no kind of message for each. Say what
  matters in the message's own text too, since that's what search, a notification and a screen
  reader's first read have. Return nothing for every other message.
- A spoken line is silent to a screen reader until it asks for them, and is read once it's over.
