---
title: useControlled
sidebar_label: useControlled
description: useControlled holds a component's state when the caller doesn't, so one prop pair such as value and defaultValue works controlled and uncontrolled.
keywords:
  - useControlled
  - controlled component
  - uncontrolled component
  - defaultValue
---

# useControlled

## Overview

`useControlled` holds a component's state when the caller doesn't: the `value` / `defaultValue` pair of its props, or `open` / `defaultOpen`, controlled when the caller passes the value and uncontrolled when it passes only the default.

It's how the library's own components take both kinds of caller, `CodeBlock`'s `open` and `wrap`, `Tour`, `Lightbox` and `TreeSelect` among them. Use it for a component of your own that follows the same convention: a `value` with its `defaultValue` and `onChange`, an `open` with its `defaultOpen` and `onOpenChange`, or any other `x` with its `defaultX` and `onXChange`.

---

## Import

```tsx
import { useControlled } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A Value and Its Default

Call it with the caller's value and the default, and call the component's own change callback beside the setter. Uncontrolled, the setter changes what the hook holds; controlled, it does nothing, and the value changes when the caller passes the new one. The counter below takes both kinds of caller.

```tsx
import { useState } from 'react';
import { Button, Buttons, useControlled } from '@allxsmith/bestax-bulma';

interface CounterProps {
  /** The count, when the caller holds it. */
  value?: number;
  /** The count to start from, when the component holds it. */
  defaultValue?: number;
  /** Called with the new count on each change. */
  onChange?: (value: number) => void;
}

export function Counter({ value, defaultValue = 0, onChange }: CounterProps) {
  const [count, setOwnCount] = useControlled(value, defaultValue);
  const change = (next: number) => {
    setOwnCount(next);
    onChange?.(next);
  };
  return (
    <Buttons hasAddons>
      <Button
        type="button"
        aria-label="One less"
        onClick={() => change(count - 1)}
      >
        −
      </Button>
      <Button type="button" isStatic>
        {count}
      </Button>
      <Button
        type="button"
        aria-label="One more"
        onClick={() => change(count + 1)}
      >
        +
      </Button>
    </Buttons>
  );
}

export function Page() {
  const [count, setCount] = useState(5);
  return (
    <>
      {/* Uncontrolled: it holds its own count, starting at 2. */}
      <Counter defaultValue={2} />
      {/* Controlled: the page holds the count. */}
      <Counter value={count} onChange={setCount} />
    </>
  );
}
```

### What Counts as Controlled

The caller controls the value whenever it isn't `undefined`, so `null` is a controlled value: a select whose caller passes `value={null}` shows nothing selected, and stays that way until the caller passes something else. Use `undefined` for "not passed". A caller that switches from one to the other mid-life switches the component too, from the value it held to the caller's, or back to what it held before; React warns about the same switch on a native input, so a component of yours can treat it as a mistake.

The value held here starts as `initial` and ignores a later one, as `useState` does.

---

## API

```ts
function useControlled<T>(
  controlled: T | undefined,
  initial: T
): readonly [value: T, setValue: (next: T) => void];
```

### Parameters

| Parameter    | Type             | Default | Description                                                                            |
| ------------ | ---------------- | ------- | -------------------------------------------------------------------------------------- |
| `controlled` | `T \| undefined` | —       | The caller's value, such as the `value` prop, or `undefined` for the hook to hold one. |
| `initial`    | `T`              | —       | The value the hook holds to begin with, such as the `defaultValue` prop.               |

### Returns

| Value      | Type                | Description                                                                                                                                       |
| ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`    | `T`                 | The caller's value when it passes one, else the value the hook holds.                                                                             |
| `setValue` | `(next: T) => void` | Sets the value the hook holds, and does nothing while the caller controls it. It reports nothing, so call the component's own callback beside it. |

The setter takes the next value. It's the same function from render to render while the value stays controlled, or stays uncontrolled, so it can go in a dependency array. A value that is itself a function is called the way `useState` calls one, as an initializer and as an updater, so hold a function in an object.

---

## Related Components

- [`CodeBlock`](../components/codeblock.md): Takes `open` and `wrap` controlled or uncontrolled through this hook.
- [`useMergedRef`](./usemergedref.md): The other half of a component of your own, handing its element to your ref and the caller's.

---

## Additional Resources

- [React: Controlled and uncontrolled components](https://react.dev/learn/sharing-state-between-components#controlled-and-uncontrolled-components)
