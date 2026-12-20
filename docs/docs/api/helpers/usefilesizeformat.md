---
title: useFileSizeFormat
sidebar_label: useFileSizeFormat
description: useFileSizeFormat returns a function that writes a file size the way Dropzone does, in decimal units and in the LocaleProvider's locale.
keywords:
  - useFileSizeFormat
  - file size
  - format bytes
  - LocaleProvider
---

# useFileSizeFormat

## Overview

`useFileSizeFormat` returns a function that writes a file size for display, the way `Dropzone` writes one: in decimal units, to one decimal place ("1.2 MB", "250 kB"), and in bytes under a kilobyte ("512 bytes").

It's what [`Dropzone`](../form/dropzone.md) writes its file sizes and its size limit with, so a file list or an upload card of your own shows sizes the same way. Inside a [`LocaleProvider`](./localeprovider.md) that gives a locale, sizes are written the way that locale writes units, with its digits and separators.

---

## Import

```tsx
import { useFileSizeFormat } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A File's Size

Call the hook in the component, and the function it returns with a count of bytes, such as a `File`'s `size`.

```tsx live
function Attachments() {
  const formatSize = useFileSizeFormat();
  const files = [
    { name: 'notes.txt', size: 512 },
    { name: 'report.pdf', size: 1_250_000 },
    { name: 'recording.mp4', size: 3_400_000_000 },
  ];

  return (
    <Content>
      <UnorderedList>
        {files.map(file => (
          <ListItem key={file.name}>
            {file.name}, {formatSize(file.size)}
          </ListItem>
        ))}
      </UnorderedList>
    </Content>
  );
}
```

### In a Locale

Inside a `LocaleProvider` with a `locale`, the number and the unit are written as that locale writes them. The list above, rendered inside the provider below, reads "report.pdf, 1,3 MB" and "notes.txt, 512 Byte".

```tsx
<LocaleProvider locale="de">
  <Attachments />
</LocaleProvider>
```

### How It Writes

- A kilobyte is 1000 bytes, not 1024, and sizes go up to gigabytes: 3,400,000,000 bytes is "3.4 GB".
- Kilobytes and up are rounded to one decimal place, and a whole number drops it: "1 kB", "1.3 kB".
- Under a kilobyte it writes bytes, with "byte" for one: "1 byte", "999 bytes".
- A size is rounded before its unit is settled, so one that rounds to 1000 of a unit is written as 1 of the next, up to gigabytes: 999,950 bytes is "1 MB", not "1000 kB".
- `NaN`, `Infinity` and a size below zero write an empty string, since no file has one.
- Outside a `LocaleProvider`, or inside one that gives only a `dir`, it writes English, the same on the server as in the browser. `useNumberFormat` writes in the runtime's locale there instead, so it can differ between the two.

---

## API

```ts
function useFileSizeFormat(): (bytes: number) => string;
```

It takes nothing, and returns a function that writes a size given in bytes. The function is the same from one render to the next while the locale stays the same, so it's safe in a dependency array.

---

## Related Components

- [`Dropzone`](../form/dropzone.md): A file input you can drop files on, which lists each file with its size.
- [`NumberFormatter`](../elements/numberformatter.md): Writes other numbers in a locale, with `useNumberFormat` for text outside JSX.
- [`LocaleProvider`](./localeprovider.md): Sets the locale numbers and sizes are written in.
- [`acceptsFile`](./acceptsfile.md): Checks a file against an `accept` list, as `Dropzone` does.

---

## Additional Resources

- [MDN: Intl.NumberFormat units](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#unit)
