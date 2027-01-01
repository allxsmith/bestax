---
title: Autocomplete
sidebar_label: Autocomplete
description: The `Autocomplete` component provides an input field with dropdown suggestions that filter based on user input.
---

# Autocomplete

## Overview

<!-- bestax:generated overview -->

The `Autocomplete` component provides an input field with dropdown suggestions that filter based on user input.

<!-- /bestax:generated overview -->

It supports both string arrays and object data, keyboard navigation, and custom templates.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Autocomplete } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Autocomplete

Simple autocomplete with string array. `onSelect` is typed for either kind of `data`, as `string | AutocompleteItem | null`, so narrow the item to the kind you passed before storing it.

```tsx live
function example() {
  const [selected, setSelected] = useState<string | null>(null);
  const fruits = [
    'Apple',
    'Banana',
    'Cherry',
    'Date',
    'Elderberry',
    'Fig',
    'Grape',
  ];

  return (
    <Block>
      <Autocomplete
        label="Fruit"
        data={fruits}
        placeholder="Search fruit..."
        onSelect={item => setSelected(typeof item === 'string' ? item : null)}
      />
      {selected && <Paragraph mt="2">Selected: {selected}</Paragraph>}
    </Block>
  );
}
```

---

### Open on Focus

Dropdown opens immediately when input is focused.

```tsx live
function example() {
  const countries = [
    'United States',
    'United Kingdom',
    'Canada',
    'Australia',
    'Germany',
    'France',
  ];

  return (
    <Autocomplete
      label="Country"
      data={countries}
      placeholder="Select a country..."
      openOnFocus
    />
  );
}
```

---

### Starting Text

`defaultValue` sets the text the input starts with, and the Autocomplete keeps it from there. Use `value` with `onInput` when you hold the text yourself.

```tsx live
function example() {
  return (
    <Autocomplete
      label="Fruit"
      data={['Apple', 'Banana', 'Cherry']}
      defaultValue="Banana"
      placeholder="Search fruit..."
      clearable
    />
  );
}
```

`onChange` isn't the Autocomplete's own callback. It's React's `change` event for the input bubbling to the wrapper, so it fires on each keystroke and hands you an event, and it's silent when an option is picked or Clear is pressed. `onInput` reports every change, with the text.

---

### With Clear Button

Autocomplete with clearable input. The clear button shows while the input holds a value and hides while it is disabled. It also gives way to a loading spinner, which sits at the same right edge: the Autocomplete's own `loading` one, or the `isLoading` spinner of a `Control` around it.

```tsx live
function example() {
  const options = ['Option 1', 'Option 2', 'Option 3', 'Option 4'];

  return (
    <Autocomplete
      data={options}
      label="Option"
      placeholder="Search options..."
      clearable
    />
  );
}
```

---

### Clear Button in Another Language

The clear button shows only an icon, so a screen reader and speech input go by its name, "Clear".
In another language, `labels.clear` names it in the page's language.

```tsx live
function example() {
  const [value, setValue] = useState('Pomme');

  return (
    <Autocomplete
      label="Fruit"
      data={['Pomme', 'Poire', 'Prune']}
      placeholder="Chercher un fruit"
      value={value}
      onInput={setValue}
      clearable
      labels={{ clear: 'Effacer' }}
    />
  );
}
```

---

### Color and Size Variants

Autocomplete with different colors and sizes.

```tsx live
<Block display="flex" flexDirection="column">
  <Autocomplete
    label="Primary Small"
    data={['Apple', 'Banana', 'Cherry']}
    placeholder="Primary small"
    color="primary"
    size="small"
  />
  <Autocomplete
    label="Info Normal"
    data={['Apple', 'Banana', 'Cherry']}
    placeholder="Info normal"
    color="info"
  />
  <Autocomplete
    label="Success Medium"
    data={['Apple', 'Banana', 'Cherry']}
    placeholder="Success medium"
    color="success"
    size="medium"
  />
  <Autocomplete
    label="Danger Large"
    data={['Apple', 'Banana', 'Cherry']}
    placeholder="Danger large"
    color="danger"
    size="large"
  />
</Block>
```

---

### With Object Data

Autocomplete with object items. `onSelect` passes back the item you picked, so looking it up in your own array by its `value` gives it back with your fields typed.

```tsx live
function example() {
  const users = [
    { value: '1', label: 'John Doe', email: 'john@example.com' },
    { value: '2', label: 'Jane Smith', email: 'jane@example.com' },
    { value: '3', label: 'Bob Johnson', email: 'bob@example.com' },
  ];
  const [selected, setSelected] = useState<(typeof users)[number] | null>(null);

  return (
    <Block>
      <Autocomplete
        label="User"
        data={users}
        field="label"
        placeholder="Search users..."
        openOnFocus
        onSelect={item =>
          setSelected(
            users.find(
              u => u.value === (typeof item === 'string' ? item : item?.value)
            ) ?? null
          )
        }
      />
      {selected && (
        <Paragraph mt="2">
          Selected: {selected.label} ({selected.email})
        </Paragraph>
      )}
    </Block>
  );
}
```

---

### Custom Item Template

Autocomplete with custom item rendering. `itemTemplate` receives each item the same way, so the template looks it up by `value` too.

```tsx live
function example() {
  const users = [
    { value: '1', label: 'John Doe', role: 'Admin' },
    { value: '2', label: 'Jane Smith', role: 'Editor' },
    { value: '3', label: 'Bob Johnson', role: 'Viewer' },
  ];

  return (
    <Autocomplete
      label="User"
      data={users}
      field="label"
      placeholder="Search users..."
      openOnFocus
      itemTemplate={item => {
        const user = users.find(
          u => u.value === (typeof item === 'string' ? item : item.value)
        );
        return (
          <Block display="flex" justifyContent="space-between">
            <Span>{user?.label}</Span>
            <Tag color="info" isLight>
              {user?.role}
            </Tag>
          </Block>
        );
      }}
    />
  );
}
```

---

### With Empty State

Custom content when no results match. Screen reader users hear it too, once their typing runs the matches out, so keep it to a static message (see [Accessibility](#accessibility)).

```tsx live
function example() {
  const options = ['Apple', 'Banana', 'Cherry'];

  return (
    <Autocomplete
      label="Fruit"
      data={options}
      placeholder="Try searching 'xyz'..."
      empty={
        <Paragraph textColor="grey">
          <Icon name="search" variant="solid" mr="2" aria-hidden="true" />
          No results found
        </Paragraph>
      }
    />
  );
}
```

---

### Loading State

Autocomplete showing loading indicator.

```tsx live
<Autocomplete data={[]} label="Fruit" placeholder="Loading..." loading />
```

---

### Keep First Highlighted

First option stays highlighted while typing.

```tsx live
function example() {
  const fruits = [
    'Apple',
    'Apricot',
    'Avocado',
    'Banana',
    'Blackberry',
    'Blueberry',
  ];

  return (
    <Autocomplete
      data={fruits}
      label="Fruit"
      placeholder="Type to filter..."
      keepFirst
    />
  );
}
```

---

### Context-Aware Rendering

The `Autocomplete` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in a Field), or inside a `Field` (it skips rendering its own).

:::note
Autocomplete does not use ControlContext, so the "With Field and Control Wrappers" example below uses Field wrapping only. The Control wrapper is shown for layout consistency. The only thing it changes inside the Autocomplete is the clear button, which gives way to that Control's `isLoading` spinner (see [With Clear Button](#with-clear-button)).
:::

#### Default (with label)

The simplest usage — the component automatically renders its own Field wrapper.

```tsx live
<Autocomplete
  label="Fruit"
  data={['Apple', 'Banana', 'Cherry']}
  placeholder="Search fruit..."
/>
```

---

#### With Field Wrapper

When you need manual control over the Field layout (e.g., horizontal forms), wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own.

A labeled `Field` that holds the Autocomplete directly names its input and its open list with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Autocomplete in an inner one, which starts its own scope, so these examples wire the label by hand. An `htmlFor` in `labelProps` and a matching `id` on the Autocomplete name the input, and an `id` in `labelProps` gives the open list the label to take its name from. Without that `id` the list keeps its fallback name, "Suggestions", or `labels.suggestions`.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Fruit"
      labelProps={{ htmlFor: 'fruit-field', id: 'fruit-field-label' }}
    >
      <Field.Body>
        <Field>
          <Autocomplete
            id="fruit-field"
            data={['Apple', 'Banana', 'Cherry']}
            placeholder="Search fruit..."
          />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition with icons, wrap in both Field and Control. Autocomplete does not consume ControlContext, but the Field wrapper is still detected and its own Field is skipped.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Fruit"
      labelProps={{
        htmlFor: 'fruit-field-control',
        id: 'fruit-field-control-label',
      }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="search">
            <Autocomplete
              id="fruit-field-control"
              data={['Apple', 'Banana', 'Cherry']}
              placeholder="Search fruit..."
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the text in the field, validates it with a schema, and shows the field's error as the input's `color` and `message`.

Anything can be typed into an autocomplete, so a field that has to be one of the suggestions
needs the schema to say so. Type a city that isn't in the list and save.

```tsx live
import { z } from 'zod';

function Delivery() {
  const cities = ['Bergen', 'Oslo', 'Stavanger', 'Trondheim'];
  const schema = z.object({
    city: z.string().refine(city => cities.includes(city), {
      message: 'Pick a city from the list',
    }),
  });
  const form = useForm({ schema, defaultValues: { city: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Delivery"
      onSubmit={values => setSaved(values.city)}
    >
      <Autocomplete
        bind={form.field('city')}
        label="City"
        data={cities}
        openOnFocus
        clearable
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Delivering to ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Free Text With Suggestions

Leave the list out of the schema and the suggestions are only help: the form takes whatever is
typed.

```tsx live
import { z } from 'zod';

function Role() {
  const schema = z.object({ role: z.string().min(2, 'Enter your role') });
  const form = useForm({ schema, defaultValues: { role: '' } });

  return (
    <Form form={form} aria-label="Role" onSubmit={() => {}}>
      <Autocomplete
        bind={form.field('role')}
        label="Role"
        message="Pick one or type your own"
        data={['Designer', 'Developer', 'Product manager', 'Writer']}
        openOnFocus
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

#### Keeping an Id Beside the Text

With object data, the field still holds the text that shows. `onSelect` is `Autocomplete`'s own
and still fires with the picked item, or `null` on Clear, so set a second field from it.

```tsx live
import { z } from 'zod';

function Assignee() {
  const people = [
    { value: 'u1', label: 'Ada Lovelace' },
    { value: 'u2', label: 'Grace Hopper' },
    { value: 'u3', label: 'Katherine Johnson' },
  ];
  const schema = z
    .object({ assignee: z.string(), assigneeId: z.string() })
    .refine(values => values.assigneeId !== '', {
      message: 'Pick someone from the list',
      path: ['assignee'],
    });
  const form = useForm({
    schema,
    defaultValues: { assignee: '', assigneeId: '' },
  });
  const id = form.watch('assigneeId');

  return (
    <Form form={form} aria-label="Assign" onSubmit={() => {}}>
      <Autocomplete
        bind={form.field('assignee')}
        label="Assignee"
        data={people}
        clearable
        onInput={() => form.setValue('assigneeId', '')}
        onSelect={item =>
          form.setValue(
            'assigneeId',
            item && typeof item !== 'string' ? item.value : ''
          )
        }
      />
      <Paragraph role="status">{id ? `Id ${id}` : 'Nobody picked'}</Paragraph>
      <FormSubmit>Assign</FormSubmit>
    </Form>
  );
}
```

Your `onInput` runs before the form's, on typing, a pick and Clear, and `onSelect` runs after it
on a pick, which is why the id set there survives. For a field whose value is the id itself, bind
a [`Combobox`](./combobox.md) instead.

#### What `onChange` and `defaultValue` Mean Here

- **`onChange`** is what it is on `Autocomplete`: the DOM `change` event bubbling up to the
  wrapper, which doesn't fire on a pick or on Clear. The form doesn't listen to it. `onInput` is
  the one that reports the text.
- **`defaultValue`** is the form's default for the field, in the second argument of `form.field`. Prefer
  `defaultValues` on `useForm`.

---

## Keyboard Navigation

| Key         | Action                                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `↓`         | Open dropdown on its first enabled option / Move down                                                                                   |
| `Alt` + `↓` | Open dropdown with nothing highlighted                                                                                                  |
| `↑`         | Open dropdown on its last enabled option / Move up                                                                                      |
| `Enter`     | Select highlighted item. With nothing highlighted, close the list and let the form around the field submit, as a native text input does |
| `Tab`       | Select the highlighted item if the list is open, then move focus                                                                        |
| `Escape`    | Close dropdown                                                                                                                          |

The arrows reach disabled options too, so a screen reader user finds them, but Enter doesn't select one: it closes the list, as it does with nothing highlighted. With `keepFirst`, the dropdown opens on its first option whichever key opens it. While an input method editor (IME) is composing text, the keys are left to it, so Enter confirms the composition rather than selecting an option.

---

## Form Submission

`Autocomplete` is an HTML form element. Pass a `name` prop and the typed/selected text is forwarded to the inner `<input>` so the value submits with the surrounding form, exactly like a native text input.

Enter in the field submits the form, as it does in a native text input, unless the list is open on a highlighted option it can pick, which Enter picks instead. With `keepFirst`, the first option is highlighted whenever the list opens, so Enter picks rather than submits while it's open, unless that option is disabled.

| Prop       | Description                                                  |
| ---------- | ------------------------------------------------------------ |
| `name`     | Form field name. Forwarded to the inner `<input>`.           |
| `form`     | Optional id of the form the input belongs to.                |
| `required` | Marks the field as required for native HTML form validation. |

```tsx live
function AutocompleteFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Autocomplete
        label="City"
        name="city"
        data={['New York', 'London', 'Paris', 'Tokyo', 'Sydney']}
        placeholder="Search a city…"
      />
      <div style={{ marginTop: '1rem' }}>
        <button type="submit" className="button is-primary">
          Submit
        </button>
      </div>
      {submitted && <pre style={{ marginTop: '1rem' }}>{submitted}</pre>}
    </form>
  );
}
```

---

## Accessibility

- The `label` prop is automatically associated with the inner text input (`htmlFor` plus a generated `id`, or your own `id` if you pass one), so clicking the label focuses the input and assistive technology announces it. Inside a labeled `Field`, that `Field`'s label names the input instead when it points at it: a `Field` that is not `grouped` or `hasAddons` points it there on its own when the Autocomplete has no `id` and no inner `Field` sits between them, and a label you wire by hand with `labelProps.htmlFor` points at the input with that `id`.
- A user-supplied `id` is applied to the inner input (the labellable control), not the wrapper div.
- Uses `role="combobox"` with `aria-expanded`, which is true only while the list is on screen. When nothing matches, the dropdown shows the `empty` content but no list, so it stays false
- Has `aria-haspopup="listbox"` and `aria-autocomplete="list"`, and, while the list is on screen, `aria-controls` pointing at it
- Focus stays in the input, which points `aria-activedescendant` at the highlighted option as the arrow keys move it. Clicking an option leaves focus in the input too, with the picked value in it
- The list is a `role="listbox"` named through `aria-labelledby` by the label that names the input, when that label has an id: the `label` prop's label always has one, and so does a `Field`'s label that the `Field` wires itself. A `Field` label you wire by hand with `labelProps.htmlFor`, which is how a horizontal form names an Autocomplete in an inner `Field`, needs an `id` in its `labelProps` as well. Otherwise the list falls back to `aria-label="Suggestions"`, or `labels.suggestions` in your language
- The list holds only the options. The `header`, `footer` and `empty` content sit beside it in the dropdown, so a screen reader doesn't count them as options
- When the user's typing leaves nothing that matches, the `empty` text is announced through a polite `role="status"` region. That region is in the page from the start, so it's there before the message arrives. It's said once each time the matches run out, not again on every keystroke while they stay out, and the next search that comes up empty is announced too: after matches come back, after the field is emptied, or after the list closes and the user types again
- While `loading` is on, or a `Control` with `isLoading` around the Autocomplete, the announcement waits, so the `empty` text that shows while results are on their way isn't read out. It's said once loading ends with nothing matching, for each search that comes back empty. Pass `loading` while you fetch results, as the async story in Storybook does
- Focusing the field, opening the list with `openOnFocus` or `↓`, or emptying the field announces nothing. Without `empty`, nothing is announced at all, since there's no built-in message to say
- `empty` is a message, so keep it to text. `Tab` closes the list, so a keyboard user can't reach a link or a button in it
- Keep that message static, like "No results found". Its text is read when the matches first run out and isn't read again while they stay out, so a message that names the query, like "No results for xyz", is only heard for the query that ran them out
- Dropdown items use `role="option"`, and the highlighted one is `aria-selected` unless it's disabled
- In forced colors (Windows' contrast themes), which take away the dropdown's shadow and the highlighted option's fill, the open dropdown is drawn with an edge, whether it shows options or the `empty` content, and the highlighted option with an outline in the system's highlight color
- Disabled items have `aria-disabled`. In forced colors (Windows' contrast themes), a disabled item draws in the system's color for disabled text, at full strength rather than faded, under the pointer too
- The `clearable` clear button is a native button named "Clear", or `labels.clear`: `Tab` from the input reaches it, and `Enter` or `Space` clears the input and puts focus back in it
- Full keyboard navigation support
- The `message` describes the input through `aria-describedby`, so a screen reader reads it when the input takes focus.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins.
- `aria-invalid` and `aria-errormessage` go on the input, while the other attributes you pass go on the wrapper, so a screen reader hears the input is invalid when it takes focus.

---

## Related Components

- [Combobox](./combobox.md) - For a value from a list: a server search whose results aren't filtered again, a searchable select that keeps its value, several values or grouped options
- [Taginput](./taginput.md) - For multiple tag selection with autocomplete
- [Select](./select.md) - For simple dropdown selection
- [Input](./input.md) - For basic text input

---

## Additional Resources

- [Storybook: Autocomplete Stories](https://bestax.io/storybook/?path=/story/form-autocomplete)

:::tip Pro Tip
Use `keepFirst` combined with `Enter` to quickly select the first matching result without using the mouse.
:::

---

## Props

<!-- bestax:generated props -->

| Prop                     | Type                                                                            | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                  | `React.ReactNode`                                                               | —         | Field label, associated with the text input via `htmlFor`: through your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose label names the input instead when it points at it. The `Field` points its label there itself when the Autocomplete has no `id` and no inner `Field` sits between them (and the `Field` is not `grouped` or `hasAddons`); a label you wire by hand with `labelProps.htmlFor` points at the input with that `id`. The label naming the input also names the open suggestion list, through `aria-labelledby`, when it has an id: this label always does, and an outer `Field`'s does unless you wired it by hand without an `id` in its `labelProps`. Otherwise the list is named "Suggestions", or `labels.suggestions`.                                                                                                                                                       |
| `labelProps`             | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —         | Props for the label element. An explicit `htmlFor` here overrides the automatic association (the input then gets no generated id). While the label names the input, the suggestion list's `aria-labelledby` points at it, through an `id` here when you give one and a generated one otherwise.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `id`                     | `React.HTMLAttributes<HTMLElement>['id']`                                       | —         | Applied to the inner text input (the labellable control), not the wrapper div.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `data`                   | `AutocompleteItem[]` \| `string[]`                                              | `[]`      | **Required.** The options data to display. The list shows the options that contain what's typed, ignoring case, and inside a `LocaleProvider` with a `locale`, ignoring accents too where that language does, so "cafe" finds "Café".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `value`                  | `string`                                                                        | —         | The current input value (controlled).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `defaultValue`           | `string` \| `number` \| `readonly string[]`                                     | —         | The text the input starts with when it isn't controlled. A number or an array is turned into text the way an `<input>` does it. `value` wins when both are given. A reset of the control's form puts the text back to this, and calls `onInput` with it when that changes the text, and not `onSelect`. A `value` you hold is left as it is, and neither is called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `selected`               | `AutocompleteItem` \| `string` \| `null`                                        | —         | **Deprecated.** Nothing reads it, and `onSelect` is what reports a pick. It will be removed in the next major version. Does nothing: Autocomplete doesn't read it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `placeholder`            | `string`                                                                        | —         | Placeholder text for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `field`                  | `string`                                                                        | `'label'` | Object property to use as the display field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `clearable`              | `boolean`                                                                       | `false`   | Whether to show a clear button while the input holds a value. It hides while the input is disabled, and gives way to a loading spinner at the same right edge: the one `loading` draws, or that of a `Control` with `isLoading` around the Autocomplete. It's named "Clear", or `labels.clear`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `labels`                 | `{ clear?: string; suggestions?: string }`                                      | —         | The accessible names it gives its parts, in your app's language. A `LocaleProvider` doesn't change them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `openOnFocus`            | `boolean`                                                                       | `false`   | Open dropdown when input is focused.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `keepFirst`              | `boolean`                                                                       | `false`   | Keep the first option highlighted whenever the list opens, Up Arrow and Alt+Down Arrow included, and whenever the text in the field changes. While the list is open on a highlighted option that isn't disabled, Enter picks it rather than submitting a form around the field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `keepOpen`               | `boolean`                                                                       | `false`   | Keep dropdown open after selection.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `selectOnClickOutside`   | `boolean`                                                                       | `false`   | Select highlighted item on click outside.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `maxHeight`              | `number`                                                                        | `200`     | Maximum dropdown height in pixels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `dropdown`               | `boolean`                                                                       | `false`   | **Deprecated.** It will be removed in the next major version, with nothing in its place. Does nothing: Autocomplete doesn't read it, and always shows its suggestions in a dropdown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `loading`                | `boolean`                                                                       | `false`   | Show a loading spinner in the input. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `disabled`               | `boolean`                                                                       | `false`   | Whether the input is disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `checkInfiniteScroll`    | `boolean`                                                                       | `false`   | Enables infinite scroll detection in the dropdown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `infiniteScrollDistance` | `number`                                                                        | `50`      | Distance in pixels from the bottom to trigger `onInfiniteScroll`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `color`                  | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —         | Input color variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `size`                   | `'small'` \| `'medium'` \| `'large'`                                            | —         | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `name`                   | `string`                                                                        | —         | Form field name. Forwarded to the inner `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `form`                   | `string`                                                                        | —         | Optional id of the form the input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `required`               | `boolean`                                                                       | `false`   | Marks the field as required for native HTML form validation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onInput`                | `(value: string) => void`                                                       | —         | Callback when input value changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onSelect`               | `(item: AutocompleteItem \| string \| null) => void`                            | —         | Callback when item is selected.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onActiveChange`         | `(active: boolean) => void`                                                     | —         | Callback when dropdown active state changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onInfiniteScroll`       | `() => void`                                                                    | —         | Callback when scrolled to bottom (infinite scroll).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `itemTemplate`           | `(item: AutocompleteItem \| string) => React.ReactNode`                         | —         | Custom render for items.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `header`                 | `React.ReactNode`                                                               | —         | Custom header at the top of the dropdown. It sits above the list of options rather than in it, so assistive technology doesn't count it as one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `footer`                 | `React.ReactNode`                                                               | —         | Custom footer at the bottom of the dropdown. It sits below the list of options rather than in it, so assistive technology doesn't count it as one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `empty`                  | `React.ReactNode`                                                               | —         | A message the dropdown shows in place of the options when nothing matches. Keep it to text: `Tab` closes the list, so a keyboard user can't reach a link or button in it. It sits beside the list of options rather than in it, so the input's `aria-expanded` stays false while it shows. When the user's typing leaves nothing that matches, a polite status region announces its text: once each time the matches run out. The text is read when they first run out, and isn't read again as it changes while they stay out, so a message that names the query is heard for that first query only. Keep it static. Opening the list without typing, or emptying the field, announces nothing. While `loading`, or a `Control` with `isLoading` around the Autocomplete, is on, it waits, and it's announced once loading ends with nothing matching. Without `empty`, the dropdown closes when nothing matches and nothing is announced. |
| `bind`                   | `FieldBinding<string \| null \| undefined>`                                     | —         | Ties the text to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the text in the input, typed or picked, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `labelSize`              | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —         | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `horizontal`             | `boolean`                                                                       | `false`   | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `message`                | `React.ReactNode`                                                               | —         | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `messageColor`           | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —         | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `fieldClassName`         | `string`                                                                        | —         | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `className`              | `string`                                                                        | —         | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ref`                    | `React.Ref<HTMLInputElement>`                                                   | —         | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onFocus`                | `React.FocusEventHandler<HTMLDivElement>`                                       | —         | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its clear button and the list.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onBlur`                 | `React.FocusEventHandler<HTMLDivElement>`                                       | —         | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its clear button and the list.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `onChange`               | `React.FormEventHandler<HTMLDivElement>`                                        | —         | React's `change` event for the input as it bubbles to the wrapper `<div>`, so it fires on each keystroke, on typing only, and hands you the event. It's silent when an option is picked or Clear is pressed. Use `onInput` to hear every change, with the text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`                    | All standard `<div>` attributes and Bulma helper props                          | —         | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

**Types:**

- `AutocompleteItem`: An item in the Autocomplete dropdown list. Its fields:
  - `value`: `string` — **Required.** The value used for filtering and selection.
  - `label`: `string` — Display label (optional).
  - `disabled`: `boolean` — Whether the item is disabled and unselectable.
- `FieldBinding`: What a control's `bind` takes: one field of a form. `form.field('email')` from `@allxsmith/bestax-forms` makes one, and so can any other holder of a form's values, such as a store of your own. `connect` returns an element that reads the field and calls `draw` with it. That element is where the field's state lives, so a change to one field renders its control and not the form around it. Its fields:
  - `connect`: `( draw: (field: FieldState<any>) => React.ReactElement, options: FieldBindingOptions ) => React.ReactElement` — **Required.** Returns an element that reads the field and calls `draw` with it.
  - `valueType`: `TValue` — Never set. It carries the type of what the field holds, for TypeScript.
- `FieldBindingOptions`: What a control tells the field it's bound to. Its fields:
  - `disabled`: `boolean` — The control's own `disabled`, for a form that leaves a disabled field out.
- `FieldState`: A field of a form, as whoever holds the form hands it to a control: what the field holds now, how to change it, and its error. It's written in the field's own terms, not in props, so a form library, or a store of your own, needs to know nothing about the control on the other end. The control turns it into its own props: which prop holds the value, what counts as empty, and how an error shows. Its fields:
  - `name`: `string` — **Required.** The field's name, which the control's `name` becomes.
  - `value`: `TValue` | `null` | `undefined` — **Required.** What the field holds. `undefined` and `null` show as the control's empty value.
  - `setValue`: `(value: TValue) => void` — **Required.** Called with the new value, not an event, each time the user changes it.
  - `onBlur`: `() => void` — Called when focus leaves the control as a whole.
  - `ref`: `React.Ref<any>` — Gets the element the control forwards its ref to. In some controls that's an element around the part that takes focus, so focus it with `focusControl`.
  - `disabled`: `boolean` — Disables the control. Left out, the control's own `disabled` stands.
  - `error`: `React.ReactNode` — The field's error, or nothing while it has none. The control turns red, is marked `aria-invalid`, and shows this as its `message` in place of the help text. `true` is an error with nothing to say: the control is marked, and its `message` stays the caller's. A group of checkboxes and an inline picker are never marked, since ARIA doesn't support that on them, so give those an error with words.

<!-- /bestax:generated props -->

### AutocompleteItem

| Prop       | Type      | Description                   |
| ---------- | --------- | ----------------------------- |
| `value`    | `string`  | **Required.** The item value. |
| `label`    | `string`  | Display label.                |
| `disabled` | `boolean` | Whether item is disabled.     |

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Autocomplete` registers these variables on its own `.autocomplete` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                                 | Sass Variable                         | Default                        |
| -------------------------------------------- | ------------------------------------- | ------------------------------ |
| `--bulma-autocomplete-dropdown-z-index`      | `$autocomplete-dropdown-z-index`      | `20`                           |
| `--bulma-autocomplete-dropdown-offset`       | `$autocomplete-dropdown-offset`       | `4px`                          |
| `--bulma-autocomplete-dropdown-background`   | `$autocomplete-dropdown-background`   | `var(--bulma-scheme-main)`     |
| `--bulma-autocomplete-dropdown-radius`       | `$autocomplete-dropdown-radius`       | `var(--bulma-radius)`          |
| `--bulma-autocomplete-dropdown-shadow`       | `$autocomplete-dropdown-shadow`       | `var(--bulma-shadow)`          |
| `--bulma-autocomplete-dropdown-padding-y`    | `$autocomplete-dropdown-padding-y`    | `0.5rem`                       |
| `--bulma-autocomplete-item-padding`          | `$autocomplete-item-padding`          | `0.375rem 1rem`                |
| `--bulma-autocomplete-item-color`            | `$autocomplete-item-color`            | `var(--bulma-text)`            |
| `--bulma-autocomplete-item-hover-background` | `$autocomplete-item-hover-background` | `hsla(0, 0%, 50%, 0.13)`       |
| `--bulma-autocomplete-item-hover-color`      | `$autocomplete-item-hover-color`      | `var(--bulma-text-strong)`     |
| `--bulma-autocomplete-item-disabled-color`   | `$autocomplete-item-disabled-color`   | `var(--bulma-text-weak)`       |
| `--bulma-autocomplete-item-disabled-opacity` | `$autocomplete-item-disabled-opacity` | `0.5`                          |
| `--bulma-autocomplete-header-footer-padding` | `$autocomplete-header-footer-padding` | `0.5rem 1rem`                  |
| `--bulma-autocomplete-header-footer-color`   | `$autocomplete-header-footer-color`   | `var(--bulma-text-weak)`       |
| `--bulma-autocomplete-header-footer-size`    | `$autocomplete-header-footer-size`    | `var(--bulma-size-small)`      |
| `--bulma-autocomplete-border-color`          | `$autocomplete-border-color`          | `var(--bulma-border)`          |
| `--bulma-autocomplete-border-hover-color`    | `$autocomplete-border-hover-color`    | `var(--bulma-border-hover)`    |
| `--bulma-autocomplete-icon-hover-color`      | `$autocomplete-icon-hover-color`      | `var(--bulma-text-strong)`     |
| `--bulma-autocomplete-loader-border-color`   | `$autocomplete-loader-border-color`   | `var(--bulma-border)`          |
| `--bulma-autocomplete-loader-active-color`   | `$autocomplete-loader-active-color`   | `var(--bulma-primary)`         |
| `--bulma-autocomplete-loader-duration`       | `$autocomplete-loader-duration`       | `0.6s`                         |
| `--bulma-autocomplete-empty-color`           | `$autocomplete-empty-color`           | `var(--bulma-text-weak)`       |
| `--bulma-autocomplete-scrollbar-width`       | `$autocomplete-scrollbar-width`       | `8px`                          |
| `--bulma-autocomplete-scrollbar-track`       | `$autocomplete-scrollbar-track`       | `var(--bulma-scheme-main-bis)` |
| `--bulma-autocomplete-scrollbar-thumb`       | `$autocomplete-scrollbar-thumb`       | `var(--bulma-border)`          |
| `--bulma-autocomplete-scrollbar-thumb-hover` | `$autocomplete-scrollbar-thumb-hover` | `var(--bulma-border-hover)`    |
| `--bulma-autocomplete-item-small-padding`    | `$autocomplete-item-small-padding`    | `0.25rem 0.75rem`              |
| `--bulma-autocomplete-item-medium-padding`   | `$autocomplete-item-medium-padding`   | `0.5rem 1.25rem`               |
| `--bulma-autocomplete-item-large-padding`    | `$autocomplete-item-large-padding`    | `0.625rem 1.5rem`              |

<!-- /bestax:generated cssvars -->

**Hover border:** `--bulma-autocomplete-border-hover-color` (`$autocomplete-border-hover-color`) is registered, and nothing reads it, so setting it changes nothing. The input's hover border is Bulma's own. It stays registered so a Sass build that configures it keeps compiling.
