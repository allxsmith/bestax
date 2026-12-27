---
title: focusControl
sidebar_label: focusControl
description: focusControl moves focus to a form control through its ref, whatever element the ref holds, such as the first field with an error after a failed submit.
keywords:
  - focusControl
  - focus
  - form validation
  - first invalid field
  - ref
  - react-hook-form
---

# focusControl

## Overview

`focusControl` moves focus to a form control through its ref, whatever element the ref holds, such as the first field with an error after a failed submit.

Most controls forward their ref to the element that takes focus, so `ref.current.focus()` works. A few hand the ref an element around the parts that do, and calling `focus()` on it does nothing: a [`Combobox`](../form/combobox.md) given `data`, [`Calendar`](../form/datetime/calendar.md) and [`ColorPicker`](../form/colorpicker.md). The element around a group of choices, a [`Checkboxes`](../form/checkboxes.md) or a [`Radios`](../form/radios.md), is the same shape. `focusControl` takes any of them, so the code that focuses a field doesn't need to know which control it holds. It's what a form library's "focus the first error" needs from a control.

---

## Import

```tsx
import { focusControl } from '@allxsmith/bestax-bulma';
```

---

## Usage

### The First Field With an Error

Keep a ref for each field, and on a failed submit hand the first one with an error to `focusControl`. Submit the form below empty: focus goes to the name. Fill it in and submit again, and focus goes to the plan's text input, though the `Combobox`'s ref holds the `<div>` around it.

```tsx live
function SignupForm() {
  const nameRef = React.useRef<HTMLInputElement>(null);
  const planRef = React.useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [plan, setPlan] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!name) focusControl(nameRef.current);
    else if (!plan) focusControl(planRef.current);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Input
        ref={nameRef}
        label="Name"
        value={name}
        onChange={event => setName(event.target.value)}
        color={submitted && !name ? 'danger' : undefined}
        message={submitted && !name ? 'Enter your name' : undefined}
        messageColor="danger"
      />
      <Combobox
        ref={planRef}
        label="Plan"
        value={plan}
        onChange={setPlan}
        data={['Free', 'Team', 'Company']}
        message={submitted && !plan ? 'Pick a plan' : undefined}
        messageColor="danger"
      />
      <Button type="submit" color="primary">
        Sign up
      </Button>
    </form>
  );
}
```

### With a Form Library

A form library that focuses a field calls `focus()` on what you register as its ref. Give it an object whose `focus` goes through `focusControl`, and every control works the same way. With React Hook Form's `Controller`:

```tsx
<Controller
  name="accent"
  control={control}
  render={({ field }) => (
    <ColorPicker
      ref={element => field.ref({ focus: () => focusControl(element) })}
      value={field.value}
      onChange={field.onChange}
      aria-label="Accent color"
    />
  )}
/>
```

### Where Focus Goes

- An element that takes focus itself gets it: an `<input>`, a `<select>`, a button, or anything with a `tabIndex`.
- Otherwise focus goes to the first tab stop inside the element, which is where Tab lands coming into the control. That's the text input of a `Combobox`, the first enabled box of a `Checkboxes`, and the first control in a `Calendar` or a `ColorPicker`.
- A radio group is one tab stop: its checked radio, or its first enabled one when none is checked.
- A disabled, hidden or inert part is passed over, as Tab passes it.
- Focus that's already on the element or inside it stays where it is, so submitting from a part of the control doesn't send the user back to its start.

It returns `true` when focus is on the control: something took it, or had it already. It returns `false`, and leaves focus where it was, when the element is `null` (an unmounted control's ref) or nothing in it can take focus, as in a disabled control. An element marked `aria-disabled="true"`, as a disabled [`Rate`](../form/rate.md) is, counts as disabled.

An `inline` [`DateInput`](../form/datetime/dateinput.md), [`TimeInput`](../form/datetime/timeinput.md), [`DateTimeInput`](../form/datetime/datetimeinput.md), [`DateRangeInput`](../form/datetime/daterangeinput.md), [`TimeRangeInput`](../form/datetime/timerangeinput.md), [`DateTimeRangeInput`](../form/datetime/datetimerangeinput.md) or [`MultiDateInput`](../form/datetime/multidateinput.md) has no input for its ref, so the ref stays `null`. `focusControl` takes any element, so wrap an inline picker in an element of your own and pass that.

---

## API

```ts
function focusControl(element: HTMLElement | null | undefined): boolean;
```

### Parameters

| Parameter | Type                               | Default | Description                                                                                              |
| --------- | ---------------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `element` | `HTMLElement \| null \| undefined` | —       | The element a control's ref holds, or any element around the control. `null` and `undefined` do nothing. |

It returns whether focus is now on the control.

---

## Accessibility

- Moving focus to the first field with an error is what lets a keyboard or screen reader user find it after a failed submit. Tie the error's text to the control as well, which the control's own `message` prop does, so it's read when focus arrives.
- Focus lands where Tab would, so a radio group is entered at its checked radio and a composite control at its first part, and the arrow keys work from there as they do after a Tab.

---

## Related Components

- [`useMergedRef`](./usemergedref.md): One ref for an element that your code and a caller both need.
- [`useFocusTrap`](./usefocustrap.md): Keeps Tab inside a container, and finds tab stops the same way.
- [`Field`](../form/field.md): The label around a control. The control's own `message` shows its error.

---

## Additional Resources

- [W3C: Technique G139, a mechanism to jump to errors](https://www.w3.org/WAI/WCAG22/Techniques/general/G139)
- [React Hook Form: Controller](https://react-hook-form.com/docs/usecontroller/controller)
