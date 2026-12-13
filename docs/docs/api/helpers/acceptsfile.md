---
title: acceptsFile
sidebar_label: acceptsFile
description: acceptsFile checks a file against an accept list of extensions, MIME types and wildcards, the way Dropzone checks each file a pick, drop or paste brings.
keywords:
  - acceptsFile
  - accept attribute
  - file type check
  - drag and drop
---

# acceptsFile

## Overview

`acceptsFile` checks whether a file matches an `accept` list, the way `Dropzone` checks each file a pick, drop or paste brings: by its extension, its MIME type, or a wildcard such as `image/*`.

A file picker filters by its input's `accept` itself, but a drop or a paste brings whatever the user had. Use it where files arrive some other way than [`Dropzone`](../form/dropzone.md), such as a message box that takes pasted images, so the two take the same files. [`filesFromTransfer`](./filesfromtransfer.md) reads the files a drop or a paste brings.

---

## Import

```tsx
import { acceptsFile } from '@allxsmith/bestax-bulma';
```

---

## Usage

### Checking a Drop

Check each file the drop brings, and keep the ones that match. Drop a few files on the box below: it lists the PDFs and images it would take, and the rest.

```tsx live
function DropCheck() {
  const accept = '.pdf,image/*';
  const [seen, setSeen] = useState<{ name: string; ok: boolean }[]>([]);

  return (
    <>
      <Box
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault();
          setSeen(
            filesFromTransfer(event.dataTransfer).map(({ file, isFolder }) => ({
              name: file.name,
              ok: !isFolder && acceptsFile(accept, file),
            }))
          );
        }}
      >
        Drop files here (PDFs and images)
      </Box>
      <Content>
        <UnorderedList>
          {seen.map((file, i) => (
            <ListItem key={i}>
              {file.name}: {file.ok ? 'taken' : 'refused'}
            </ListItem>
          ))}
        </UnorderedList>
      </Content>
    </>
  );
}
```

A box that only takes drops leaves keyboard and screen reader users out. Give it a button that opens a file picker too, as `Dropzone` does.

### How It Matches

- `.pdf` matches a name that ends in `.pdf`, in any case: `report.PDF` too.
- `image/*` matches any type that starts with `image/`.
- `application/pdf` matches that type exactly, in any case.
- `*/*` matches every file, whatever its type.
- Tokens are separated by commas, and spaces around them don't count. A token that's none of the above, such as `pdf` without its dot, `not/a/type`, or `image/png;image/jpeg` written with a semicolon for a comma, is ignored, as browsers ignore one.
- An `accept` that's empty, missing, or made only of ignored tokens takes every file.

The type is the one the browser reports, which it guesses from the file's extension; a file it can't place has an empty type, so only an extension token matches it. Nothing here reads the file's contents.

The check is a convenience for the person choosing files, not a safeguard: a renamed file passes it, and a malformed `accept` takes every file. Your server still validates every upload.

---

## API

```ts
function acceptsFile(
  accept: string | undefined,
  file: { name: string; type: string }
): boolean;
```

### Parameters

| Parameter | Type                             | Default | Description                                                                                       |
| --------- | -------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `accept`  | `string \| undefined`            | —       | Extensions, MIME types and wildcards, separated by commas, as a file input's `accept` takes them. |
| `file`    | `{ name: string; type: string }` | —       | The file to check, such as a `File`: its name and its MIME type.                                  |

It returns `true` when the file matches, and for every file when `accept` names nothing.

---

## Related Components

- [`Dropzone`](../form/dropzone.md): A file input you can drop files on, which checks each file this way.
- [`filesFromTransfer`](./filesfromtransfer.md): Reads the files a drop or a paste brings, marking folders.
- [`useFileSizeFormat`](./usefilesizeformat.md): Writes a file size the way `Dropzone` does.

---

## Additional Resources

- [MDN: the accept attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/accept)
