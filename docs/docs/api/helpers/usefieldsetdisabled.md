---
title: useFieldsetDisabled
sidebar_label: useFieldsetDisabled
description: useFieldsetDisabled works out a control's disabled state from its own disabled prop and a disabled Fieldset around it, so a component of your own follows a disabled Fieldset as the library's inputs do.
keywords:
  - useFieldsetDisabled
  - Fieldset
  - disabled
  - fieldset disabled
  - custom input
---

# useFieldsetDisabled

## Overview

`useFieldsetDisabled` works out a control's `disabled`: its own `disabled` prop when the caller set one, otherwise whether a disabled `Fieldset` holds it.

A disabled [`Fieldset`](../form/fieldset.md) renders a `<fieldset disabled>`, and the browser disables the native controls inside it on its own. It doesn't reach a widget that isn't a form control, such as `Rate`'s stars, or a disabled look drawn with a class, or the parts a disabled control stops showing, such as a remove button. The library's own inputs read this hook for those, `TextArea`, `Rate`, `Dropzone` and the pickers among them, so a component of yours that takes `disabled` and reads it follows a disabled `Fieldset` the way they do.

---

## Import

```tsx
import { useFieldsetDisabled } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A Component That Follows a Disabled Fieldset

Call it with the component's own `disabled` prop and use what it returns wherever the component reads `disabled`. The topic tags below hide their remove buttons while disabled. The browser would disable those buttons inside a disabled fieldset anyway, but they'd still show, looking like they do something. Uncheck "Edit topics" and the tags lose them.

```tsx
import { useState } from 'react';
import {
  Checkbox,
  Delete,
  Fieldset,
  Tag,
  Tags,
  useFieldsetDisabled,
} from '@allxsmith/bestax-bulma';

interface TopicTagsProps {
  /** The topics, one tag each. */
  topics: string[];
  /** Called with a topic when its remove button is pressed. */
  onRemove: (topic: string) => void;
  /** Hides the remove buttons. A disabled `Fieldset` around the tags does too. */
  disabled?: boolean;
}

export function TopicTags({
  topics,
  onRemove,
  disabled: disabledProp,
}: TopicTagsProps) {
  const disabled = useFieldsetDisabled(disabledProp);
  return (
    <Tags>
      {topics.map(topic => (
        <Tag key={topic} color="primary">
          {topic}
          {disabled ? null : (
            <Delete
              ariaLabel={`Remove ${topic}`}
              onClick={() => onRemove(topic)}
            />
          )}
        </Tag>
      ))}
    </Tags>
  );
}

export function TopicsSection() {
  const [topics, setTopics] = useState(['React', 'Bulma', 'Sass']);
  const [editing, setEditing] = useState(false);
  return (
    <Fieldset
      disabled={!editing}
      legend={
        <Checkbox
          checked={editing}
          onChange={event => setEditing(event.target.checked)}
        >
          Edit topics
        </Checkbox>
      }
    >
      <TopicTags
        topics={topics}
        onRemove={topic => setTopics(all => all.filter(t => t !== topic))}
      />
    </Fieldset>
  );
}
```

### What Wins

The component's own prop wins whenever it isn't `undefined`, `false` included, so `disabled={false}` keeps the hook's answer `false` inside a disabled Fieldset. The browser still disables any native control in it, whatever the prop says, so that suits a widget with no native control of its own. Left `undefined`, the hook is `true` inside a disabled Fieldset, its `message` and a Fieldset inside a disabled one included, and `false` anywhere else. So take `disabled` without a default of your own, or a default of `false` would win over the Fieldset.

### In a Fieldset's Legend

The browser leaves the controls in a fieldset's first legend enabled, so a `Checkbox` there can turn the section on, as the example above does. The hook matches it: what you put in a Fieldset's `legend` reads the state from outside that Fieldset, so it's enabled unless a disabled Fieldset holds that one too.

### A Plain `<fieldset>`

It reads only bestax's `Fieldset`. A plain `<fieldset disabled>` tells it nothing, so wrap a section in `Fieldset`, or pass `disabled`, for the whole disabled look. A control with a native form element of its own, such as a textarea, can ask that element when an event arrives, with `element.matches(':disabled')`, which matches only a form element.

---

## API

```ts
function useFieldsetDisabled(disabled: boolean | undefined): boolean;
```

### Parameters

| Parameter  | Type                   | Default | Description                                                                       |
| ---------- | ---------------------- | ------- | --------------------------------------------------------------------------------- |
| `disabled` | `boolean \| undefined` | —       | The control's own `disabled` prop, or `undefined` when the caller didn't set one. |

### Returns

`true` while the control is disabled: the prop when it's set, otherwise whether a disabled `Fieldset` holds the control.

---

## Accessibility

- A disabled native control leaves the tab order and the form's data on its own. A widget that isn't a form control doesn't, so while the hook says it's disabled, take it out of the tab order, set `aria-disabled`, and ignore its input, as `Rate` does with its stars.
- Hiding a part, such as a remove button, takes it away from a screen reader too, which suits a part that does nothing while disabled.

---

## Related Components

- [`Fieldset`](../form/fieldset.md): Groups a section of a form, and switches it off as a whole with `disabled`.
- [`Rate`](../form/rate.md): One of the library's inputs that reads this hook, for stars the browser doesn't disable.
- [`useControlled`](./usecontrolled.md): Holds a component's state when the caller doesn't, for the rest of a component of your own.

---

## Additional Resources

- [HTML: the fieldset element](https://html.spec.whatwg.org/multipage/form-elements.html#the-fieldset-element)
- [MDN: `<fieldset>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/fieldset)
- [MDN: aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-disabled)
