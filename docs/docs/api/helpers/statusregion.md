---
title: StatusRegion
sidebar_label: StatusRegion
description: StatusRegion is a visually hidden, polite live region that announces each item of a list to screen readers once, as it appears, the way bestax's own components announce.
keywords:
  - StatusRegion
  - live region
  - aria-live
  - role="status"
  - screen reader announcement
---

# StatusRegion

## Overview

`StatusRegion` is a visually hidden, polite `status` live region that announces each item of a list once, as it appears: a "Copied" message, a count of results, a reply that has finished.

It's the region the library's own components announce through, such as `CopyButton`, `Command`, `Combobox` and `Dropzone`. Use it for a status message of your own, one that tells the reader something changed without moving their focus ([WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)). It renders an empty `div` with `role="status"`, hidden with inline styles, so it needs no stylesheet and no class prefix.

---

## Import

```tsx
import { StatusRegion } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A Line Now and Then

Keep the latest message as a list of one, `[{ id, text }]`, and give it a new `id` each time. The region announces an item when its `id` joins the list, so the same words said twice need two ids. Press Save draft twice: both saves are announced.

```tsx live
function SaveDraft() {
  const [saves, setSaves] = useState(0);
  const said = saves
    ? [{ id: String(saves), text: `Draft saved (${saves})` }]
    : [];

  return (
    <>
      <Button type="button" onClick={() => setSaves(n => n + 1)}>
        Save draft
      </Button>
      <StatusRegion items={said} describe={line => line.text} />
    </>
  );
}
```

In your own code, define `describe` outside the component, or wrap it in `React.useCallback`. An inline function, as above, still works, but has the region check the whole list again on every render.

### Items a List Shows

Pass the items a component shows as they are, with a `describe` that says what to announce for each. The region announces each item that joins the list, and an item that leaves and comes back is announced again. Items added in quick succession are read out together. `describe` runs after the commit that shows the item, so it can read the item's rendered text; returning `null` skips it.

```tsx live
function Uploads() {
  const [files, setFiles] = useState<{ id: string; name: string }[]>([]);
  const add = () =>
    setFiles(list => [
      ...list,
      { id: String(list.length + 1), name: `photo-${list.length + 1}.jpg` },
    ]);

  return (
    <>
      <Button type="button" onClick={add}>
        Add a photo
      </Button>
      <Content mt="3">
        <UnorderedList>
          {files.map(file => (
            <ListItem key={file.id}>{file.name}</ListItem>
          ))}
        </UnorderedList>
      </Content>
      <StatusRegion items={files} describe={file => `${file.name} added`} />
    </>
  );
}
```

### When It Speaks

- An announcement is written 100 ms after its item appears, or after the last of several that appear in quick succession. An item that leaves the list before then isn't announced.
- Once written, an announcement stays in the region for a second and is then cleared, so a second copy of the text doesn't linger in the page for someone reading through it. An item that leaves the list after its announcement is written doesn't cut it short.
- Nothing is announced in the commit that mounts the region, or with the first render of an item. A screen reader reliably reads what's written into a live region that's already in the page, and not always one that arrives with its text.

---

## API

```ts
function StatusRegion<Item extends { id: string }>(
  props: StatusRegionProps<Item>
): React.ReactElement;

interface StatusRegionProps<Item extends { id: string }> {
  items: readonly Item[];
  describe: (item: Item) => string | null;
}
```

---

## Accessibility

- Render the region from the moment the component around it mounts, with nothing to say yet, and keep it mounted. Mounting it with its first message in it may not be announced.
- Inside an open modal dialog (`aria-modal="true"`), render the region inside the dialog. A screen reader ignores a live region behind one. [`Portal`](./portal.md) can put it there when the dialog isn't an ancestor.
- It's polite, so it waits for the screen reader to finish what it's saying. Use it for status messages, not for an error that needs the reader's attention now, which belongs in an `alert` or beside the field it's about.
- Announce what changed, not everything at once: one line per item, in words the reader would see.
- Don't announce something the reader just did that already moves focus or reads itself out, such as a dialog opening.

---

## Related Components

- [`CopyButton`](../elements/copybutton.md): A button that copies text and announces the result through this region.
- [`useClipboard`](./useclipboard.md): The hook under `CopyButton`, for a trigger of your own, which announces nothing itself.
- [`Portal`](./portal.md): Renders content elsewhere in the page, such as a region inside an open dialog.

---

## Additional Resources

- [Storybook: StatusRegion Stories](https://bestax.io/storybook/?path=/story/helpers-statusregion--default)
- [MDN: ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions)
- [MDN: ARIA status role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role)
- [WCAG 2.2 Understanding 4.1.3: Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

---

## Props

| Prop       | Type                             | Default | Description                                                                                                                                                                                                                                                                                                                            |
| ---------- | -------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`    | `readonly Item[]`                | —       | The items to announce, in the order they appeared, each with an `id` no other item in the list has. Each is announced once, when its `id` joins the list, and again if it leaves and comes back, so the same words said twice need two ids. One that leaves before its announcement is written isn't announced.                        |
| `describe` | `(item: Item) => string \| null` | —       | The text to announce for an item, or `null` to skip it. It runs once for each appearance, after the commit that shows the item, so it can read the item's rendered text. Define it outside the component or with `useCallback`: a new function each render still works, but has the region check the whole list again on every render. |
