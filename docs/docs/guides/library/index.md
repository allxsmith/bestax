---
title: Library Overview
sidebar_label: Overview
sidebar_position: 1
---

# Library Overview

**bestax-bulma** wraps every Bulma CSS class in a typed React component, giving you full IntelliSense, prop-level validation, and zero class-string wiring. The library mirrors Bulma's own layered design so that mapping between the CSS docs and the React API is always one-to-one.

```tsx live
<Box>
  <Columns isVCentered>
    <Column isNarrow>
      <Icon name="cube" size="large" textColor="primary" ariaLabel="library" />
    </Column>
    <Column>
      <Title size="4" mb="1">
        Typed React components for Bulma
      </Title>
      <SubTitle size="6" textColor="grey">
        Elements, Components, Form, Layout — all in one package.
      </SubTitle>
    </Column>
    <Column isNarrow>
      <Tags>
        <Tag color="primary">React</Tag>
        <Tag color="info">Bulma v1</Tag>
        <Tag color="success">TypeScript</Tag>
      </Tags>
    </Column>
  </Columns>
</Box>
```

---

## Architecture

Bulma organises its styles into a clear hierarchy, and bestax-bulma mirrors it exactly:

```tsx live
<Grid isFixed fixedCols={3} gap={4}>
  <Cell>
    <Notification color="primary" textColor="black" fullHeight>
      <Title size="5" textColor="black">
        Elements
      </Title>
      <Tag color="dark" isRounded>
        30
      </Tag>
      <Paragraph mt="2" textColor="black">
        Foundational atoms — buttons, tags, icons, typography
      </Paragraph>
      <a
        href="/docs/guides/library/elements"
        style={{ color: '#000', fontWeight: 'bold' }}
      >
        See more &rarr;
      </a>
    </Notification>
  </Cell>
  <Cell>
    <Notification color="link" textColor="black" fullHeight>
      <Title size="5" textColor="black">
        Components
      </Title>
      <Tag color="dark" isRounded>
        19
      </Tag>
      <Paragraph mt="2" textColor="black">
        Composed patterns — modals, navbars, cards, tabs
      </Paragraph>
      <a
        href="/docs/guides/library/components"
        style={{ color: '#000', fontWeight: 'bold' }}
      >
        See more &rarr;
      </a>
    </Notification>
  </Cell>
  <Cell>
    <Notification color="success" textColor="black" fullHeight>
      <Title size="5" textColor="black">
        Form
      </Title>
      <Tag color="dark" isRounded>
        16
      </Tag>
      <Paragraph mt="2" textColor="black">
        Input controls — text fields, selects, checkboxes
      </Paragraph>
      <a
        href="/docs/guides/library/form"
        style={{ color: '#000', fontWeight: 'bold' }}
      >
        See more &rarr;
      </a>
    </Notification>
  </Cell>
  <Cell>
    <Notification color="info" textColor="black" fullHeight>
      <Title size="5" textColor="black">
        Columns
      </Title>
      <Tag color="dark" isRounded>
        2
      </Tag>
      <Paragraph mt="2" textColor="black">
        Classic 12-column flexbox grid
      </Paragraph>
      <a href="/docs/api/columns" style={{ color: '#000', fontWeight: 'bold' }}>
        See more &rarr;
      </a>
    </Notification>
  </Cell>
  <Cell>
    <Notification color="warning" textColor="black" fullHeight>
      <Title size="5" textColor="black">
        Grid
      </Title>
      <Tag color="dark" isRounded>
        2
      </Tag>
      <Paragraph mt="2" textColor="black">
        Bulma v1 CSS-grid layout
      </Paragraph>
      <a href="/docs/api/grid" style={{ color: '#000', fontWeight: 'bold' }}>
        See more &rarr;
      </a>
    </Notification>
  </Cell>
  <Cell>
    <Notification color="danger" textColor="black" fullHeight>
      <Title size="5" textColor="black">
        Layout
      </Title>
      <Tag color="dark" isRounded>
        6
      </Tag>
      <Paragraph mt="2" textColor="black">
        Page-level containers — hero, footer, section
      </Paragraph>
      <a
        href="/docs/api/layout/container"
        style={{ color: '#000', fontWeight: 'bold' }}
      >
        See more &rarr;
      </a>
    </Notification>
  </Cell>
</Grid>
```

Every Bulma class has a corresponding React component in the matching tier, so the mental model you already know from Bulma transfers directly.

---

## Elements

Foundational building blocks: typography, buttons, media, lists, data display, and feedback.

[Block](/docs/api/elements/block), [Box](/docs/api/elements/box), [Button](/docs/api/elements/button), [Buttons](/docs/api/elements/buttons), [Code](/docs/api/elements/code), [ColorSwatch](/docs/api/elements/colorswatch), [Content](/docs/api/elements/content), [CopyButton](/docs/api/elements/copybutton), [Delete](/docs/api/elements/delete), [DescriptionList](/docs/api/elements/descriptionlist), [Divider](/docs/api/elements/divider), [Emphasis](/docs/api/elements/emphasis), [Figure](/docs/api/elements/figure), [Icon](/docs/api/elements/icon), [IconButton](/docs/api/elements/iconbutton), [IconText](/docs/api/elements/icontext), [Image](/docs/api/elements/image), [Kbd](/docs/api/elements/kbd), [Link](/docs/api/elements/link), [LinkButton](/docs/api/elements/linkbutton), [ListItem](/docs/api/elements/listitem), [Loader](/docs/api/elements/loader), [Notification](/docs/api/elements/notification), [NumberFormatter](/docs/api/elements/numberformatter), [OrderedList](/docs/api/elements/orderedlist), [Paragraph](/docs/api/elements/paragraph), [Pre](/docs/api/elements/pre), [Progress](/docs/api/elements/progress), [QRCode](/docs/api/elements/qrcode), [RingProgress](/docs/api/elements/ringprogress), [Skeleton](/docs/api/elements/skeleton), [SkipLink](/docs/api/elements/skiplink), [Span](/docs/api/elements/span), [Stat](/docs/api/elements/stat), [Stats](/docs/api/elements/stats), [Strong](/docs/api/elements/strong), [SubTitle](/docs/api/elements/subtitle), [Table](/docs/api/elements/table), [Tag](/docs/api/elements/tag), [Tags](/docs/api/elements/tags), [Title](/docs/api/elements/title), [ToggleButton](/docs/api/elements/togglebutton), [UnorderedList](/docs/api/elements/unorderedlist)

```tsx live
<div>
  <Buttons>
    <Button color="primary">Primary</Button>
    <Button color="info" isOutlined>
      Info
    </Button>
    <Button color="success" isLight>
      Success
    </Button>
  </Buttons>
  <Progress value={65} max={100} color="primary" />
  <Tags mt="3">
    <Tag color="info">React</Tag>
    <Tag color="primary">Bulma</Tag>
    <Tag color="success">TypeScript</Tag>
    <Tag color="warning">Accessible</Tag>
  </Tags>
</div>
```

[Browse all Elements &rarr;](/docs/guides/library/elements)

---

## Components

Higher-level composed UI patterns: navigation, overlays, feedback, and interactive controls.

[Affix](/docs/api/components/affix), [Breadcrumb](/docs/api/components/breadcrumb), [Card](/docs/api/components/card), [Carousel](/docs/api/components/carousel), [CodeBlock](/docs/api/components/codeblock), [Collapse](/docs/api/components/collapse), [ColorModeSwitch](/docs/api/components/colormodeswitch), [ColorModeToggle](/docs/api/components/colormodetoggle), [Command](/docs/api/components/command), [DataTable](/docs/api/components/datatable), [Dialog](/docs/api/components/dialog), [Dropdown](/docs/api/components/dropdown), [EmptyState](/docs/api/components/emptystate), [EventCalendar](/docs/api/components/eventcalendar), [Lightbox](/docs/api/components/lightbox), [Loading](/docs/api/components/loading), [Menu](/docs/api/components/menu), [Message](/docs/api/components/message), [Modal](/docs/api/components/modal), [Navbar](/docs/api/components/navbar), [Pagination](/docs/api/components/pagination), [Panel](/docs/api/components/panel), [ScrollArea](/docs/api/components/scrollarea), [SegmentedControl](/docs/api/components/segmentedcontrol), [Sidebar](/docs/api/components/sidebar), [Steps](/docs/api/components/steps), [TableOfContents](/docs/api/components/tableofcontents), [Tabs](/docs/api/components/tabs), [Timeline](/docs/api/components/timeline), [Toast](/docs/api/components/toast), [Tooltip](/docs/api/components/tooltip), [Tour](/docs/api/components/tour), [TreeView](/docs/api/components/treeview)

```tsx live
<Columns>
  <Column>
    <Card>
      <Card.Content>
        <Title size="5">Dashboard</Title>
        <SubTitle size="6" textColor="grey">
          Analytics overview
        </SubTitle>
        <Progress value={72} max={100} color="info" />
      </Card.Content>
    </Card>
  </Column>
  <Column>
    <Card>
      <Card.Content>
        <Title size="5">Users</Title>
        <SubTitle size="6" textColor="grey">
          Manage accounts
        </SubTitle>
        <Progress value={45} max={100} color="success" />
      </Card.Content>
    </Card>
  </Column>
</Columns>
```

[Browse all Components &rarr;](/docs/guides/library/components)

---

## Form

Input controls for building accessible, flexible forms.

[Autocomplete](/docs/api/form/autocomplete), [Cascader](/docs/api/form/cascader), [Checkbox](/docs/api/form/checkbox), [CheckboxCard](/docs/api/form/checkboxcard), [Checkboxes](/docs/api/form/checkboxes), [ColorInput](/docs/api/form/colorinput), [ColorPicker](/docs/api/form/colorpicker), [Combobox](/docs/api/form/combobox), [Control](/docs/api/form/control), [Dropzone](/docs/api/form/dropzone), [Field](/docs/api/form/field), [Fieldset](/docs/api/form/fieldset), [File](/docs/api/form/file), [Input](/docs/api/form/input), [Numberinput](/docs/api/form/numberinput), [PasswordInput](/docs/api/form/passwordinput), [PinInput](/docs/api/form/pininput), [Radio](/docs/api/form/radio), [RadioCard](/docs/api/form/radiocard), [Radios](/docs/api/form/radios), [Rate](/docs/api/form/rate), [Select](/docs/api/form/select), [Slider](/docs/api/form/slider), [Switch](/docs/api/form/switch), [Taginput](/docs/api/form/taginput), [TextArea](/docs/api/form/textarea), [TreeSelect](/docs/api/form/treeselect)

`Input`, `Select`, and `TextArea` accept `label`, icon, and `message` props to auto-wrap with `Field` + `Control`. For complex layouts, use the raw `InputBase`, `SelectBase`, and `TextAreaBase` primitives.

For validation and form state, the [Forms guide](./forms/index.md) binds these controls to React Hook Form and zod.

```tsx live
function FormShowcase() {
  const [on, setOn] = React.useState(true);
  return (
    <Columns>
      <Column>
        <Field label="Name">
          <Input placeholder="Jane Doe" />
        </Field>
      </Column>
      <Column>
        <Field label="Role">
          <Select>
            <option>Developer</option>
            <option>Designer</option>
            <option>Manager</option>
          </Select>
        </Field>
      </Column>
      <Column isNarrow>
        <Field label="Active">
          <Switch
            checked={on}
            onChange={e => setOn(e.target.checked)}
            color="success"
            isRounded
          >
            {on ? 'Yes' : 'No'}
          </Switch>
        </Field>
      </Column>
    </Columns>
  );
}
```

[Browse all Form components &rarr;](/docs/guides/library/form)

---

## Columns & Grid

:::info Two layout systems
**Columns** is Bulma's classic 12-column flexbox system — great for most layouts. **Grid** is the new CSS-grid system in Bulma v1 — ideal for complex, auto-responsive layouts.
:::

**Columns** — classic flexbox:

```tsx live
<Columns>
  <Column size="one-quarter">
    <Notification color="primary" textAlign="centered">
      1/4
    </Notification>
  </Column>
  <Column>
    <Notification color="link" textAlign="centered">
      Auto
    </Notification>
  </Column>
  <Column size="one-quarter">
    <Notification color="primary" textAlign="centered">
      1/4
    </Notification>
  </Column>
</Columns>
```

**Grid** — CSS-grid with auto-responsive cells:

```tsx live
<Grid minCol={8} gap={3}>
  <Cell>
    <Notification color="success" textAlign="centered">
      1
    </Notification>
  </Cell>
  <Cell colSpan={2}>
    <Notification color="warning" textAlign="centered">
      span 2
    </Notification>
  </Cell>
  <Cell>
    <Notification color="success" textAlign="centered">
      3
    </Notification>
  </Cell>
  <Cell>
    <Notification color="info" textAlign="centered">
      4
    </Notification>
  </Cell>
  <Cell>
    <Notification color="info" textAlign="centered">
      5
    </Notification>
  </Cell>
</Grid>
```

[View Columns API &rarr;](/docs/api/columns) &nbsp;|&nbsp; [View Grid API &rarr;](/docs/api/grid)

---

## Layout

Page-level structural primitives.

[AppFrame](/docs/api/layout/appframe), [Center](/docs/api/layout/center), [Container](/docs/api/layout/container), [Flex](/docs/api/layout/flex), [Footer](/docs/api/layout/footer), [Group](/docs/api/layout/group), [Hero](/docs/api/layout/hero), [Level](/docs/api/layout/level), [Media](/docs/api/layout/media), [Section](/docs/api/layout/section), [Splitter](/docs/api/layout/splitter), [Stack](/docs/api/layout/stack)

```tsx live
<Hero color="info" size="small">
  <Hero.Body>
    <Title>Hero Banner</Title>
    <SubTitle>Page-level layout components give your app structure.</SubTitle>
  </Hero.Body>
</Hero>
```

[View Layout API &rarr;](/docs/api/layout/container)

---

## Helpers

Utilities for working with Bulma classes and configuration:

- **useBulmaClasses** — a React hook that converts helper props into Bulma class strings
- **classNames** — a class-merging utility
- **Theme** — a component that injects Bulma CSS variables for local or global theming
- **ConfigProvider** — a context provider for global settings like class prefix and icon library

[View Helpers API &rarr;](/docs/api/helpers/usebulmaclasses)

---

## Charts

Recharts' charts drawn with Bulma's colors, from a package of its own,
`@allxsmith/bestax-charts`, with a legend that hides and shows series and a data table that
screen readers read.

[AreaChart](/docs/api/charts/areachart), [BarChart](/docs/api/charts/barchart), [CandlestickChart](/docs/api/charts/candlestickchart), [ChoroplethChart](/docs/api/charts/choroplethchart), [ComposedChart](/docs/api/charts/composedchart), [FunnelChart](/docs/api/charts/funnelchart), [Heatmap](/docs/api/charts/heatmap), [LineChart](/docs/api/charts/linechart), [PieChart](/docs/api/charts/piechart), [RadarChart](/docs/api/charts/radarchart), [RadialBarChart](/docs/api/charts/radialbarchart), [Sankey](/docs/api/charts/sankey), [ScatterChart](/docs/api/charts/scatterchart), [SunburstChart](/docs/api/charts/sunburstchart), [Treemap](/docs/api/charts/treemap)

[Read the Charts guide &rarr;](./charts/index.md)

---

## AI kit

Components and hooks for the interface of an AI app, from a package of its own,
`@allxsmith/bestax-ai`: a markdown renderer that streams a model's reply in and never renders it as
HTML, the messages, thread, composer and file cards of a chat, a thinking mark that animates your
logo, and hooks that hold a chat through your own server route and the list of conversations beside
it.

[ChatEntry](/docs/api/ai/chatentry), [ChatThread](/docs/api/ai/chatthread), [Composer](/docs/api/ai/composer), [FileCard](/docs/api/ai/filecard), [Markdown](/docs/api/ai/markdown), [ThinkingMark](/docs/api/ai/thinkingmark), [useChat](/docs/api/ai/usechat), [useConvos](/docs/api/ai/useconvos)

[Read the AI kit guide &rarr;](./ai.md) &nbsp;|&nbsp; [View the AI kit API &rarr;](/docs/api/ai/overview)

---

## Forms

Validation and form state for the controls in [Form](#form), from a package of its own,
`@allxsmith/bestax-forms`. It binds React Hook Form to each control, checks the values with zod or
any other Standard Schema validator, and shows a field's error on its control. An error for the
whole form has no control, so your app shows that one.

[Form](/docs/api/forms/form), [FormField](/docs/api/forms/formfield), [FormSubmit](/docs/api/forms/formsubmit), [useForm](/docs/api/forms/useform), [useFormField](/docs/api/forms/useformfield), [FormInput](/docs/api/forms/forminput), [FormTextArea](/docs/api/forms/formtextarea), [FormPasswordInput](/docs/api/forms/formpasswordinput), [FormPinInput](/docs/api/forms/formpininput), [FormAutocomplete](/docs/api/forms/formautocomplete), [FormCheckbox](/docs/api/forms/formcheckbox), [FormCheckboxes](/docs/api/forms/formcheckboxes), [FormCheckboxCard](/docs/api/forms/formcheckboxcard), [FormSwitch](/docs/api/forms/formswitch), [FormRadios](/docs/api/forms/formradios), [FormSelect](/docs/api/forms/formselect), [FormCombobox](/docs/api/forms/formcombobox), [FormTreeSelect](/docs/api/forms/formtreeselect), [FormCascader](/docs/api/forms/formcascader), [FormNumberinput](/docs/api/forms/formnumberinput), [FormSlider](/docs/api/forms/formslider), [FormRate](/docs/api/forms/formrate), [FormDateInput](/docs/api/forms/formdateinput), [FormDateRangeInput](/docs/api/forms/formdaterangeinput), [FormMultiDateInput](/docs/api/forms/formmultidateinput), [FormTimeInput](/docs/api/forms/formtimeinput), [FormTimeRangeInput](/docs/api/forms/formtimerangeinput), [FormDateTimeInput](/docs/api/forms/formdatetimeinput), [FormTimeGrid](/docs/api/forms/formtimegrid), [FormColorInput](/docs/api/forms/formcolorinput), [FormColorPicker](/docs/api/forms/formcolorpicker), [FormTaginput](/docs/api/forms/formtaginput), [FormFile](/docs/api/forms/formfile), [FormDropzone](/docs/api/forms/formdropzone)

[Read the Forms guide &rarr;](./forms/index.md) &nbsp;|&nbsp; [See the form recipes &rarr;](./forms/recipes/index.md)

---

## Extras — free forever

:::tip 🍺 Free as in beer
Every component in this library — including all extras — is free and always will be. No premium tier, no paywall.
:::

Beyond the core Bulma wrappers, bestax-bulma ships additional components that fill gaps where Bulma doesn't provide a built-in solution:

| Category       | Extras                                                                                                                                                                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Components** | Affix, Avatar, Avatars, Badge, Carousel, CodeBlock, Collapse, Collapses, Command, ContextMenu, DataTable, Dialog, EmptyState, EventCalendar, FloatButton, FloatButtons, HoverCard, Lightbox, Loading, Popover, Reveal, ScrollArea, Sidebar, Steps, TableOfContents, Timeline, Toast, Tooltip, Tour, TreeView          |
| **Form**       | Autocomplete, Calendar, Cascader, CheckboxCard, ColorInput, ColorPicker, Combobox, DateInput, DateRangeInput, DateTimeInput, DateTimeRangeInput, Dropzone, Fieldset, MultiDateInput, Numberinput, PasswordInput, PinInput, RadioCard, Rate, Slider, Switch, Taginput, TimeGrid, TimeInput, TimeRangeInput, TreeSelect |
| **Elements**   | ColorSwatch, DescriptionList, IconButton, Kbd, LinkButton, NumberFormatter, QRCode, RingProgress, SkipLink, Stat, Stats                                                                                                                                                                                                       |
| **Layout**     | AppFrame, Center, Flex, Group, Splitter, Stack                                                                                                                                                                                                                                                                        |

The extras that need styles include purpose-built SCSS that follows Bulma v1's CSS-variable conventions, so they theme and customise exactly like native Bulma components. They're bundled into `bestax.css` — no separate import needed.
