---
title: filesFromTransfer
sidebar_label: filesFromTransfer
description: filesFromTransfer reads the files a drop or a paste brings, in order, marking each that is really a folder, the way Dropzone reads them.
keywords:
  - filesFromTransfer
  - DataTransfer
  - drag and drop files
  - paste files
  - webkitGetAsEntry
---

# filesFromTransfer

## Overview

`filesFromTransfer` reads the files a drop or a paste brings, in order, and marks each one that's really a folder, the way `Dropzone` reads them.

A folder dropped on a page arrives as a `File` of its own, with no contents a script can read, and only the browser's entry for it says it isn't a file. This reads that entry, so a component of your own can refuse a folder rather than take an empty file, as [`Dropzone`](../form/dropzone.md) does. Check each file against an `accept` list with [`acceptsFile`](./acceptsfile.md).

---

## Import

```tsx
import { filesFromTransfer } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A Drop and a Paste

Pass the drop's `dataTransfer` or the paste's `clipboardData`, and read it in the handler itself: the browser empties the transfer once the event is over. The message box below takes the files a drop or a paste brings, and leaves the folders out. A drop or a paste of text goes on as usual, since only one that carries files is taken over.

```tsx
import { useState } from 'react';
import {
  Paragraph,
  TextArea,
  filesFromTransfer,
} from '@allxsmith/bestax-bulma';

/** Whether a drag or a paste carries files, rather than text. */
const carriesFiles = (data: DataTransfer) => data.types.includes('Files');

export function MessageBox() {
  const [attached, setAttached] = useState<File[]>([]);
  const take = (data: DataTransfer) => {
    const files = filesFromTransfer(data)
      .filter(item => !item.isFolder)
      .map(item => item.file);
    setAttached(list => [...list, ...files]);
  };

  return (
    <>
      <TextArea
        aria-label="Message"
        onPaste={event => {
          if (!carriesFiles(event.clipboardData)) return;
          event.preventDefault();
          take(event.clipboardData);
        }}
        onDragOver={event => {
          if (carriesFiles(event.dataTransfer)) event.preventDefault();
        }}
        onDrop={event => {
          if (!carriesFiles(event.dataTransfer)) return;
          event.preventDefault();
          take(event.dataTransfer);
        }}
      />
      <Paragraph>{attached.map(file => file.name).join(', ')}</Paragraph>
    </>
  );
}
```

A real composer also says which items it refused and why, and gives a button that opens a file
picker, so the keyboard can attach files too.

### What It Reads

- The transfer's items that are files, in order. Text, links and other items that aren't files are left out, and so is an item the browser won't hand over as a file.
- Each one's `isFolder` is `true` where `webkitGetAsEntry()` says it's a directory. Every current browser has that method, despite its prefix; where one doesn't, nothing is marked.
- Where the browser lists no items, the transfer's `files`, none of them marked.
- `null`, as `dataTransfer` can be, gives an empty list.

It reads a folder's entry, not its contents: it doesn't walk into a folder for the files inside.

---

## API

```ts
function filesFromTransfer(
  data: DataTransfer | null
): Array<{ file: File; isFolder: boolean }>;
```

### Parameters

| Parameter | Type                   | Default | Description                                                |
| --------- | ---------------------- | ------- | ---------------------------------------------------------- |
| `data`    | `DataTransfer \| null` | —       | The drop's `dataTransfer`, or the paste's `clipboardData`. |

### Returns

An array with an entry for each file, in the order the transfer lists them:

| Field      | Type      | Description                                                        |
| ---------- | --------- | ------------------------------------------------------------------ |
| `file`     | `File`    | The file, or for a folder the `File` the browser gives it.         |
| `isFolder` | `boolean` | Whether the browser's entry for it says it's a folder, not a file. |

---

## Related Components

- [`Dropzone`](../form/dropzone.md): A file input you can drop files on, which reads drops and pastes this way.
- [`acceptsFile`](./acceptsfile.md): Checks a file against an `accept` list.

---

## Additional Resources

- [MDN: DataTransfer](https://developer.mozilla.org/en-US/docs/Web/API/DataTransfer)
- [MDN: DataTransferItem.webkitGetAsEntry()](https://developer.mozilla.org/en-US/docs/Web/API/DataTransferItem/webkitGetAsEntry)
