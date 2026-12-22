## Writing to someone: contact-form

`src/blocks/contact-form/` is a form with a name, an email and a message, and whatever else the page
asks for. It holds its own values and checks them.

- `onSend` receives the values and sends them. **The template's own one is a demo that sends nothing:
  put your server's request there.** Return `{ reference }` to give the sender one to quote. If it
  throws, the form says so and keeps what was typed.
- `topic` is drawn as `cards`, `segmented` or a `select`. `fields` are the page's own, given as data:
  `text`, `select` or `date`. `required` takes `true`, or the topics a field is needed for.
- `wording` says what's wrong with a field, by its name. `emailShape` is for an address that can't be
  one.
- `sent` is the thank-you: its `title` and `text` can be functions of the values. Its `action` is a
  link with `to`, or the form again without it.
- `heading`, `foot`, `isWide`, `rows` and `onCancel` fit it to its place. `framed={false}` drops the
  Box, for a form in a dialog or a card of the page's own.
- `initial` opens it part filled, such as with the topic a visitor came from. It's read once.
- `contact.ts` has the values, their check and no React.
- For an appointment or a table, use a booking block.
