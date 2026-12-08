---
title: FileCard
sidebar_label: FileCard
description: The `FileCard` component shows a file in a chat, with its name, kind and size, as an attachment in the composer or in a sent message.
---

# FileCard

## Overview

<!-- bestax:generated overview -->

The `FileCard` component shows a file in a chat, with its name, kind and size, as an attachment in the composer or in a sent message.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-ai` package, the [AI kit](./overview.md). An image shows its
thumbnail and any other file a document icon, beside its name and a line with its kind and size,
which is written in the [`LocaleProvider`](../helpers/localeprovider.md)'s locale the way
[`Dropzone`](../form/dropzone.md) writes it. In the composer a card takes a remove button, upload
progress and an error in words. In a sent message, a file with a URL is a link that opens or
downloads it, and the whole card takes the click.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FileCard } from '@allxsmith/bestax-ai';
```

<!-- /bestax:generated import -->

The package takes React, React DOM and `@allxsmith/bestax-bulma` as peers, the copies your app
already has. The card's look comes from the kit's stylesheet, which loads after bestax-bulma's, as
[the AI kit guide's Stylesheet section](../../guides/library/ai.md#stylesheet) shows.

---

## Usage

### Basic Usage

Pass a stored file as `file`, with its `name`, `size` in bytes, `mediaType` and `url`. The kind
comes from the name's extension, else the media type. A file with a URL is a link that opens it in
a new tab.

```tsx live
<FileCard
  file={{
    name: 'security.txt',
    size: 781,
    mediaType: 'text/plain',
    url: 'https://bestax.io/.well-known/security.txt',
  }}
/>
```

### Images

An `image/` file shows its thumbnail, loaded from its URL with no referrer, unless that's a plain
`http` URL. The thumbnail's `alt` is empty, since the name beside it already names it. Pass `alt`
when the picture says more than its name, and `showThumbnail={false}` for a file whose URL you
didn't choose, since a thumbnail loads with no click.

```tsx live
function example() {
  const photo = {
    name: 'carousel-banner-1-1by1.jpg',
    size: 18_330,
    mediaType: 'image/jpeg',
    url: '/img/carousel/carousel-banner-1-1by1.jpg',
  };

  return (
    <Group gap="2" flexWrap="wrap">
      <FileCard file={photo} />
      <FileCard file={photo} showThumbnail={false} />
    </Group>
  );
}
```

### In the Composer

`onRemove` adds a remove button named for the file. The card doesn't move focus when it's removed,
since its button goes with it: the list it's in moves focus, to the next card's remove button or
back to the field. A file the user just attached is a `File`, which the card takes as it is, and an
image's thumbnail is read from it in the browser: [With Dropzone](#with-dropzone) shows one.

```tsx live
function example() {
  const [files, setFiles] = useState([
    { name: 'budget.csv', size: 48_200, mediaType: 'text/csv' },
    { name: 'brief.pdf', size: 2_400_000, mediaType: 'application/pdf' },
  ]);

  return (
    <Group gap="2" flexWrap="wrap">
      {files.map(file => (
        <FileCard
          key={file.name}
          file={file}
          onRemove={() =>
            setFiles(current => current.filter(other => other !== file))
          }
        />
      ))}
    </Group>
  );
}
```

### Upload Progress

`isUploading` shows a progress bar named for the file, and `progress` says how much is done, from 0
to 100. Left out, the bar is indeterminate, as when the upload reports no progress. While it
uploads, the card has no link.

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

  const file = { name: 'site-photos.zip', size: 18_400_000 };
  return (
    <Group gap="2" flexWrap="wrap">
      <FileCard file={file} isUploading progress={progress} />
      <FileCard file={file} isUploading />
    </Group>
  );
}
```

### Errors

`error` says what went wrong, in words, in place of the progress bar, and the card's border takes
Bulma's danger color. `true` says "Upload failed". An error that arrives while the card is on screen
is announced once, politely.

```tsx live
<Group gap="2" flexWrap="wrap">
  <FileCard
    file={{ name: 'logo.png', size: 912_000, mediaType: 'image/png' }}
    error
    onRemove={() => {}}
  />
  <FileCard
    file={{ name: 'recording.mov', size: 48_000_000 }}
    error="Files over 20 MB can't be sent."
    onRemove={() => {}}
  />
</Group>
```

### Downloading

`download` saves the file rather than opening it, under its name, or under the name you pass. It
takes a path rooted at your site, or a `blob:` or `data:` URL. A browser ignores it for a file on
another site, and the server can't tell whether an absolute URL is on your site, so an absolute
`http` or `https` URL opens the file in a new tab whatever `download` says, and the link says that.
A `data:` URL always downloads, since a browser won't open one in a tab.

```tsx live
<Group gap="2" flexWrap="wrap">
  <FileCard
    file={{
      name: 'bestax-type.svg',
      size: 257,
      mediaType: 'image/svg+xml',
      url: '/img/bestax-type.svg',
    }}
    download
  />
  <FileCard
    file={{
      name: 'notes.txt',
      size: 13,
      mediaType: 'text/plain',
      url: 'data:text/plain;base64,TWVldCBhdCBub29uLg==',
    }}
  />
</Group>
```

### Opening It Yourself

`onOpen` is called when the card is opened. With a link it's called first, and
`event.preventDefault()` keeps the link from being followed, such as to show an image in a
[`Lightbox`](../components/lightbox.md). Without a URL, the name becomes a button that calls it,
and it stays one while the file uploads or has an error, so a file the user attached can be looked
at before it's sent.

```tsx live
function example() {
  const [open, setOpen] = useState(false);
  const photo = {
    name: 'carousel-banner-1.jpg',
    size: 889_296,
    mediaType: 'image/jpeg',
    url: '/img/carousel/carousel-banner-1.jpg',
  };

  return (
    <>
      <FileCard
        file={photo}
        onOpen={event => {
          event.preventDefault();
          setOpen(true);
        }}
      />
      <Lightbox
        items={[{ src: photo.url, alt: 'The first carousel banner' }]}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
```

### With Dropzone

[`Dropzone`](../form/dropzone.md) picks and checks the files. Turn its own list off with
`showFileList={false}` and show each file as a card. bestax-bulma has a `File` component, so where
it's imported, as it is in these examples, the browser's `File` type is `globalThis.File`.

```tsx live
function example() {
  const [files, setFiles] = useState<globalThis.File[]>([]);

  return (
    <>
      <Dropzone
        label="Attachments"
        multiple
        files={files}
        onFilesChange={setFiles}
        showFileList={false}
      />
      <Group gap="2" flexWrap="wrap" mt="3">
        {files.map(file => (
          <FileCard
            key={`${file.name}:${file.size}:${file.lastModified}`}
            file={file}
            onRemove={() =>
              setFiles(current => current.filter(other => other !== file))
            }
          />
        ))}
      </Group>
    </>
  );
}
```

### In a Message

A message's file part from [`useChat`](./usechat.md) has the `url`, `mediaType`, `name` and `size`
the card reads, so it goes in as it is. A file the user attached is uploaded by your `upload`, or
becomes a `data:` URL without one, so its URL is yours. A file in a reply carries whatever URL your
route sent, which a prompt injection may have chosen, so show its thumbnail only for the user's own
messages:

```tsx
<Group gap="2" flexWrap="wrap">
  {message.parts.map(part =>
    part.type === 'file' ? (
      <FileCard
        key={part.id}
        file={part}
        showThumbnail={message.role === 'user'}
      />
    ) : null
  )}
</Group>
```

### Translating

`labels` replaces the words the card adds, and a `LocaleProvider` writes the size in its locale.

```tsx live
<LocaleProvider locale="de-DE">
  <FileCard
    file={{
      name: 'bericht.pdf',
      size: 1_284_000,
      mediaType: 'application/pdf',
    }}
    onRemove={() => {}}
    labels={{ remove: name => `${name} entfernen` }}
  />
</LocaleProvider>
```

---

## Security

A file's URL may come from somewhere you don't control, such as a file part a model's reply carried,
so the card checks it before it becomes a link's `href` or a thumbnail's `src`:

- **The URL parser reads it once,** the way the browser will, and what renders is what it read. The
  parser drops the tabs, line breaks and control characters that would otherwise hide a scheme, so
  `java\tscript:` is read as `javascript:` and refused.
- **Only `http`, `https`, `blob:` and `data:` URLs are used,** and paths rooted at your site
  (`/files/report.pdf`). A path relative to the page (`files/report.pdf`) is refused, since it would
  resolve against another page on the server. So is a host written with no scheme, such as
  `//elsewhere.example`, even your own, which the server can't tell from another site, and a path
  whose dot segments leave one. A refused URL gives no link and no thumbnail.
- **Every link gets `rel="noopener noreferrer"`,** so the page it opens can't reach back to the chat
  or learn its address, and a thumbnail loads with no referrer.
- **A thumbnail loads with no click,** and its URL can carry what a reply was tricked into leaking,
  so turn `showThumbnail` off for a file whose URL you didn't choose, such as a file part in a reply,
  as [In a Message](#in-a-message) does. It never loads over plain `http` from another site, which
  anyone on the network can read.
- **`download` takes an address on your site for certain:** a rooted path, unless a `<base>` element
  moves it to another site, or a `blob:` or `data:` URL. An absolute URL opens in a new tab, as a
  browser opens a file on another site whatever `download` says, so what the link announces is what
  it does.
- **A `data:` URL downloads whatever it holds,** under the name the file part gives, as a link to a
  file on another site does. In a reply, the name and the media type are what your route sent, and
  the card shows them as they are.

---

## Accessibility

- **The file's name** is the link's text, or the button's with `onOpen` and no URL, and the kind
  and size describe it through `aria-describedby`, as does an error. The dot between the kind and
  the size is hidden from screen readers.
- **New tabs and downloads say so:** a link that opens in a new tab ends with visually hidden text,
  "(opens in a new tab)", and one that downloads with "(download)", which `labels.newTab` and
  `labels.download` translate.
- **The remove button** is a [`Delete`](../elements/delete.md) named for the file, "Remove
  report.pdf", with a target at least 24px square. `labels.remove` translates it.
- **Upload progress** is a native `<progress>`, so a `progressbar`, named "Uploading report.pdf" by
  `labels.uploading`. Without `progress` it's indeterminate, as Bulma draws it.
- **An error is words,** not only the red border, and one that arrives while the card is on screen
  is announced once through a polite status region, with the file's name, and again when its words
  change. One the card starts with, such as in a conversation loaded again, isn't.
- **The thumbnail's `alt` is empty** by default, since the name beside it already says it, and
  `alt` describes it when the picture says more. The document icon is hidden from screen readers.
- **Focus:** the link or button draws its focus ring around the whole card, and the remove button
  is a stop of its own after it.

---

## Related Components

- [`Dropzone`](../form/dropzone.md): Picks and checks files, whose list FileCards can show.
- [`File`](../form/file.md): Bulma's file input.
- [`Lightbox`](../components/lightbox.md): Shows an image full size, opened from `onOpen`.
- [`useChat`](./usechat.md): Holds a chat, whose messages carry file parts.
- [`LocaleProvider`](../helpers/localeprovider.md): Sets the locale the size is written in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: FileCard Stories](https://bestax.io/storybook/?path=/story/ai-filecard--default)
- [MDN: The `download` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#download)

---

## Props

<!-- bestax:generated props -->

| Prop            | Type                                                                           | Default    | Description                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`     | `string`                                                                       | —          | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `file`          | `File` \| `{ name?: string; size?: number; mediaType?: string; url?: string }` | —          | **Required.** The file: a `File` the user picked, dropped or pasted, or one that's stored, with its name, size, media type and URL, such as a message's file part. A `File` gets no link, and an image's thumbnail is read from it in the browser, so the server's HTML has none.                                                                                                                                                                 |
| `onRemove`      | `(event: React.MouseEvent<HTMLButtonElement>) => void`                         | —          | Shows a remove button, named for the file ("Remove report.pdf"), which calls this. The card doesn't move focus when it's removed: the list it's in does, as the composer does, since a removed button takes focus with it.                                                                                                                                                                                                                        |
| `onOpen`        | `(event: React.MouseEvent<HTMLElement>) => void`                               | —          | Called when the card is opened. With a link it's called first, and `event.preventDefault()` keeps the link from being followed, such as to show an image in a `Lightbox`. Without one, the file's name becomes a button that calls it, while the file uploads or has an error too, so a file the user attached can be looked at before it's sent.                                                                                                 |
| `isUploading`   | `boolean`                                                                      | `false`    | Shows the file as uploading: a progress bar named for the file, and no link yet.                                                                                                                                                                                                                                                                                                                                                                  |
| `progress`      | `number`                                                                       | —          | How much of the upload is done, from 0 to 100, while `isUploading` is set. Left out, the bar is indeterminate.                                                                                                                                                                                                                                                                                                                                    |
| `error`         | `React.ReactNode`                                                              | —          | What went wrong, such as a failed upload, which the card shows in words in place of its progress bar, with Bulma's danger color. It's announced once when it arrives while the card is on screen, and again when its text changes, if it's a string. `true` shows `labels.failed`. A card with an error has no link.                                                                                                                              |
| `download`      | `boolean` \| `string`                                                          | —          | Downloads the file rather than opening it: `true` saves it under its name, a string under that name. It takes a path rooted at your site, or a `blob:` or `data:` URL. A browser ignores it for a file on another site, and the server can't tell whether an absolute URL is on the page's site, so an absolute `http` or `https` URL opens the file whatever this says. A `data:` URL always downloads, since a browser won't open one in a tab. |
| `linkTarget`    | `'_blank'` \| `'_self'`                                                        | `'_blank'` | Where the link opens. A new tab, the default, adds visually hidden text that says so. Every link gets `rel="noopener noreferrer"` either way.                                                                                                                                                                                                                                                                                                     |
| `showThumbnail` | `boolean`                                                                      | `true`     | Shows an image's thumbnail, read from its `File`, or loaded from its URL when that's `https`, `blob:` or `data:` or a path rooted at your site. It loads with no click, and its address can carry what a reply was tricked into leaking, so turn it off for a file whose URL you didn't choose, such as a file part in a model's reply.                                                                                                           |
| `alt`           | `string`                                                                       | —          | Describes the thumbnail. Left out, it's empty, since the file's name beside it already names it.                                                                                                                                                                                                                                                                                                                                                  |
| `icon`          | `React.ReactNode`                                                              | —          | Drawn in place of the document icon for a file with no thumbnail, such as an `Icon` for its kind, and `null` draws none. It's decoration, so give it no name.                                                                                                                                                                                                                                                                                     |
| `labels`        | `FileCardLabels`                                                               | —          | Translations for the text the card adds.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `textColor`     | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`        | —          | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `bgColor`       | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`        | —          | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`           | `React.Ref<HTMLDivElement>`                                                    | —          | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `...`           | All standard `<div>` attributes and Bulma helper props                         | —          | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                 |

**Types:**

- `FileCardLabels`: The text FileCard adds, each with an English default. A key left out, a string left empty or a function that returns an empty string keeps the English. Its fields:
  - `remove`: `(name: string) => string` — Names the remove button. It gets the file's name. Default `(name) => 'Remove ' + name`.
  - `uploading`: `(name: string) => string` — Names the progress bar while the file uploads. It gets the file's name. Default `(name) => 'Uploading ' + name`.
  - `failed`: `string` — What the card says when `error` is `true` rather than words of your own. Default `'Upload failed'`.
  - `newTab`: `string` — Read after the name of a link that opens in a new tab, and visually hidden. Default `'(opens in a new tab)'`.
  - `download`: `string` — Read after the name of a link that downloads the file, and visually hidden. Default `'(download)'`.
  - `unnamed`: `string` — What the card calls a file that has no name. Default `'File'`.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`FileCard` registers these variables on its own `.file-card` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                            | Sass Variable                    | Default                             |
| --------------------------------------- | -------------------------------- | ----------------------------------- |
| `--bulma-file-card-background`          | `$file-card-background`          | `var(--bulma-scheme-main)`          |
| `--bulma-file-card-border-color`        | `$file-card-border-color`        | `var(--bulma-border)`               |
| `--bulma-file-card-border-width`        | `$file-card-border-width`        | `var(--bulma-control-border-width)` |
| `--bulma-file-card-hover-border-color`  | `$file-card-hover-border-color`  | `var(--bulma-border-hover)`         |
| `--bulma-file-card-danger-border-color` | `$file-card-danger-border-color` | `var(--bulma-danger)`               |
| `--bulma-file-card-radius`              | `$file-card-radius`              | `var(--bulma-radius)`               |
| `--bulma-file-card-padding`             | `$file-card-padding`             | `0.5em 0.75em`                      |
| `--bulma-file-card-gap`                 | `$file-card-gap`                 | `0.75em`                            |
| `--bulma-file-card-max-width`           | `$file-card-max-width`           | `18rem`                             |
| `--bulma-file-card-preview-size`        | `$file-card-preview-size`        | `2.5rem`                            |
| `--bulma-file-card-preview-radius`      | `$file-card-preview-radius`      | `var(--bulma-radius-small)`         |
| `--bulma-file-card-preview-background`  | `$file-card-preview-background`  | `var(--bulma-background)`           |
| `--bulma-file-card-preview-color`       | `$file-card-preview-color`       | `var(--bulma-text-weak)`            |
| `--bulma-file-card-name-color`          | `$file-card-name-color`          | `var(--bulma-text-strong)`          |
| `--bulma-file-card-name-weight`         | `$file-card-name-weight`         | `var(--bulma-weight-medium)`        |
| `--bulma-file-card-meta-color`          | `$file-card-meta-color`          | `var(--bulma-text-weak)`            |
| `--bulma-file-card-meta-font-size`      | `$file-card-meta-font-size`      | `var(--bulma-size-small)`           |
| `--bulma-file-card-spacing`             | `$file-card-spacing`             | `0.25rem`                           |

<!-- /bestax:generated cssvars -->
