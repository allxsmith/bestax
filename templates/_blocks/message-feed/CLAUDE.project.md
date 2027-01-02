## A channel's feed: message-feed

`src/blocks/message-feed/` draws a channel as one feed: its days, messages, replies, files and
reactions, and the calls it held, with what was said and what was typed in the order it came.

- **`calls`** are drawn where they opened, and hold whatever was typed while they ran. `call` is
  the same for a channel with one. `callActions` is what stands on a call's card, or a function of
  the call that returns it.
- **A private call** the reader isn't in has `canRead: false`. Its place in the feed says who and
  for how long. Leave its title, its lines and its shares out of what you hand over, since the feed
  can't hide what the page already holds.
- **`isCallOnly`** draws the words of the calls with no card, day or other message, for a column
  beside a call. Hand it only that call and its messages.
- A spoken line is silent to a screen reader until it asks for them, and is read once it's over.
