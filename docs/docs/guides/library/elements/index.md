---
title: Elements
sidebar_label: Elements
sidebar_position: 1
---

# Elements

The **Elements** section provides foundational UI building blocks for your Bulma React applications. These components are designed to be simple, composable, and highly customizable, covering everything from typography and layout containers to interactive controls and feedback elements. Each element supports Bulma's utility props for color, spacing, and accessibility, making it easy to create beautiful, consistent interfaces.

:::info
Elements are the core primitives of the Bestax Bulma library. They are intended to be used directly or as building blocks for more complex components.
:::

---

## Layout

### Block

A simple container with vertical margin for grouping or spacing content sections. [View full documentation.](../../../api/elements/block.md)

```tsx live
<Block>Default Block</Block>
```

---

### Box

A padded container with rounded corners and an optional shadow, ideal for grouping or highlighting content. [View full documentation.](../../../api/elements/box.md)

```tsx live
<Box>Default Box</Box>
```

---

### Divider

A horizontal rule (`<hr>`) for visually separating content sections. [View full documentation.](../../../api/elements/divider.md)

```tsx live
<div>
  <Block>Content above</Block>
  <Divider my="4" />
  <Block>Content below</Block>
</div>
```

---

## Typography

### Title

A Bulma-styled title (heading), supporting sizes, spacing, and rendering as any heading or paragraph element. [View full documentation.](../../../api/elements/title.md)

```tsx live
<Title>Default Title</Title>
```

---

### SubTitle

A Bulma-styled subtitle (secondary heading), supporting sizes and rendering as any heading or paragraph element. [View full documentation.](../../../api/elements/subtitle.md)

```tsx live
<SubTitle>Default SubTitle</SubTitle>
```

---

### Content

Applies Bulma's typographic styles to children, perfect for rendering rich or markdown-like HTML content. [View full documentation.](../../../api/elements/content.md)

```tsx live
<Content>
  <p>This is a paragraph inside Content.</p>
</Content>
```

---

## Text

### Paragraph

A paragraph (`<p>`) wrapper with typography and spacing helpers. [View full documentation.](../../../api/elements/paragraph.md)

```tsx live
<Paragraph textColor="info" textAlign="centered">
  A centered, info-colored paragraph.
</Paragraph>
```

---

### Span

An inline (`<span>`) wrapper for styling text without semantic meaning. [View full documentation.](../../../api/elements/span.md)

```tsx live
<Paragraph>
  This text has a <Span textColor="primary">colored span</Span> inside it.
</Paragraph>
```

---

### Strong

A strong (`<strong>`) wrapper for semantically important bold text. [View full documentation.](../../../api/elements/strong.md)

```tsx live
<Paragraph>
  This text has <Strong>important information</Strong> highlighted.
</Paragraph>
```

---

### Emphasis

An emphasis (`<em>`) wrapper for semantically emphasized italic text. [View full documentation.](../../../api/elements/emphasis.md)

```tsx live
<Paragraph>
  You should <Emphasis>really</Emphasis> pay attention to this.
</Paragraph>
```

---

### Code

An inline code (`<code>`) wrapper for short code snippets. [View full documentation.](../../../api/elements/code.md)

```tsx live
<Paragraph>
  Run <Code>pnpm install</Code> to install dependencies.
</Paragraph>
```

---

### Kbd

A key the reader presses, drawn as a keycap on a `<kbd>` that takes its colors and size from the text around it, with `Kbd.Group` for combinations. [View full documentation.](../../../api/elements/kbd.md)

```tsx live
<Paragraph>
  Press <Kbd>Esc</Kbd> to close, or{' '}
  <Kbd.Group>
    <Kbd>Ctrl</Kbd>
    <Kbd>S</Kbd>
  </Kbd.Group>{' '}
  to save.
</Paragraph>
```

---

### Pre

A preformatted text (`<pre>`) wrapper for code blocks. [View full documentation.](../../../api/elements/pre.md)

```tsx live
<Pre bgColor="dark" textColor="white" p="4">
  {`function hello() {
  console.log("Hello!");
}`}
</Pre>
```

---

### Link

A styled anchor (`<a>`) wrapper for navigation links with Bulma helper support. [View full documentation.](../../../api/elements/link.md)

```tsx live
<Link href="#" textColor="primary">
  Primary Link
</Link>
```

---

## Buttons

### Button

A flexible, highly customizable button supporting all Bulma color, size, and state modifiers. [View full documentation.](../../../api/elements/button.md)

```tsx live
<Button>Default Button</Button>
```

---

### Buttons

A group container for multiple `Button` elements, supporting spacing, alignment, and add-ons. [View full documentation.](../../../api/elements/buttons.md)

```tsx live
<Buttons>
  <Button color="primary">Save</Button>
  <Button color="info">Edit</Button>
  <Button color="danger">Delete</Button>
</Buttons>
```

---

### LinkButton

A `<button>` that visually looks like text or a link. Supports `text` and `ghost` variants with optional color overrides. [View full documentation.](../../../api/elements/linkbutton.md)

:::warning Accessibility
Using `<div onClick>` or `<a onClick>` without an `href` are common anti-patterns flagged by [`eslint-plugin-jsx-a11y`](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y):

- **`no-static-element-interactions`** — catches clickable `<div>`s and other non-interactive elements
- **`anchor-is-valid`** — catches `<a>` tags with `onClick` but no valid `href`

These elements are invisible or misleading to screen readers because they lack semantic role, keyboard focus, and key-event handling. `LinkButton` solves this by rendering a native `<button>` with full keyboard and screen-reader support — while still looking like plain text or a link.
:::

```tsx live
<Buttons>
  <LinkButton>Text Variant</LinkButton>
  <LinkButton variant="ghost">Ghost Variant</LinkButton>
  <LinkButton color="primary">Primary Text</LinkButton>
  <LinkButton variant="ghost" color="danger">
    Danger Ghost
  </LinkButton>
</Buttons>
```

---

### ToggleButton

A button that stays pressed while something is on, such as Bold in an editor toolbar or Mute in a player, and says so through `aria-pressed`. [View full documentation.](../../../api/elements/togglebutton.md)

```tsx live
<Buttons>
  <ToggleButton>Mute</ToggleButton>
  <ToggleButton defaultPressed>Show archived</ToggleButton>
</Buttons>
```

---

### IconButton

A button that shows only an icon, such as Delete in a table row, with a name its types require and `isRounded` for a circle. [View full documentation.](../../../api/elements/iconbutton.md)

```tsx live
<Buttons>
  <IconButton icon="pen" aria-label="Edit" />
  <IconButton icon="trash" aria-label="Delete" color="danger" />
  <IconButton icon="plus" aria-label="Add" color="primary" isRounded />
</Buttons>
```

---

### CopyButton

A button that copies a piece of text, reads "Copied" for a moment after, and announces the result, falling back to the older copy command where the Clipboard API is missing. [View full documentation.](../../../api/elements/copybutton.md)

```tsx live
<Buttons>
  <CopyButton value="https://bestax.io" />
  <CopyButton value="https://bestax.io" showLabel={false} />
</Buttons>
```

---

## Media

### Icon

A wrapper for displaying icons from various libraries, handling Bulma sizing, color, and accessibility. [View full documentation.](../../../api/elements/icon.md)

```tsx live
<Icon name="star" ariaLabel="Star icon" />
```

---

### IconText

A horizontal arrangement of one or more icons and optional text, ideal for icon-and-label patterns. [View full documentation.](../../../api/elements/icontext.md)

```tsx live
<IconText iconProps={{ name: 'fas fa-star', ariaLabel: 'Star icon' }}>
  Star
</IconText>
```

---

### Image

A Bulma-styled container for images, iframes, or custom content, supporting sizes, aspect ratios, and more. [View full documentation.](../../../api/elements/image.md)

```tsx live
<Image src="/img/react-logo.png" alt="Sample image" size="128x128" />
```

---

### Figure

A figure (`<figure>`) wrapper for grouping content with an optional caption. [View full documentation.](../../../api/elements/figure.md)

```tsx live
<Figure bgColor="light" textColor="dark" p="4">
  <Image src="/img/logo.png" alt="Example" size="128x128" />
  <Figure.Caption mt="2">Figure caption</Figure.Caption>
</Figure>
```

---

## Lists

### UnorderedList

An unordered list (`<ul>`) wrapper with Bulma helper support. [View full documentation.](../../../api/elements/unorderedlist.md)

```tsx live
<Content>
  <UnorderedList>
    <ListItem>First item</ListItem>
    <ListItem>Second item</ListItem>
    <ListItem>Third item</ListItem>
  </UnorderedList>
</Content>
```

---

### OrderedList

An ordered list (`<ol>`) wrapper supporting numbering types and Bulma helpers. [View full documentation.](../../../api/elements/orderedlist.md)

```tsx live
<Content>
  <OrderedList type="A">
    <ListItem>First item</ListItem>
    <ListItem>Second item</ListItem>
    <ListItem>Third item</ListItem>
  </OrderedList>
</Content>
```

---

### ListItem

A list item (`<li>`) wrapper for use inside UnorderedList or OrderedList. [View full documentation.](../../../api/elements/listitem.md)

```tsx live
<Content>
  <UnorderedList>
    <ListItem textColor="primary">Primary item</ListItem>
    <ListItem textColor="success">Success item</ListItem>
    <ListItem textColor="danger">Danger item</ListItem>
  </UnorderedList>
</Content>
```

---

## Data

### Table

A highly composable, Bulma-styled table system with full support for Bulma's table features. Compose it with the `Thead`, `Tbody`, `Tfoot`, `Tr`, `Th`, and `Td` sub-components, all covered on the Table page. [View full documentation.](../../../api/elements/table.md)

```tsx live
<Table>
  <Thead>
    <Tr>
      <Th>Name</Th>
      <Th>Value</Th>
    </Tr>
  </Thead>
  <Tbody>
    <Tr>
      <Td>Example</Td>
      <Td>42</Td>
    </Tr>
  </Tbody>
</Table>
```

---

### SkipLink

A link to the page's main content that shows only while it has focus, so a keyboard user can pass the navigation. Render it first on the page, and give the main content `id="main-content"` and `tabIndex={-1}`. In the example, click the button and press Shift+Tab, then Enter; it moves the focus itself, since a link can't reach an id inside the preview. [View full documentation.](../../../api/elements/skiplink.md)

```tsx live
function Example() {
  const main = React.useRef<HTMLDivElement>(null);
  return (
    <>
      <SkipLink
        onClick={event => {
          event.preventDefault();
          main.current?.focus();
        }}
      />
      <Button mb="4">Start here</Button>
      <div id="main-content" tabIndex={-1} ref={main}>
        <Box>The main content</Box>
      </div>
    </>
  );
}
```

---

### DescriptionList

Facts about one thing, each a label and its value, as HTML's description list: labels above their values on a phone and beside them from tablet up, lined up in one column. [View full documentation.](../../../api/elements/descriptionlist.md)

```tsx live
<DescriptionList>
  <DescriptionList.Item label="Order" value="#1234" />
  <DescriptionList.Item label="Placed on" value="14 October 2026" />
  <DescriptionList.Item label="Total" value="$86.40" />
</DescriptionList>
```

---

### NumberFormatter

A number written the way a locale writes it, such as a price, a percentage or a count, in a `<data>` element that keeps the number itself; `useNumberFormat` does the same for text outside JSX. [View full documentation.](../../../api/elements/numberformatter.md)

```tsx live
<NumberFormatter
  value={8456.4}
  locale="en-US"
  format={{ style: 'currency', currency: 'USD' }}
/>
```

---

### Stat

A figure with its name, and often a change and a note, as a label and its values in a description list; a change is written with its sign, so the direction is in the text as well as in the arrow and the color. [View full documentation.](../../../api/elements/stat.md)

```tsx live
<Stat
  label="Revenue"
  value={8456.4}
  format={{ style: 'currency', currency: 'USD' }}
  locale="en-US"
  change={0.12}
  description="since last month"
/>
```

---

### Stats

A row of `Stat` components as one description list on Bulma's smart grid, the tiles wrapping as the row narrows. [View full documentation.](../../../api/elements/stats.md)

```tsx live
<Stats minCol={8} gap={4}>
  <Stat label="New customers" value={1234} locale="en-US" change={-0.019} />
  <Stat
    label="Churn"
    value={0.021}
    format={{ style: 'percent', maximumFractionDigits: 1 }}
    locale="en-US"
    change={0.004}
    changeColor="danger"
  />
</Stats>
```

---

### Tag

A Bulma-styled label or badge, supporting color (with an `isLight` variant), size, rounded, hoverable, and delete variants. [View full documentation.](../../../api/elements/tag.md)

```tsx live
<Tag>Default Tag</Tag>
```

---

### Tags

A container for grouping multiple `Tag` components, supporting add-ons and multiline layouts. [View full documentation.](../../../api/elements/tags.md)

```tsx live
<Tags>
  <Tag color="primary">Primary</Tag>
  <Tag color="info">Info</Tag>
  <Tag color="success">Success</Tag>
</Tags>
```

---

### ColorSwatch

A color shown as a small chip, an image named by its label or by the color itself, with a checkerboard behind a see-through color. [View full documentation.](../../../api/elements/colorswatch.md)

```tsx live
<ColorSwatch color="#1e6b99" label="Brand blue" />
```

---

### QRCode

A link or other text as a QR code to scan with a phone, an SVG that stays black on white in both color schemes. Put the same link beside it as text. [View full documentation.](../../../api/elements/qrcode.md)

```tsx live
<QRCode value="https://bestax.io" label="QR code to open bestax.io" />
```

---

## Feedback

### Notification

A Bulma-styled alert/message area for feedback, warnings, or information, with color and close button support. [View full documentation.](../../../api/elements/notification.md)

```tsx live
<Notification>This is a default notification.</Notification>
```

---

### Progress

A Bulma-styled progress bar for visualizing task completion, loading states, or feedback. [View full documentation.](../../../api/elements/progress.md)

```tsx live
<Progress value={50} max={100} />
```

---

### RingProgress

A value drawn as a ring that fills as it grows, a progress bar or with `isMeter` a meter, and with `sections` several values around one ring. [View full documentation.](../../../api/elements/ringprogress.md)

```tsx live
<RingProgress value={72} label="Upload" color="success">
  72%
</RingProgress>
```

---

### Loader

Bulma's small spinning ring for inline loading states, such as a table cell while a row saves, exposed to screen readers as an indeterminate progress bar. [View full documentation.](../../../api/elements/loader.md)

```tsx live
<Loader ariaLabel="Saving" />
```

---

### Skeleton

A skeleton loader for indicating loading content, with block or lines variants. [View full documentation.](../../../api/elements/skeleton.md)

```tsx live
<Skeleton />
```

---

## Utility

### Delete

A Bulma-styled close/delete button for dismissing modals, notifications, tags, and more. [View full documentation.](../../../api/elements/delete.md)

```tsx live
<Delete />
```

---

:::tip
See the full documentation for each component for more details and advanced usage.
:::

:::caution
Elements are low-level building blocks. For more complex UI patterns, consider using the higher-level components and layout primitives provided elsewhere in the library.
:::
