---
title: useMergedRef
sidebar_label: useMergedRef
description: useMergedRef gives an element one ref that hands it to several, such as a component's own ref and the one forwarded to it, and mergeRefs does the same outside a render.
keywords:
  - useMergedRef
  - mergeRefs
  - forwardRef
  - merge refs
  - callback ref
---

# useMergedRef

## Overview

`useMergedRef` gives an element one ref that hands it to up to three refs, such as a component's own ref and the one forwarded to it, and keeps that ref from one render to the next while those refs stay the same.

A component that measures, focuses or observes its own element needs a ref to it, and a component that forwards a ref hands the caller the same element. An element takes one `ref`, so the two are merged. Every bestax component that forwards a ref and keeps one of its own does it with this hook. `mergeRefs`, exported beside it, makes the merged ref without the hook, for a ref made once outside a render.

---

## Import

```tsx
import { useMergedRef, mergeRefs } from '@allxsmith/bestax-bulma';
```

---

## Usage

### Your Ref and the Caller's

Pass your own ref and the forwarded one, and put what it returns on the element. The field below focuses itself from its own ref, while the caller's ref reaches the same `<input>`.

```tsx
import { forwardRef, useRef } from 'react';
import { Button, Input, useMergedRef } from '@allxsmith/bestax-bulma';

export const SearchField = forwardRef<HTMLInputElement, { label: string }>(
  ({ label }, ref) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const setRef = useMergedRef(inputRef, ref);
    return (
      <>
        <Input ref={setRef} type="search" aria-label={label} />
        <Button type="button" onClick={() => inputRef.current?.focus()}>
          Focus {label}
        </Button>
      </>
    );
  }
);
```

### A Callback Ref

A callback ref, such as one that starts observing the element, is called with the element when it mounts and with `null` when it goes. A callback that returns a cleanup function, as React 19 allows, has the cleanup run instead of the call with `null`, on React 18 as well. Wrap an inline callback in `useCallback`: a new function on each render is a new ref, and React detaches and attaches the merged ref every time it changes. A ref object and a `useState` setter keep their identity already, and a setter counts as a callback ref.

```tsx
const [node, setNode] = useState<HTMLDivElement | null>(null);
const observe = useCallback(
  (element: HTMLDivElement) => {
    const observer = new ResizeObserver(onResize);
    observer.observe(element);
    return () => observer.disconnect();
  },
  [onResize]
);
const setRef = useMergedRef(setNode, observe, ref);
```

### Outside a Render: `mergeRefs`

`mergeRefs` takes any number of refs and returns a new merged ref on every call. In a component, a new ref each render has React detach the old one with `null` and attach the new one on every commit, running each callback again, which is what `useMergedRef` keeps from happening. Call `mergeRefs` where the ref is made once: in a module, a class, or a `useMemo` of your own that merges more than three.

```tsx
const setRef = useMemo(
  () => mergeRefs(first, second, third, fourth),
  [first, second, third, fourth]
);
```

---

## API

```ts
function useMergedRef<T>(
  first: React.Ref<T> | undefined,
  second?: React.Ref<T> | undefined,
  third?: React.Ref<T> | undefined
): React.RefCallback<T>;

function mergeRefs<T>(
  ...refs: ReadonlyArray<React.Ref<T> | undefined>
): React.RefCallback<T>;
```

### Parameters

| Parameter | Type                              | Default | Description                                                                                 |
| --------- | --------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `first`   | `React.Ref<T> \| undefined`       | —       | The first ref to hand the element to: an object ref, a callback ref, `null` or `undefined`. |
| `second`  | `React.Ref<T> \| undefined`       | —       | The second, such as the ref forwarded to the component.                                     |
| `third`   | `React.Ref<T> \| undefined`       | —       | The third.                                                                                  |
| `...refs` | `React.Ref<T> \| undefined` (any) | —       | `mergeRefs` only: every ref to hand the element to.                                         |

Each returns a callback ref to put on the element. It hands the element to each ref in the order given: an object ref has its `current` set, a callback ref is called, and `null` and `undefined` are skipped. When the element goes, every object ref is set back to `null`, and each callback gets `null` or has its cleanup run. `useMergedRef` returns the same ref while its three refs stay the same.

---

## Related Components

- [`useControlled`](./usecontrolled.md): The other half of a component of your own, its state held controlled or uncontrolled.
- [`useFocusTrap`](./usefocustrap.md): Takes a ref to the container it keeps focus in.

---

## Additional Resources

- [React: Manipulating the DOM with refs](https://react.dev/learn/manipulating-the-dom-with-refs)
- [React: forwardRef](https://react.dev/reference/react/forwardRef)
- [React: Cleanup functions for refs](https://react.dev/reference/react-dom/components/common#ref-callback)
