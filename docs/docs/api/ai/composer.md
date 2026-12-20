---
title: Composer
sidebar_label: Composer
description: The `Composer` component is the box where someone writes a message to a model and sends it, with the files they attach.
---

# Composer

## Overview

<!-- bestax:generated overview -->

The `Composer` component is the box where someone writes a message to a model and sends it, with the files they attach.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-ai` package, the [AI kit](./overview.md). Its text box is
bestax-bulma's [`TextArea`](../form/textarea.md) with `hasAutoSize`, so it starts at one line and
grows with the text. Enter sends and Shift+Enter adds a line, and its one submit button is Send,
or Stop while a reply streams. Files come from its file button, a paste or a drop anywhere on it,
and each shows as a [`FileCard`](./filecard.md) with a remove button. `onSubmit` gets the text and
the files, which is what [`useChat`](./usechat.md)'s `send` takes, so the two work together
without either needing the other.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Composer } from '@allxsmith/bestax-ai';
```

<!-- /bestax:generated import -->

The package takes React, React DOM and `@allxsmith/bestax-bulma` as peers, the copies your app
already has. The composer's look comes from the kit's stylesheet, which loads after
bestax-bulma's, as [the AI kit guide's Stylesheet section](../../guides/library/ai.md#stylesheet)
shows.

---

## Usage

### Basic Usage

Type and press Enter to send, or Shift+Enter for a new line. `onSubmit` gets `{ text, files }`,
and then the composer empties itself. The Send button says it's unavailable until there's
something to send.

```tsx live
function example() {
  const [sent, setSent] = useState<string[]>([]);

  return (
    <>
      {sent.map((text, index) => (
        <Paragraph key={index}>
          <strong>You:</strong> {text}
        </Paragraph>
      ))}
      <Composer
        placeholder="Ask anything"
        onSubmit={({ text }) => setSent(current => [...current, text])}
      />
    </>
  );
}
```

### With useChat

Hand `useChat`'s `send` to `onSubmit`, and its `stop` to `onStop`. Set `isStreaming` while a reply
is on its way, while the status is `submitted` or `streaming`: the submit button becomes Stop, and
Enter sends nothing meanwhile, so the next message can be written while the reply arrives. This
one answers from a script, with `scriptedAdapter`, so it runs in the page with no server.

```tsx live
function example() {
  const { messages, status, send, stop } = useChat({
    adapter: scriptedAdapter({
      reply: () =>
        "Here's a **short answer**, streamed a few words at a time, so there's time to press Stop before it ends.",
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
        placeholder="Ask anything"
        onSubmit={send}
        isStreaming={busy}
        onStop={stop}
      />
    </Box>
  );
}
```

### Attachments

The paper clip opens the file picker, a paste of files attaches them, and files dropped anywhere on
the composer attach too. A paste that also carries text pastes the text instead, since a
spreadsheet or a document puts a picture of what was copied beside it, unless the text only names
the files, as a file manager writes it. `accept`, `maxSize` and `maxFiles` check every file,
by the rules [`Dropzone`](../form/dropzone.md) uses, and a file that doesn't fit is refused in
words under the box and in `onReject`. Each file shows as a `FileCard` with a remove button, and
removing one moves focus to the next card's remove button, or back to the text box. This one takes
images and PDFs up to 5 MB, three at most.

```tsx live
<Composer
  placeholder="Ask about your files"
  accept="image/*,.pdf"
  maxSize={5_000_000}
  maxFiles={3}
/>
```

With `useChat`, give the composer the chat's own limits. The composer empties itself as it hands
the message over, so a file `useChat` refuses after that takes the draft with it, while one the
composer refuses leaves the draft in the box. An adapter that sends files lists the kinds it can
carry as `accept`, so pass that on, `accept={adapter.accept?.join(',')}`, and with no `upload`,
which makes each file a `data:` URL of at most 5 MB, pass `maxSize={5_000_000}` too. For a chat that
takes no files, such as one on `textAdapter`, set `allowFiles={false}`: the paper clip goes, and a
paste or a drop of files does nothing.

### Uploading as Files Arrive

`fileCardProps` passes props to each attachment's card, or a function of the file returns them.
An app that uploads each file as soon as it's attached, rather than when the message is sent, shows
the upload's progress, or what went wrong, this way.

```tsx live
function example() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setProgress(current => (current >= 100 ? 0 : current + 5)),
      150
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <Composer
      defaultFiles={[
        new globalThis.File(['x'], 'site-photos.zip'),
        new globalThis.File(['x'], 'logo.png', { type: 'image/png' }),
      ]}
      fileCardProps={file =>
        file.name === 'logo.png'
          ? { error: 'The server refused it.' }
          : { isUploading: true, progress }
      }
    />
  );
}
```

### A Toolbar

`toolbar` fills the row between the paper clip and the submit button, with the app's own controls:
a tool to turn on, a menu of models. They're yours, so give each one a name.

```tsx live
function example() {
  const [search, setSearch] = useState(false);

  return (
    <Composer
      placeholder="Ask anything"
      toolbar={
        <>
          <Switch
            size="small"
            checked={search}
            onChange={event => setSearch(event.target.checked)}
          >
            Search the web
          </Switch>
          <Select size="small" aria-label="Model">
            <option value="fast">Fast</option>
            <option value="thorough">Thorough</option>
          </Select>
        </>
      }
    />
  );
}
```

### Sending on Ctrl+Enter

`submitKey="mod+enter"` sends on Ctrl+Enter, or ⌘+Enter on a Mac, and Enter adds a line, which
suits longer messages and a phone's keyboard, where Enter is the only way to start a line. Either
way, Enter that ends a word typed with an input method, such as for Japanese or Chinese, only ends
the word.

```tsx live
<Composer
  submitKey="mod+enter"
  minRows={3}
  placeholder="Write a longer brief. Ctrl+Enter or ⌘+Enter sends."
/>
```

### Holding the Draft Yourself

`value` and `onChange` hold the text, and `files` and `onFilesChange` the attachments, such as to
keep a draft for each conversation. After a send the composer reports an empty text and an empty
list. To keep what was written, such as when the app can't send it yet, call
`event.preventDefault()` in `onSubmit`.

```tsx live
function example() {
  const [draft, setDraft] = useState('');
  const [online, setOnline] = useState(true);

  return (
    <>
      <Switch
        checked={online}
        onChange={event => setOnline(event.target.checked)}
        mb="3"
      >
        Online
      </Switch>
      <Composer
        value={draft}
        onChange={setDraft}
        placeholder="Your draft stays while you're offline"
        onSubmit={(_, event) => {
          if (!online) event.preventDefault();
        }}
      />
      <Paragraph textSize="7" mt="2">
        {draft.length} characters
      </Paragraph>
    </>
  );
}
```

### Disabled

`disabled` disables the text box and the buttons, dims the box, hides each file's remove button
and takes no files. A disabled [`Fieldset`](../form/fieldset.md) around the composer does the same,
so it switches off with the rest of a form. A plain `<fieldset disabled>` disables the text box and
the buttons, and the composer then takes no files, but it doesn't dim the box or hide the remove
buttons, so use `Fieldset`, or pass `disabled`, for the whole disabled look.

```tsx live
<Fieldset legend="Chat" disabled>
  <Composer
    placeholder="Ask anything"
    defaultFiles={[
      new globalThis.File(['x'], 'notes.txt', { type: 'text/plain' }),
    ]}
  />
</Fieldset>
```

### Translating

`labels` replaces the words the composer adds and announces, and `fileCardProps` passes the
cards' own. A `LocaleProvider` writes the file sizes, and the counts the composer announces, in its
locale.

```tsx live
<LocaleProvider locale="de-DE">
  <Composer
    placeholder="Frag etwas"
    defaultFiles={[
      new globalThis.File(['x'], 'bericht.pdf', { type: 'application/pdf' }),
    ]}
    labels={{
      message: 'Nachricht',
      send: 'Senden',
      stop: 'Anhalten',
      attach: 'Dateien anhängen',
      attachments: 'Anhänge',
      drop: 'Zum Anhängen ablegen',
      added: files =>
        files.length === 1
          ? `${files[0].name} angehängt`
          : `${files.length} Dateien angehängt`,
      removed: file => `${file.name} entfernt`,
    }}
    fileCardProps={{ labels: { remove: name => `${name} entfernen` } }}
  />
</LocaleProvider>
```

---

## Accessibility

- **The text box** is a `<textarea>` named "Message" by `labels.message`, or by your own
  `aria-label`, or `aria-labelledby` pointing at a visible label. A placeholder doesn't name it.
- **Keys:** Enter sends and Shift+Enter adds a line, or with `submitKey="mod+enter"` Ctrl or ⌘
  with Enter sends and Enter adds a line. Enter that ends a word typed with an input method only
  ends the word, in Safari too, which reports that Enter after the word is done.
- **One submit button** is named Send, or Stop while `isStreaming` is set, by `labels.send` and
  `labels.stop`. With nothing to send it's marked `aria-disabled` rather than disabled, so it stays
  in the tab order and a button that had focus as it turned from Stop back to Send keeps it.
- **The paper clip** is a button named "Attach files" that opens the browser's file picker, the
  keyboard's way to attach what a mouse can drop. The file input behind it is hidden and no tab
  stop of its own.
- **Attachments** are a list named "Attachments", each a `FileCard` with a remove button named for
  the file. Removing one moves focus to the next card's remove button, else the one before, else
  the text box, since the button that had it has gone. An app holding `files` may drop the file a
  while after the click. If the user has focused or pressed something else by then that's still on
  the page, even text that takes no focus, focus stays there. A confirm dialog the app showed for
  the removal, gone by then, doesn't count, so focus still goes to the neighbour.
- **Announcements:** attaching and removing a file, and each refusal, are announced once through a
  polite status region, in words `labels.added`, `labels.removed` and `labels.rejected` replace.
- **Refusals** show in words under the box, not only in color, and describe the text box through
  `aria-describedby` until the next files arrive or the message is sent.
- **Disabled:** with `disabled`, or in a disabled `Fieldset` while `disabled` is unset, the text
  box, the paper clip and the submit button are disabled, so they leave the tab order, and each
  card's remove button is gone rather than disabled, since it would do nothing.
- **Dragging files over it** dashes the box's border and shows "Drop files to attach", which is
  hidden from screen readers, since it only shows while a mouse drags.
- **Focus:** the box draws Bulma's focus border and ring while focus is anywhere in it, and in
  forced colors its border takes the system's highlight color. The paper clip and the submit button
  draw bestax's focus outline from the keyboard, so it's plain which one has focus.

---

## Related Components

- [`useChat`](./usechat.md): Holds a chat, whose `send` and `stop` the composer calls.
- [`FileCard`](./filecard.md): Shows each attachment, with its remove button.
- [`TextArea`](../form/textarea.md): The field the text box is, with `hasAutoSize`.
- [`Dropzone`](../form/dropzone.md): A form's file picker and drop zone, with the same checks.
- [`IconButton`](../elements/iconbutton.md): The paper clip and the submit button.
- [`Fieldset`](../form/fieldset.md): A section of a form, whose `disabled` disables the composer
  with the rest.
- [`LocaleProvider`](../helpers/localeprovider.md): Sets the locale sizes and counts are written in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: Composer Stories](https://bestax.io/storybook/?path=/story/ai-composer--default)
- [MDN: The `enterkeyhint` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/enterkeyhint)
- [MDN: `KeyboardEvent.isComposing`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing)

---

## Props

<!-- bestax:generated props -->

| Prop            | Type                                                                                                                                    | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`     | `string`                                                                                                                                | —         | Additional CSS classes for the root.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `value`         | `string`                                                                                                                                | —         | The text, to control it. Pair it with `onChange`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `defaultValue`  | `string`                                                                                                                                | —         | The text to start with, when the composer holds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onChange`      | `(value: string) => void`                                                                                                               | —         | Called with the new text each time it changes: as the user types, and with an empty string once a message is sent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `files`         | `File[]`                                                                                                                                | —         | The attached files, to control them. Pair it with `onFilesChange`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `defaultFiles`  | `File[]`                                                                                                                                | —         | The files to start with, when the composer holds them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onFilesChange` | `(files: File[]) => void`                                                                                                               | —         | Called with the whole list each time a file is attached or removed, and with an empty list once a message is sent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onSubmit`      | `( submission: ComposerSubmission, event: \| React.MouseEvent<HTMLButtonElement> \| React.KeyboardEvent<HTMLTextAreaElement> ) => void` | —         | Called when the user sends, with Enter or the Send button, with the text and the files, and the key or click that sent them. `useChat`'s `send` takes it as it is. Then the composer empties itself, through `onChange` and `onFilesChange` when you hold them; call `event.preventDefault()` to keep what was written, such as when the app can't send it yet. A message with no text and no files isn't sent, and nor is one written while `isStreaming` is set. The draft is gone once this returns, so a send that's refused after it, such as `useChat` refusing a file its adapter can't carry, loses it. Give the composer the same limits, the adapter's `accept` list joined with commas, and `maxSize` when there's no `upload`, so it refuses that file itself while the draft is still in the box. |
| `isStreaming`   | `boolean`                                                                                                                               | `false`   | Set while a reply is on its way, from the moment it's sent until it ends: with `useChat`, while `status` is `submitted` or `streaming`. The submit button becomes Stop, which calls `onStop`, and Enter sends nothing, so a message typed meanwhile waits. Without `onStop` the button stays Send and sends nothing until it's cleared.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onStop`        | `() => void`                                                                                                                            | —         | Stops the reply, from the Stop button: `useChat`'s `stop`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `submitKey`     | `'enter'` \| `'mod+enter'`                                                                                                              | `'enter'` | The key that sends. `enter` sends on Enter, and Shift+Enter adds a line. `mod+enter` sends on Ctrl+Enter, or ⌘+Enter on a Mac, and Enter adds a line, which suits longer messages and a phone's keyboard. Either way Ctrl or ⌘ with Enter sends, and Enter that ends a word typed with an input method, such as for Japanese or Chinese, only ends the word.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `minRows`       | `number`                                                                                                                                | `1`       | The fewest lines the text box shows. It grows with the text from here, on bestax-bulma's `TextArea` autosize.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `maxRows`       | `number`                                                                                                                                | `8`       | The most lines the text box grows to before it scrolls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `toolbar`       | `React.ReactNode`                                                                                                                       | —         | Shown in the row under the text box, between the file button and the submit button: tool toggles, a model menu, a count of what's left. It's yours, so give each control a name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `allowFiles`    | `boolean`                                                                                                                               | `true`    | Takes files: a button that opens the file picker, a paste that carries files, and files dropped anywhere on the composer. A paste that also carries text pastes the text and attaches nothing, since a spreadsheet or a document puts a picture of what was copied beside its text, unless the text is only the files' names, as a file manager writes it. Turn it off for a chat that takes no files.                                                                                                                                                                                                                                                                                                                                                                                                         |
| `accept`        | `string`                                                                                                                                | —         | The kinds of file it takes, as an `<input>`'s `accept` writes them (`.pdf`, `image/*`, `application/pdf`). The picker offers them, and every pick, paste and drop is checked against them, since a browser checks no dropped file. It goes by a file's name and type, not its contents. An adapter's `accept` list, joined with commas, keeps the composer to what your chat can send.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `maxSize`       | `number`                                                                                                                                | —         | The largest file it takes, in bytes. A bigger one is refused with `file-too-large`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `maxFiles`      | `number`                                                                                                                                | —         | How many files it holds at most. A drop that would go over attaches files up to the limit and refuses the rest with `too-many-files`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onReject`      | `(rejections: DropzoneRejection[]) => void`                                                                                             | —         | Called with the files a pick, paste or drop refused, and why.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `fileCardProps` | `ComposerFileCardProps` \| `((file: File) => ComposerFileCardProps)`                                                                    | —         | Props for each attachment's `FileCard`, or a function of the file that returns them, such as `isUploading` and `progress` for an upload that starts as soon as the file is attached, or `labels` in your language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `labels`        | `ComposerLabels`                                                                                                                        | —         | Translations for the text the composer adds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `disabled`      | `boolean`                                                                                                                               | `false`   | Disables the text box and the buttons, dims the box, hides the remove buttons and takes no files. A disabled `Fieldset` around it does the same, unless `disabled` is set: then the prop wins, `false` included, though the browser still disables the text box and the buttons in a disabled fieldset. A plain `<fieldset disabled>`, with no bestax `Fieldset`, disables those too, and the composer then takes no files, but it doesn't dim the box or hide the remove buttons, so use bestax's `Fieldset`, or pass `disabled`, for the whole disabled look.                                                                                                                                                                                                                                                |
| `textColor`     | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                                                                 | —         | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `bgColor`       | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                                                                 | —         | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `placeholder`   | `string`                                                                                                                                | —         | Shown in the empty text box, such as "Ask anything". It doesn't name the box: `labels.message` does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ref`           | `React.Ref<HTMLTextAreaElement>`                                                                                                        | —         | Forwarded to the `<textarea>`, so `ref.current.focus()` puts the cursor in it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `...`           | All standard `<textarea>` attributes and Bulma helper props                                                                             | —         | Helper props go on the `.composer` root `<div>`, with `className` and `style`. The other attributes go on the `<textarea>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

**Types:**

- `ComposerLabels`: The text Composer adds, each with an English default. A key left out, a string left empty or a function that returns an empty string keeps the English. Its fields:
  - `message`: `string` — Names the text box. An `aria-label` or `aria-labelledby` you pass names it instead, such as one that points at a visible label. Default `'Message'`.
  - `send`: `string` — Names the submit button while it sends. Default `'Send'`.
  - `stop`: `string` — Names the submit button while it stops a reply. Default `'Stop'`.
  - `attach`: `string` — Names the button that opens the file picker. Default `'Attach files'`.
  - `attachments`: `string` — Names the list of attached files. Default `'Attachments'`.
  - `drop`: `string` — Shown over the composer while files are dragged over it. Default `'Drop files to attach'`.
  - `added`: `(files: File[]) => string` — Announced when files are attached. It gets the files. Default `(files) => files.length === 1 ? files[0].name + ' attached' : files.length + ' files attached'`.
  - `removed`: `(file: File) => string` — Announced when a file is removed. It gets the file. Default `(file) => file.name + ' removed'`.
  - `rejected`: `(rejection: DropzoneRejection) => string` — Shown and announced for a file that isn't attached, such as one over `maxSize`. It gets the file and why. Default `the file's name and the reason, such as "photo.png: larger than 5 MB"`.
- `ComposerSubmission`: What the composer hands `onSubmit`: the message the user wrote. Its fields:
  - `text`: `string` — **Required.** The text as typed, line breaks and spaces included. It can be empty when files are attached.
  - `files`: `File[]` — **Required.** The files attached, in the order they were added.
- `DropzoneRejection`: A file a Dropzone refused, and why. Its fields:
  - `file`: `File` — **Required.** The file.
  - `code`: `'file-invalid-type'` | `'file-too-large'` | `'too-many-files'` — **Required.** Why it was refused: `file-invalid-type` when `accept` doesn't take it, or it's a folder; `file-too-large` when it's over `maxSize`; `too-many-files` when the list is full.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Composer` registers these variables on its own `.composer` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                             | Sass Variable                     | Default                                                                                                                                  |
| ---------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `--bulma-composer-background`            | `$composer-background`            | `var(--bulma-scheme-main)`                                                                                                               |
| `--bulma-composer-border-color`          | `$composer-border-color`          | `var(--bulma-border)`                                                                                                                    |
| `--bulma-composer-border-width`          | `$composer-border-width`          | `var(--bulma-control-border-width)`                                                                                                      |
| `--bulma-composer-hover-border-color`    | `$composer-hover-border-color`    | `var(--bulma-border-hover)`                                                                                                              |
| `--bulma-composer-focus-border-color`    | `$composer-focus-border-color`    | `hsl(var(--bulma-focus-h), var(--bulma-focus-s), var(--bulma-focus-l))`                                                                  |
| `--bulma-composer-focus-shadow`          | `$composer-focus-shadow`          | `var(--bulma-focus-shadow-size) hsla(var(--bulma-focus-h), var(--bulma-focus-s), var(--bulma-focus-l), var(--bulma-focus-shadow-alpha))` |
| `--bulma-composer-radius`                | `$composer-radius`                | `var(--bulma-radius-large)`                                                                                                              |
| `--bulma-composer-padding`               | `$composer-padding`               | `0.5rem`                                                                                                                                 |
| `--bulma-composer-gap`                   | `$composer-gap`                   | `0.5rem`                                                                                                                                 |
| `--bulma-composer-dragover-border-color` | `$composer-dragover-border-color` | `var(--bulma-primary)`                                                                                                                   |
| `--bulma-composer-drop-background`       | `$composer-drop-background`       | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), 0.9)`                                                    |
| `--bulma-composer-drop-color`            | `$composer-drop-color`            | `var(--bulma-text-strong)`                                                                                                               |
| `--bulma-composer-drop-weight`           | `$composer-drop-weight`           | `var(--bulma-weight-semibold)`                                                                                                           |
| `--bulma-composer-drop-z-index`          | `$composer-drop-z-index`          | `5`                                                                                                                                      |
| `--bulma-composer-disabled-background`   | `$composer-disabled-background`   | `var(--bulma-background)`                                                                                                                |
| `--bulma-composer-disabled-border-color` | `$composer-disabled-border-color` | `var(--bulma-background)`                                                                                                                |
| `--bulma-composer-spacing`               | `$composer-spacing`               | `0.25rem`                                                                                                                                |

<!-- /bestax:generated cssvars -->
