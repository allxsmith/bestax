---
title: Taginput
sidebar_label: Taginput
description: The `Taginput` component provides a tag/chip input field for managing multiple tags.
---

# Taginput

## Overview

<!-- bestax:generated overview -->

The `Taginput` component provides a tag/chip input field for managing multiple tags.

<!-- /bestax:generated overview -->

It supports autocomplete suggestions, custom tag styling, and various input behaviors.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Taginput } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

The component is exported as `Taginput`; a deprecated `TagInput` alias names the same component for imports written with camel-case spelling, and `TagInputProps` is the matching deprecated alias of the `TaginputProps` type.

### Basic Taginput

Simple tag input without suggestions.

```tsx live
import type { TaginputTag } from '@allxsmith/bestax-bulma';

function example() {
  const [tags, setTags] = useState<TaginputTag[]>(['React', 'TypeScript']);

  return (
    <Block>
      <Taginput
        value={tags}
        onChange={setTags}
        label="Tags"
        placeholder="Add a tag..."
      />
      <Paragraph mt="2" textColor="grey">
        Tags: {tags.join(', ')}
      </Paragraph>
    </Block>
  );
}
```

---

### With Autocomplete

Tag input with suggestion dropdown.

```tsx live
import type { TaginputTag } from '@allxsmith/bestax-bulma';

function example() {
  const [tags, setTags] = useState<TaginputTag[]>(['React']);
  const suggestions = [
    'React',
    'Vue',
    'Angular',
    'Svelte',
    'TypeScript',
    'JavaScript',
    'Python',
    'Go',
  ];

  return (
    <Taginput
      label="Frameworks"
      value={tags}
      onChange={setTags}
      data={suggestions}
      placeholder="Add frameworks..."
      openOnFocus
    />
  );
}
```

---

### Restrict to Suggestions

Only allow tags from the suggestion list.

```tsx live
import type { TaginputTag } from '@allxsmith/bestax-bulma';

function example() {
  const [tags, setTags] = useState<TaginputTag[]>([]);
  const categories = [
    'Bug',
    'Feature',
    'Documentation',
    'Enhancement',
    'Question',
  ];

  return (
    <Block>
      <Taginput
        label="Categories"
        value={tags}
        onChange={setTags}
        data={categories}
        allowNew={false}
        placeholder="Select categories..."
        openOnFocus
      />
      <Paragraph mt="2" textColor="grey" textSize="7">
        Only predefined categories can be selected
      </Paragraph>
    </Block>
  );
}
```

---

### Tag Colors

Tags with different color variants.

```tsx live
<Block display="flex" flexDirection="column">
  <Taginput
    label="Primary"
    defaultValue={['Primary']}
    tagColor="primary"
    placeholder="Primary tags..."
  />
  <Taginput
    label="Success"
    defaultValue={['Success']}
    tagColor="success"
    placeholder="Success tags..."
  />
  <Taginput
    label="Info"
    defaultValue={['Info']}
    tagColor="info"
    placeholder="Info tags..."
  />
  <Taginput
    label="Warning"
    defaultValue={['Warning']}
    tagColor="warning"
    placeholder="Warning tags..."
  />
  <Taginput
    label="Danger"
    defaultValue={['Danger']}
    tagColor="danger"
    placeholder="Danger tags..."
  />
  <Taginput
    label="Dark"
    defaultValue={['Dark']}
    tagColor="dark"
    placeholder="Dark tags..."
  />
</Block>
```

---

### Size Variants

Tag inputs in different sizes.

```tsx live
<Block display="flex" flexDirection="column">
  <Taginput
    label="Small"
    defaultValue={['Small']}
    size="small"
    tagColor="primary"
    placeholder="Small..."
  />
  <Taginput
    label="Normal"
    defaultValue={['Normal']}
    tagColor="primary"
    placeholder="Normal..."
  />
  <Taginput
    label="Medium"
    defaultValue={['Medium']}
    size="medium"
    tagColor="primary"
    placeholder="Medium..."
  />
  <Taginput
    label="Large"
    defaultValue={['Large']}
    size="large"
    tagColor="primary"
    placeholder="Large..."
  />
</Block>
```

---

### Maximum Tags

Limit the number of tags allowed. At the limit the text input stays but turns read-only, so focus stays in the field. Typing and pasting add nothing, and Backspace removes the last tag to make room again, as a tag's remove button does.

```tsx live
import type { TaginputTag } from '@allxsmith/bestax-bulma';

function example() {
  const [tags, setTags] = useState<TaginputTag[]>(['One', 'Two']);

  return (
    <Block>
      <Taginput
        label="Tags"
        value={tags}
        onChange={setTags}
        maxTags={3}
        tagColor="info"
        placeholder="Max 3 tags..."
      />
      <Paragraph mt="2" textColor="grey" textSize="7">
        {3 - tags.length} tags remaining
      </Paragraph>
    </Block>
  );
}
```

---

### Allow Duplicates

Enable duplicate tag values.

```tsx live
import type { TaginputTag } from '@allxsmith/bestax-bulma';

function example() {
  const [tags, setTags] = useState<TaginputTag[]>(['Tag']);

  return (
    <Taginput
      label="Tags"
      value={tags}
      onChange={setTags}
      allowDuplicates
      tagColor="warning"
      placeholder="Duplicates allowed..."
    />
  );
}
```

---

### Custom Confirm Keys

Change which keys create a new tag.

```tsx live
import type { TaginputTag } from '@allxsmith/bestax-bulma';

function example() {
  const [tags, setTags] = useState<TaginputTag[]>([]);

  return (
    <Block>
      <Taginput
        label="Tags"
        value={tags}
        onChange={setTags}
        confirmKeys={['Enter', 'Tab', ' ']}
        tagColor="success"
        placeholder="Press Enter, Tab, or Space..."
      />
      <Paragraph mt="2" textColor="grey" textSize="7">
        Space also creates a new tag
      </Paragraph>
    </Block>
  );
}
```

---

### Read-only and Disabled

Display modes for tags.

```tsx live
<Block display="flex" flexDirection="column">
  <Taginput
    label="Read-only"
    defaultValue={['React', 'TypeScript']}
    readonly
    tagColor="info"
  />
  <Taginput
    label="Disabled"
    defaultValue={['React', 'TypeScript']}
    disabled
    tagColor="info"
  />
</Block>
```

---

### Non-closable Tags

Tags without the delete button.

```tsx live
<Taginput
  label="Tags"
  defaultValue={['Fixed', 'Tags']}
  closable={false}
  tagColor="primary"
  placeholder="Cannot remove tags..."
/>
```

---

### Names in Another Language

With no visible label, a screen reader and speech input go by the input's name, "Add tag", and
the suggestion list's, "Suggestions". In another language, `labels.input` and
`labels.suggestions` name them in the page's language. A `LocaleProvider` doesn't change them.

```tsx live
<Taginput
  data={['Pomme', 'Poire', 'Prune']}
  placeholder="Ajouter un fruit"
  labels={{ input: 'Fruits', suggestions: 'Propositions' }}
/>
```

---

### Context-Aware Rendering

The `Taginput` component is context-aware: it detects whether it is already inside a `Field` and adjusts its rendering accordingly. This means you can use it standalone with a `label` prop (it wraps itself in a Field), or inside a `Field` (it skips rendering its own).

:::note
Taginput renders no `Control` of its own. The Control wrapper in the "With Field and Control Wrappers" example below is shown for layout consistency but does not change the component's internal rendering.
:::

#### Default (with label)

The simplest usage — the component automatically renders its own Field wrapper.

```tsx live
<Taginput
  label="Tags"
  defaultValue={['React', 'TypeScript']}
  placeholder="Add a tag..."
  tagColor="primary"
/>
```

---

#### With Field Wrapper

When you need manual control over the Field layout (e.g., horizontal forms), wrap the component in `Field`. The component detects it's inside a Field and skips rendering its own.

A labeled `Field` that holds the Taginput directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the Taginput in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field horizontal label="Tags" labelProps={{ htmlFor: 'tags-field' }}>
      <Field.Body>
        <Field>
          <Taginput
            id="tags-field"
            defaultValue={['React', 'TypeScript']}
            placeholder="Add a tag..."
            tagColor="primary"
          />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition, wrap in both Field and Control. The Field wrapper is detected and its own Field is skipped.

For an icon, use Taginput's own `icon` prop rather than `<Control iconLeftName>` — Bulma's `has-icons-left` only adjusts padding on `.input`/`.select`, not on `.taginput`, so wrapping with Control's icon causes the icon to overlap the tags.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Tags"
      labelProps={{ htmlFor: 'tags-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control>
            <Taginput
              id="tags-field-control"
              icon="tags"
              defaultValue={['React', 'TypeScript']}
              placeholder="Add a tag..."
              tagColor="primary"
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control` with no `Field` around it, `Taginput` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the tags, validates them with a schema, and shows the field's error as the input's `color` and `message`.

The form holds an array of the tags, and typed tags are strings. Submit this one with no topics.

```tsx live
import { z } from 'zod';

function PostForm() {
  const schema = z.object({
    topics: z.array(z.string()).min(1, 'Add at least one topic'),
  });
  const form = useForm({ schema, defaultValues: { topics: [] } });
  const [posted, setPosted] = useState('');

  return (
    <Form
      form={form}
      aria-label="Post"
      onSubmit={values => setPosted(values.topics.join(', '))}
    >
      <Taginput
        bind={form.field('topics')}
        label="Topics"
        message="Press Enter after each one"
      />
      <FormSubmit>Publish</FormSubmit>
      <Paragraph mt="3" role="status">
        {posted && `Published under ${posted}.`}
      </Paragraph>
    </Form>
  );
}
```

#### An Error on One Tag

A schema can check each tag. The error of one shows on the control as a whole, and when several
have one, the first is the one shown. Say in the message what's wrong with which kind of tag, since
no tag is marked.

```tsx live
import { z } from 'zod';

function TeamForm() {
  const schema = z.object({
    people: z.array(z.email('Every tag has to be an email address')),
  });
  const form = useForm({
    schema,
    defaultValues: { people: ['ada@example.com', 'grace'] },
  });

  return (
    <Form form={form} aria-label="Invite" onSubmit={() => {}}>
      <Taginput bind={form.field('people')} label="Invite" />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

An error you set yourself belongs on the list, `form.setError('people', { message })`. React Hook
Form doesn't tell the list about one set on an item alone, so `form.setError('people.1', ...)`
doesn't show until something validates the field.

#### Tags That Are Objects

With a `createTag` that returns objects, those are what the form holds, and the schema describes
them.

```tsx live
import { z } from 'zod';

function LabelsForm() {
  const schema = z.object({
    labels: z.array(z.object({ value: z.string(), label: z.string() })),
  });
  const form = useForm({ schema, defaultValues: { labels: [] } });
  const labels = form.watch('labels');

  return (
    <Form form={form} aria-label="Labels" onSubmit={() => {}}>
      <Taginput
        bind={form.field('labels')}
        label="Labels"
        createTag={text => ({
          value: text.toLowerCase().replace(/\s+/g, '-'),
          label: text,
        })}
      />
      <Paragraph role="status">
        {labels.map(({ value }) => value).join(', ') || 'No labels yet'}
      </Paragraph>
    </Form>
  );
}
```

---

## Keyboard Navigation

| Key         | Action                                                                   |
| ----------- | ------------------------------------------------------------------------ |
| `Enter`     | Create tag from input                                                    |
| `,`         | Create tag from input (default)                                          |
| `Backspace` | Remove last tag (when input empty)                                       |
| `↓`         | Highlight the next suggestion; on a closed list, open it on the first    |
| `↑`         | Highlight the previous suggestion; on a closed list, open it on the last |
| `Alt+↓`     | Open the suggestions with no highlight                                   |
| `Alt+↑`     | Close the suggestions                                                    |
| `Escape`    | Close suggestions dropdown                                               |
| `Tab`       | Close suggestions and move on                                            |

The list opens when there's text in the field, or with `openOnFocus`, and with `keepFirst` the first suggestion stays highlighted whichever key opened it.

While an input method editor (IME) is composing text, the keys are left to it, so Enter confirms the composition rather than adding a tag.

---

## Controlled vs Uncontrolled

### Controlled Mode

Use `value` and `onChange` to manage state externally:

```tsx
import type { TaginputTag } from '@allxsmith/bestax-bulma';

const [tags, setTags] = useState<TaginputTag[]>(['React']);
<Taginput value={tags} onChange={setTags} />;
```

### Uncontrolled Mode

Use `defaultValue` for internal state management:

```tsx
<Taginput defaultValue={['React', 'TypeScript']} />
```

---

## Form Submission

`Taginput` is an HTML form element. Pass a `name` prop and one hidden `<input>` per tag is rendered, producing standard form-encoded array submission (e.g., `tags=react&tags=vue&tags=angular`). Standard server-side parsers (PHP, Express body-parser, etc.) handle this format natively. A `disabled` Taginput, or one inside a disabled [`Fieldset`](./fieldset.md), posts no tags, as a disabled native input posts nothing.

| Prop   | Description                                                      |
| ------ | ---------------------------------------------------------------- |
| `name` | Form field name. When set, one hidden input per tag is rendered. |
| `form` | Optional id of the form the hidden inputs belong to.             |

```tsx live
function TaginputFormDemo() {
  const [submitted, setSubmitted] = React.useState('');
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(JSON.stringify(Array.from(fd.entries()), null, 2));
      }}
    >
      <Taginput
        label="Tags"
        name="tags"
        defaultValue={['react', 'vue', 'angular']}
        placeholder="Add a tag…"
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

- The `label` prop is automatically associated with the inner text input (`htmlFor` plus a generated `id`, or your own `id` if you pass one). While the label is wired it also names the input; without one, the input falls back to `aria-label="Add tag"`, or `labels.input` in your language. Inside a labeled `Field`, that `Field`'s label names the input the same way and replaces the fallback.
- A user-supplied `id` is applied to the inner input (the labellable control), not the wrapper div.
- When `maxTags` is reached the text input turns read-only rather than going away, so keyboard focus stays where it was and the label keeps naming the input. The suggestion list stays closed.
- While the counter shows, it describes the input through `aria-describedby`, so a screen reader hears the count, like "3 / 3" at the limit.
- Tags are keyboard navigable
- Each tag's remove button is named "Remove" and the tag's text, the `field` of an object tag. With `ariaCloseLabel`, every button takes that one name, as for a translation, and is described by its tag's text, so it still says which tag it removes. With a `tagTemplate` it has the one name and no description
- Each remove button is Bulma's small delete button, with a box at least 24px square around its circle that takes presses too, as [`Delete`](../elements/delete.md#accessibility) has.
- When the last tag's remove button has focus and takes its tag off, as from the keyboard, focus first moves to the remove button before it, or to the input when no tag is left, so it doesn't drop to the page. Any other tag's remove button keeps focus
- With `data`, the input is a `role="combobox"` with `aria-autocomplete="list"` and `aria-haspopup="listbox"`. Its `aria-expanded` is true only while the suggestion list is on screen, and while it is, `aria-controls` points at the list. While no suggestion matches there's no list, so it stays false. Without `data` there's never a list, so the input stays a plain text field
- Focus stays in the input, which points `aria-activedescendant` at the highlighted suggestion as the arrow keys or the mouse move it
- Focus moving from the input to another element closes the suggestion list, as `Tab` to the next field or to a tag's remove button does, so the list doesn't stay open over what has focus. A press on a suggestion keeps focus in the input, so the list stays open for the click, and the list takes no `Tab` stop of its own
- The list is a `role="listbox"` named through `aria-labelledby` by the label that names the input, when that label has an id: the `label` prop's label always has one, and so does a `Field`'s label that the `Field` wires itself. A `Field` label you wire by hand with `labelProps.htmlFor`, which is how the horizontal examples above name the Taginput, needs an `id` in its `labelProps` as well. Otherwise the list falls back to `aria-label="Suggestions"`, or `labels.suggestions` in your language
- The list holds only the suggestions, each a `role="option"` with an id of its own, and the highlighted one has `aria-selected="true"`
- While the input has focus, the box around the tags draws Bulma's focus ring, a border and a shadow in the focus color, or in the `color` you set, inside a `Control` or not
- In forced colors (Windows' contrast themes), where that ring's shadow doesn't show, the box's border takes the system's highlight color while focus is in it, on the input or a tag's remove button, whatever its `color`. While the input is focused and can't be typed in, with `readonly` or at `maxTags`, the box also draws an outline in Bulma's focus style and width, painted in a system color. A disabled box keeps the system's disabled color for its border, under the pointer too
- In forced colors (Windows' contrast themes), which take away the list's shadow and the highlighted suggestion's fill, the open list is drawn with an edge and the highlighted suggestion with an outline in the system's highlight color
- The `message` describes the input through `aria-describedby`, after the counter while it shows, so a screen reader reads both when the input takes focus.
- **Errors:** with a `message`, `color="danger"` marks the input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins.
- `aria-invalid` and `aria-errormessage` go on the input, while the other attributes you pass go on the wrapper, so a screen reader hears the input is invalid when it takes focus.

---

## Related Components

- [Autocomplete](./autocomplete.md) - For single value autocomplete
- [Input](./input.md) - For basic text input
- [Tag](../elements/tag.md) - For displaying tags

---

## Additional Resources

- [Storybook: Taginput Stories](https://bestax.io/storybook/?path=/story/form-taginput)

:::tip Pro Tip
Set `allowNew={false}` when you need strict control over allowed values, such as selecting from predefined categories or labels.
:::

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                                                     | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `React.ReactNode`                                                                                        | —                | Field label. Automatically associated with the text input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here; it then replaces the `aria-label="Add tag"` fallback (or `labels.input`) too. With `data`, the label naming the input also names the open suggestion list, through `aria-labelledby`, when it has an id: this label always does, and an outer `Field`'s does unless you wired it by hand without an `id` in its `labelProps`. Otherwise the list is named "Suggestions", or `labels.suggestions`. |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                              | —                | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). With `data`, while the label names the input, the suggestion list's `aria-labelledby` points at it, through an `id` here when you give one and a generated one otherwise.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `id`                | `React.HTMLAttributes<HTMLElement>['id']`                                                                | —                | Applied to the inner text input (the labellable control), not the wrapper div.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `value`             | `TaginputTag[]`                                                                                          | —                | The current tags (controlled).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `defaultValue`      | `TaginputTag[]`                                                                                          | `[]`             | Default tags (uncontrolled). A reset of the control's form puts the value back to this, and calls `onChange` with it when that changes the value. A `value` you hold is left as it is, and `onChange` isn't called.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `data`              | `string[]`                                                                                               | —                | Autocomplete suggestions. With `data` set, even to an empty array, the text input is a `role="combobox"` that controls the suggestion list and points `aria-activedescendant` at the highlighted suggestion. Without it there's no list, so the input stays a plain text field. The list shows the suggestions that contain what's typed, ignoring case, and inside a `LocaleProvider` with a `locale`, ignoring accents too where that language does, so "cafe" finds "Café".                                                                                                                                                                                                                                                           |
| `placeholder`       | `string`                                                                                                 | —                | Placeholder text when no tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `field`             | `string`                                                                                                 | `'label'`        | Object property to use as display field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `allowNew`          | `boolean`                                                                                                | `true`           | Allow creating new tags not in suggestions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `allowDuplicates`   | `boolean`                                                                                                | `false`          | Allow duplicate tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `openOnFocus`       | `boolean`                                                                                                | `false`          | Open autocomplete dropdown on focus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `removeOnKeys`      | `boolean`                                                                                                | `true`           | Remove tag on backspace. Default: true.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `confirmKeys`       | `string[]`                                                                                               | `['Enter', ',']` | Keys to confirm tag creation. Default: ['Enter', ','].                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `closable`          | `boolean`                                                                                                | `true`           | Show close button on tags. Default: true.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `attached`          | `boolean`                                                                                                | `false`          | Attach tags visually.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `maxTags`           | `number`                                                                                                 | —                | Maximum number of tags allowed. At the limit the text input stays but turns read-only, so focus stays put and the label still names it. It takes no more tags and the suggestion list stays closed. Backspace (with `removeOnKeys`) or a tag's remove button makes room again. While the counter shows, it describes the input.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `maxlength`         | `number`                                                                                                 | —                | Maximum length of input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `disabled`          | `boolean`                                                                                                | `false`          | Whether the input is disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `readonly`          | `boolean`                                                                                                | `false`          | Whether the input is read-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `rounded`           | `boolean`                                                                                                | `false`          | Applies rounded corners to the tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ellipsis`          | `boolean`                                                                                                | `false`          | Truncates long tag text with ellipsis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `hasCounter`        | `boolean`                                                                                                | `true`           | Shows a counter of the number of tags, written the way the `locale` of a `LocaleProvider` around it writes numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onPasteSeparators` | `string[]`                                                                                               | `[',']`          | Characters that split pasted text into tags. Each part goes through the same checks as a typed tag, against the tags before it, the paste's own included, and adding stops at `maxTags`. `onChange` fires once for the whole paste, and `onAdd` once for each tag it adds.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `beforeAdding`      | `(tag: string) => boolean`                                                                               | —                | Validation function called before adding a tag.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `createTag`         | `(input: string) => TaginputTag`                                                                         | —                | Custom function for creating tag objects from input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `keepFirst`         | `boolean`                                                                                                | `false`          | Keeps the first autocomplete suggestion highlighted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `keepOpen`          | `boolean`                                                                                                | `true`           | Keeps the autocomplete dropdown open after selection.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `loading`           | `boolean`                                                                                                | `false`          | Shows a loading spinner in the input. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `ariaCloseLabel`    | `string`                                                                                                 | —                | Names each tag's remove button in place of "Remove" and the tag's text, the same name for every button, as for a translation. Each button is then described by its tag's text, so it still says which tag it removes, except with a `tagTemplate`, whose content is left as it renders.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labels`            | `{ input?: string; suggestions?: string }`                                                               | —                | The accessible names it gives its parts, in your app's language. A `LocaleProvider` doesn't change them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `icon`              | `string`                                                                                                 | —                | Icon name for the input field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconLibrary`       | `'fa'` \| `'mdi'` \| `'ion'` \| `'material-icons'` \| `'material-symbols'`                               | —                | Icon library to use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconVariant`       | `string`                                                                                                 | —                | Icon style variant (e.g., 'solid', 'outlined').                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `iconFeatures`      | `string` \| `string[]`                                                                                   | —                | Additional icon modifiers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                          | —                | Input color variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `tagColor`          | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'dark'` \| `'light'` | —                | Tag color variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                                                     | —                | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `name`              | `string`                                                                                                 | —                | Form field name. When set, one hidden input per tag is rendered. They're disabled with the Taginput, so a disabled Taginput posts nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `form`              | `string`                                                                                                 | —                | Optional id of the form the hidden inputs belong to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onChange`          | `(tags: TaginputTag[]) => void`                                                                          | —                | Callback when tags change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onAdd`             | `(tag: TaginputTag) => void`                                                                             | —                | Callback when tag is added.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onRemove`          | `(tag: TaginputTag, index: number) => void`                                                              | —                | Callback when tag is removed. When it's the last tag and its remove button had focus, focus has already moved to the remove button before it, or to the input, as it fires.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onTyping`          | `(value: string) => void`                                                                                | —                | Callback when typing in input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tagTemplate`       | `(tag: TaginputTag) => React.ReactNode`                                                                  | —                | Custom render for tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `bind`              | `FieldBinding<TaginputTag[] \| null \| undefined>`                                                       | —                | Ties the tags to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the tags, as an array, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`, `value` and `defaultValue`.                                                                                                                                                                                                                                                                                                                                                                                           |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                       | —                | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `horizontal`        | `boolean`                                                                                                | `false`          | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `message`           | `React.ReactNode`                                                                                        | —                | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                                                                                                                |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                          | —                | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `fieldClassName`    | `string`                                                                                                 | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `className`         | `string`                                                                                                 | —                | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `ref`               | `React.Ref<HTMLInputElement>`                                                                            | —                | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onFocus`           | `React.FocusEventHandler<HTMLDivElement>`                                                                | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field and its tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onBlur`            | `React.FocusEventHandler<HTMLDivElement>`                                                                | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field and its tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `...`               | All standard `<div>` attributes and Bulma helper props                                                   | —                | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Types:**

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
- `TaginputItem`: Represents a tag item object with a value and optional label. Its fields:
  - `value`: `string` — **Required.** The tag value.
  - `label`: `string` — Display label (optional).
- `TaginputTag`: `TaginputItem` | `string` — A tag can be either a TaginputItem object or a plain string.

<!-- /bestax:generated props -->

### TaginputTag

Can be either a `string` or an object with:

| Prop    | Type     | Description                  |
| ------- | -------- | ---------------------------- |
| `value` | `string` | **Required.** The tag value. |
| `label` | `string` | Display label.               |

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Taginput` registers these variables on its own `.taginput` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                           | Sass Variable                   | Default                    |
| -------------------------------------- | ------------------------------- | -------------------------- |
| `--bulma-taginput-height`              | `$taginput-height`              | `auto`                     |
| `--bulma-taginput-min-height`          | `$taginput-min-height`          | `2.5em`                    |
| `--bulma-taginput-padding`             | `$taginput-padding`             | `0.375rem 0.5rem`          |
| `--bulma-taginput-border-color`        | `$taginput-border-color`        | `var(--bulma-border)`      |
| `--bulma-taginput-border-radius`       | `$taginput-border-radius`       | `var(--bulma-radius)`      |
| `--bulma-taginput-background`          | `$taginput-background`          | `var(--bulma-scheme-main)` |
| `--bulma-taginput-tag-gap`             | `$taginput-tag-gap`             | `0.25rem`                  |
| `--bulma-taginput-dropdown-max-height` | `$taginput-dropdown-max-height` | `200px`                    |
| `--bulma-taginput-transition-duration` | `$taginput-transition-duration` | `var(--bulma-duration)`    |

<!-- /bestax:generated cssvars -->
