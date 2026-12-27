---
title: Components
sidebar_label: Components
sidebar_position: 3
---

# Components

The **Components** section provides higher-level, composable UI building blocks for your Bulma React applications. These components combine Bulma's styles and patterns with React flexibility, offering navigation, layout, feedback, and interactive controls. Each component supports Bulma's utility props for color, spacing, and accessibility, making it easy to build robust, consistent interfaces.

---

## Navigation

### Breadcrumb

A Bulma-styled breadcrumb navigation for showing the user's location in the app. [View full documentation.](../../api/components/breadcrumb.md)

```tsx live
<Breadcrumb>
  <li>
    <a href="#">
      <Icon name="fas fa-home" /> Home
    </a>
  </li>
  <li>
    <a href="#">
      <Icon name="fas fa-folder" /> Category
    </a>
  </li>
  <li className="is-active">
    <a href="#" aria-current="page">
      <Icon name="fas fa-file" /> Item
    </a>
  </li>
</Breadcrumb>
```

---

### Navbar

A responsive navigation bar with support for branding, menus, dropdowns, and more. [View full documentation.](../../api/components/navbar.md)

```tsx live
<Navbar>
  <Navbar.Brand>
    <Navbar.Item href="#">
      <img src="/img/logo.svg" alt="Logo" />
    </Navbar.Item>
    <Navbar.Burger active={false} onClick={() => {}} />
  </Navbar.Brand>
  <Navbar.Menu active={false}>
    <Navbar.Start>
      <Navbar.Item href="#">Home</Navbar.Item>
      <Navbar.Item href="#">Docs</Navbar.Item>
      <Navbar.Item href="#">About</Navbar.Item>
    </Navbar.Start>
    <Navbar.End>
      <Navbar.Item href="#">Login</Navbar.Item>
    </Navbar.End>
  </Navbar.Menu>
</Navbar>
```

---

### Tabs

A flexible tab system for navigation, or for switching between views in place. This example is navigation: a link in each `Tabs.Item`, with the current one marked `aria-current="page"`. Tabs that switch views in place are built from `Tabs.Tab` and `Tabs.Content`. [View full documentation.](../../api/components/tabs.md)

```tsx live
<Tabs align="centered">
  <ul>
    <Tabs.Item active>
      <a href="#home" aria-current="page">
        Home
      </a>
    </Tabs.Item>
    <Tabs.Item>
      <a href="#profile">Profile</a>
    </Tabs.Item>
    <Tabs.Item>
      <a href="#settings">Settings</a>
    </Tabs.Item>
  </ul>
</Tabs>
```

---

### SegmentedControl

A row of buttons where only one can be on, for switching a view or picking a setting that applies right away, like a list or grid above a gallery. A screen reader hears a radio group, and the arrow keys move the check. [View full documentation.](../../api/components/segmentedcontrol.md)

```tsx live
<SegmentedControl aria-label="View" defaultValue="grid">
  <SegmentedControl.Segment value="list">List</SegmentedControl.Segment>
  <SegmentedControl.Segment value="grid">Grid</SegmentedControl.Segment>
  <SegmentedControl.Segment value="board">Board</SegmentedControl.Segment>
</SegmentedControl>
```

---

### ColorModeToggle

One icon button that switches the page between light and dark, and remembers the choice. It changes the whole page, so there's no live example here. [Try it in Storybook](https://bestax.io/storybook/?path=/story/components-colormodetoggle--default), or [view full documentation.](../../api/components/colormodetoggle.md)

```tsx
<ColorModeToggle />
```

---

### ColorModeSwitch

Light, dark and system as three segments, for a footer or a settings page, with System following the OS. It changes the whole page, so there's no live example here. [Try it in Storybook](https://bestax.io/storybook/?path=/story/components-colormodeswitch--default), or [view full documentation.](../../api/components/colormodeswitch.md)

```tsx
<ColorModeSwitch />
```

---

### Steps

Multi-step progress indicator for wizard flows. Supports horizontal and vertical layouts with customizable markers. [View full documentation.](../../api/components/steps.md)

```tsx live
function StepsExample() {
  const [step, setStep] = React.useState(1);
  return (
    <div>
      <Steps
        value={step}
        items={[
          { label: 'Account', clickable: true },
          { label: 'Profile', clickable: true },
          { label: 'Confirm', clickable: true },
        ]}
        onStepClick={setStep}
        color="primary"
      />
      <div className="buttons mt-4">
        <Button
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
        >
          Previous
        </Button>
        <Button
          onClick={() => setStep(Math.min(2, step + 1))}
          disabled={step === 2}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
```

---

### Timeline

A list of events in the order they happened, each with a marker on a line down the side: an order's history, a ticket's activity or a changelog, or with `active`, something moving along on its own, with each state read out as words. [View full documentation.](../../api/components/timeline.md)

```tsx live
<Timeline titleAs="h3" active={2} pending="Out for delivery">
  <Timeline.Item title="Order placed" time="12 October" dateTime="2026-10-12" />
  <Timeline.Item title="Packed" time="13 October" dateTime="2026-10-13" />
  <Timeline.Item title="Shipped" time="14 October" dateTime="2026-10-14">
    Left the warehouse in Leeds.
  </Timeline.Item>
</Timeline>
```

---

### ScrollArea

A box whose content scrolls inside it, on the browser's own scrollbars made thin and colored from Bulma's tokens, which a keyboard user can tab to and scroll while it overflows. [View full documentation.](../../api/components/scrollarea.md)

```tsx live
<ScrollArea height={140} aria-label="Release notes" hasFade className="box p-0">
  <Content p="4">
    <p>Search now matches tags as well as titles.</p>
    <p>Exports include the time zone.</p>
    <p>A CSV export keeps the column order you set in the table.</p>
    <p>A new dashboard, with the numbers you check most at the top.</p>
  </Content>
</ScrollArea>
```

---

### TableOfContents

A long page's sections as links in Bulma's menu look, marking the one being read; this one lists every component under Navigation on this page. [View full documentation.](../../api/components/tableofcontents.md)

```tsx live
<TableOfContents
  offset={68}
  labels={{ title: 'Navigation components' }}
  items={[
    { id: 'breadcrumb', label: 'Breadcrumb' },
    { id: 'navbar', label: 'Navbar' },
    { id: 'tabs', label: 'Tabs' },
    { id: 'segmentedcontrol', label: 'SegmentedControl' },
    { id: 'colormodetoggle', label: 'ColorModeToggle' },
    { id: 'colormodeswitch', label: 'ColorModeSwitch' },
    { id: 'steps', label: 'Steps' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'scrollarea', label: 'ScrollArea' },
    { id: 'tableofcontents', label: 'TableOfContents' },
    { id: 'pagination', label: 'Pagination' },
  ]}
/>
```

---

### Pagination

A flexible, composable pagination navigation for lists or multi-page content. [View full documentation.](../../api/components/pagination.md)

```tsx live
<Pagination>
  <Pagination.List>
    <Pagination.Link href="#previous" aria-label="Previous page">
      &laquo;
    </Pagination.Link>
    <Pagination.Link active href="#page-1">
      1
    </Pagination.Link>
    <Pagination.Link href="#page-2">2</Pagination.Link>
    <Pagination.Link href="#page-3">3</Pagination.Link>
    <Pagination.Ellipsis />
    <Pagination.Link href="#page-10">10</Pagination.Link>
    <Pagination.Link href="#next" aria-label="Next page">
      &raquo;
    </Pagination.Link>
  </Pagination.List>
</Pagination>
```

---

## Content

### Card

A Bulma-styled card with optional header, image, content, and footer. [View full documentation.](../../api/components/card.md)

```tsx live
<Card
  header="Card Header"
  image="/img/carousel/carousel-banner-1-4by3.jpg"
  imageAlt="Vibrant galaxy with purple and gold tones"
  footer={[
    <span key="save" className="card-footer-item">
      Save
    </span>,
    <span key="cancel" className="card-footer-item">
      Cancel
    </span>,
  ]}
>
  Card content goes here.
</Card>
```

---

### Panel

A vertical panel block for lists, filters, or grouped actions. [View full documentation.](../../api/components/panel.md)

```tsx live
<Panel aria-labelledby="panel-guide-figures">
  <Panel.Heading id="panel-guide-figures">Revolutionary Figures</Panel.Heading>
  <Panel.InputBlock placeholder="Search figures" />
  <Panel.Tabs>
    <a href="#all" className="is-active" aria-current="true">
      All
    </a>
    <a href="#patriots">Patriots</a>
    <a href="#loyalists">Loyalists</a>
    <a href="#battles">Battles</a>
    <a href="#documents">Documents</a>
  </Panel.Tabs>
  <Panel.Block href="#george-washington" active>
    <Panel.Icon>
      <i className="fas fa-user" aria-hidden="true"></i>
    </Panel.Icon>
    George Washington
  </Panel.Block>
  <Panel.Block href="#alexander-hamilton">
    <Panel.Icon>
      <i className="fas fa-user" aria-hidden="true"></i>
    </Panel.Icon>
    Alexander Hamilton
  </Panel.Block>
  <Panel.Block href="#benedict-arnold">
    <Panel.Icon>
      <i className="fas fa-user" aria-hidden="true"></i>
    </Panel.Icon>
    Benedict Arnold
  </Panel.Block>
</Panel>
```

---

### Carousel

Image/content slider with navigation arrows and indicators. Supports auto-play, drag navigation, several items in view at once, and customizable styles. [View full documentation.](../../api/components/carousel.md)

```tsx live
<Carousel ariaLabel="Night sky photos" indicatorStyle="lines" arrowHover>
  <CarouselItem>
    <div style={{ position: 'relative' }}>
      <img
        src="/img/carousel/carousel-banner-1.jpg"
        alt="Vibrant galaxy with purple and gold tones"
        style={{
          width: '100%',
          height: '320px',
          objectFit: 'cover',
          display: 'block',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)',
          display: 'flex',
          alignItems: 'flex-end',
          padding: '2rem',
        }}
      >
        <SubTitle textColor="white">Galaxy Horizon</SubTitle>
      </div>
    </div>
  </CarouselItem>
  <CarouselItem>
    <div style={{ position: 'relative' }}>
      <img
        src="/img/carousel/carousel-banner-2.jpg"
        alt="Milky Way over silhouetted mountains"
        style={{
          width: '100%',
          height: '320px',
          objectFit: 'cover',
          display: 'block',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)',
          display: 'flex',
          alignItems: 'flex-end',
          padding: '2rem',
        }}
      >
        <SubTitle textColor="white">Night Sky Vista</SubTitle>
      </div>
    </div>
  </CarouselItem>
  <CarouselItem>
    <div style={{ position: 'relative' }}>
      <img
        src="/img/carousel/carousel-banner-3.jpg"
        alt="Starry night sky over mountain silhouettes"
        style={{
          width: '100%',
          height: '320px',
          objectFit: 'cover',
          display: 'block',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)',
          display: 'flex',
          alignItems: 'flex-end',
          padding: '2rem',
        }}
      >
        <SubTitle textColor="white">Starry Night</SubTitle>
      </div>
    </div>
  </CarouselItem>
</Carousel>
```

---

### Collapse

Expandable/collapsible content panels with smooth animation. Works in controlled or uncontrolled mode. [View full documentation.](../../api/components/collapse.md)

```tsx live
<Collapse
  bordered
  trigger={
    <Block p="3">
      <Strong>Click to expand</Strong>
    </Block>
  }
>
  <Block p="3">
    <p>This content is revealed when the collapse is opened.</p>
    <p>Click the header again to hide it.</p>
  </Block>
</Collapse>
```

---

### Collapses

Groups `Collapse` items into an accordion that keeps one item open at a time, or any number with `multiple`, addressing items by index like `Tabs`. [View full documentation.](../../api/components/collapses.md)

```tsx live
<Collapses defaultValue={0}>
  <Collapse
    bordered
    trigger={
      <Block p="4">
        <Strong>Shipping</Strong>
      </Block>
    }
  >
    <Paragraph p="4">
      Orders leave the warehouse within two business days.
    </Paragraph>
  </Collapse>
  <Collapse
    bordered
    trigger={
      <Block p="4">
        <Strong>Returns</Strong>
      </Block>
    }
  >
    <Paragraph p="4">
      Send anything back within 30 days for a full refund.
    </Paragraph>
  </Collapse>
</Collapses>
```

---

### TreeView

A tree of items you browse and pick from, the way a file explorer works: one tab stop, the arrow keys to move, Right and Left to open and close, and one item picked or any number checked. It's for data with folders in it, not site navigation, which is `Menu`'s job. [View full documentation.](../../api/components/treeview.md)

```tsx live
<TreeView
  aria-label="Files"
  selectionMode="single"
  defaultSelected="src/index.ts"
  defaultExpanded={['src']}
>
  <TreeView.Item value="src" label="src" icon="folder">
    <TreeView.Item value="src/index.ts" label="index.ts" icon="file" />
    <TreeView.Item value="src/App.tsx" label="App.tsx" icon="file" />
  </TreeView.Item>
  <TreeView.Item value="package.json" label="package.json" icon="file" />
</TreeView>
```

---

### DataTable

A table of records people can sort, search, page through and pick rows from, rendered with the `Table` parts, `Checkbox` and `Pagination`. Give it `columns` and `data`, and `useDataTable` runs the same table for markup of your own. [View full documentation.](../../api/components/datatable.md)

```tsx live
<DataTable
  caption="Users"
  columns={[
    { id: 'name', header: 'Name', sortable: true, isRowHeader: true },
    { id: 'role', header: 'Role', sortable: true },
  ]}
  data={[
    { id: 'u1', name: 'Ada Lovelace', role: 'Admin' },
    { id: 'u2', name: 'Alan Turing', role: 'Editor' },
    { id: 'u3', name: 'Grace Hopper', role: 'Viewer' },
  ]}
  selectionMode="multiple"
  hasSearch
  isFullwidth
/>
```

---

### CodeBlock

A block of code under a header with its language and a copy button, rendered through `Pre`, with line numbers, highlighted and diff lines, a wrap toggle, a maximum height and a "Show more" button for long code. A highlighter you pass colors its tokens from Bulma's colors, rendering them as text, never as HTML, and while the code streams in it tokenizes only the lines that arrive when the highlighter's `tokenize` returns a `state`, and the whole block each time when it doesn't. [View full documentation.](../../api/components/codeblock.md)

```tsx live
<CodeBlock
  title="greet.js"
  language="js"
  showLineNumbers
  removedLines={[2]}
  addedLines={[3]}
  code={`function greet(name) {
  return 'Hello ' + name;
  return \`Hello \${name}\`;
}`}
/>
```

---

### Reveal

Animates content into view as it scrolls onto screen, powered by IntersectionObserver. Supports cascading children and respects `prefers-reduced-motion`. [View full documentation.](../../api/components/reveal.md)

```tsx live
<Reveal animation="fade-up" cascade>
  <Box>This box fades up as it scrolls into view.</Box>
  <Box>Then this one follows.</Box>
  <Box>And this one finishes the cascade.</Box>
</Reveal>
```

---

## Media

### Avatar

A person/entity image primitive that falls back to initials, then an icon, when no image is available. Supports sizes, shapes, and rendering as a link. [View full documentation.](../../api/components/avatar.md)

```tsx live
<Avatars spaced>
  <Avatar src="https://github.com/allxsmith.png" name="Al Smith" size="64x64" />
  <Avatar name="Grace Hopper" size="64x64" />
  <Avatar name="Katherine Johnson" size="64x64" shape="square" />
</Avatars>
```

---

### Avatars

An overlapping (or `spaced`) group of `Avatar`s that clamps to `max` and renders the overflow as a single `+N` surplus avatar. [View full documentation.](../../api/components/avatars.md)

```tsx live
<Avatars max={3}>
  <Avatar name="Ada Lovelace" />
  <Avatar name="Grace Hopper" />
  <Avatar name="Katherine Johnson" />
  <Avatar name="Dorothy Vaughan" />
  <Avatar name="Mary Jackson" />
</Avatars>
```

---

### Lightbox

Images shown one at a time in a modal viewer, opened from a `Lightbox.Trigger` button around each thumbnail, with previous and next, a counter, captions and zoom, and focus back on the thumbnail when it closes. [View full documentation.](../../api/components/lightbox.md)

```tsx live
function example() {
  const photos = [
    {
      src: '/img/carousel/carousel-banner-1.jpg',
      alt: 'Vibrant galaxy with purple and gold tones',
    },
    {
      src: '/img/carousel/carousel-banner-2.jpg',
      alt: 'Milky Way over silhouetted mountains',
    },
    {
      src: '/img/carousel/carousel-banner-3.jpg',
      alt: 'Starry night sky over mountain silhouettes',
    },
  ];

  return (
    <Lightbox items={photos}>
      <Columns isMobile>
        {photos.map((photo, i) => (
          <Column key={photo.src} size="one-third">
            <Lightbox.Trigger index={i}>
              <Image as="div" src={photo.src} alt={photo.alt} size="4by3" />
            </Lightbox.Trigger>
          </Column>
        ))}
      </Columns>
    </Lightbox>
  );
}
```

---

## Overlays

### Modal

An empty, accessible overlay for arbitrary content — for a ready-made confirm or alert, use [`Dialog`](../../api/components/dialog.md) instead. [View full documentation.](../../api/components/modal.md)

```tsx live
function example() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button color="success" onClick={() => setOpen(true)}>
        Show Modal
      </Button>
      <Modal
        active={open}
        onClose={() => setOpen(false)}
        modalCardTitle="Modal Card Title"
        modalCardFoot={
          <Buttons>
            <Button color="primary">Save</Button>
            <Button color="warning">Cancel</Button>
          </Buttons>
        }
      >
        Modal card body content goes here...
      </Modal>
    </>
  );
}
```

---

### Dialog

Confirmation and alert dialogs with customizable actions. Supports different types with matching icons. [View full documentation.](../../api/components/dialog.md)

```tsx live
function DialogExample() {
  const [showDialog, setShowDialog] = React.useState(false);
  return (
    <div>
      <Button color="danger" onClick={() => setShowDialog(true)}>
        Delete Item
      </Button>
      <Dialog
        isOpen={showDialog}
        title="Delete Item?"
        message="This action cannot be undone."
        type="danger"
        confirmText="Delete"
        onConfirm={() => setShowDialog(false)}
        onCancel={() => setShowDialog(false)}
      />
    </div>
  );
}
```

---

### Popover

A click-to-open panel of interactive content anchored to its trigger, such as a filter form or a set of share options. It's a non-modal dialog that takes focus on open and hands it back to the trigger on close. [View full documentation.](../../api/components/popover.md)

```tsx live
<Popover trigger={<Button>Filters</Button>}>
  <Popover.Header>Filter rows</Popover.Header>
  <Popover.Body>
    <Checkboxes defaultValue={['open']}>
      <Checkbox value="open">Open</Checkbox>
      <Checkbox value="closed">Closed</Checkbox>
    </Checkboxes>
  </Popover.Body>
  <Popover.Footer>
    <Popover.Close color="primary">Done</Popover.Close>
  </Popover.Footer>
</Popover>
```

---

### HoverCard

A card that previews what's behind a link or a button while the pointer rests on it or keyboard focus is on it, such as a person's avatar and team on a username. The pointer can move onto the card and Escape closes it. A touch screen opens it only with `openOnTap`, for a trigger with no tap action of its own. [View full documentation.](../../api/components/hovercard.md)

```tsx live
<HoverCard trigger={<Link href="#ada">Ada Lovelace</Link>}>
  <Media>
    <Media.Left>
      <Avatar name="Ada Lovelace" size="48x48" />
    </Media.Left>
    <Media.Content>
      <Title as="p" size="6">
        Ada Lovelace
      </Title>
      <SubTitle as="p" size="6">
        Analytical Engine team
      </SubTitle>
      <Link href="#profile">View profile</Link>
    </Media.Content>
  </Media>
</HoverCard>
```

---

### Sidebar

Slide-out navigation panel from left or right. Supports overlay, custom width, and keyboard navigation. [View full documentation.](../../api/components/sidebar.md)

:::tip Live Preview Only
The `inline` prop and wrapper `<div>` with positioning styles are only needed to display this component within the docs preview. **Do not copy them** — in your app, `Sidebar` renders via a portal automatically.
:::

```tsx live
function SidebarExample() {
  const [isOpen, setIsOpen] = React.useState(false);
  return (
    <div style={{ position: 'relative', height: 280, overflow: 'hidden' }}>
      <Button color="primary" onClick={() => setIsOpen(true)}>
        Open Sidebar
      </Button>
      <Sidebar
        inline
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        style={{ position: 'absolute' }}
        aria-labelledby="sidebar-title-navigation"
      >
        <Sidebar.Header>
          <Sidebar.Title id="sidebar-title-navigation">
            Navigation
          </Sidebar.Title>
          <Sidebar.Close onClick={() => setIsOpen(false)} />
        </Sidebar.Header>
        <Sidebar.Body>
          <Menu>
            <Menu.Label>Pages</Menu.Label>
            <Menu.List>
              <Menu.Item active href="#home">
                Home
              </Menu.Item>
              <Menu.Item href="#products">Products</Menu.Item>
              <Menu.Item href="#services">Services</Menu.Item>
              <Menu.Item href="#contact">Contact</Menu.Item>
            </Menu.List>
          </Menu>
        </Sidebar.Body>
        <Sidebar.Footer>
          <Paragraph textSize="7" textColor="grey">
            © 2026 Company Name
          </Paragraph>
        </Sidebar.Footer>
      </Sidebar>
    </div>
  );
}
```

---

### Loading

Full-page or container loading overlay with spinner. Supports cancel functionality and custom messages. [View full documentation.](../../api/components/loading.md)

:::tip
The wrapper `<div>` is the positioned container the overlay covers. In your app, render `Loading` directly inside the element it should cover and give that element `position: relative`, or pass `isFullPage` to cover the whole page.
:::

```tsx live
function LoadingExample() {
  const [isLoading, setIsLoading] = React.useState(false);
  return (
    <div
      style={{
        position: 'relative',
        height: '150px',
        border: '1px dashed #ccc',
      }}
    >
      <Button onClick={() => setIsLoading(!isLoading)}>Toggle Loading</Button>
      <Loading
        active={isLoading}
        canCancel
        onCancel={() => setIsLoading(false)}
      >
        Loading data...
      </Loading>
    </div>
  );
}
```

---

### Affix

Content fixed to a corner of the screen while the page scrolls under it, such as a floating button, a chat launcher or a feedback tab, kept clear of a phone's home indicator. It sits over the page's content and under its navbar, static or fixed, its menus, popovers, the Sidebar, the modals, Tooltip and Toast. It's fixed to the browser window, so show it and look at the bottom-left corner. [View full documentation.](../../api/components/affix.md)

```tsx live
function example() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(!shown)}>
        {shown ? 'Hide the feedback tab' : 'Show the feedback tab'}
      </Button>
      {shown && (
        <Affix position="bottom-left">
          <Button color="primary">Feedback</Button>
        </Affix>
      )}
    </>
  );
}
```

---

### FloatButton

A round icon button that floats in a corner of the screen, with its name as a tooltip, for the screen's main action. `FloatButton.SpeedDial` opens a few related actions, and `FloatButton.BackToTop` takes a long page back to the top and moves focus there. It's fixed to the browser window, so show it and look at the bottom-left corner. [View full documentation.](../../api/components/floatbutton.md)

```tsx live
function example() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(!shown)}>
        {shown ? 'Hide the speed dial' : 'Show the speed dial'}
      </Button>
      {shown && (
        <FloatButton.SpeedDial
          aria-label="Create"
          icon="plus"
          color="primary"
          position="bottom-left"
        >
          <FloatButton aria-label="Note" icon="note-sticky" />
          <FloatButton aria-label="Task" icon="check" />
        </FloatButton.SpeedDial>
      )}
    </>
  );
}
```

---

### FloatButtons

Several float buttons stacked in one corner, top to bottom in the order you write them, so none covers another. [View full documentation.](../../api/components/floatbuttons.md)

```tsx live
function example() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(!shown)}>
        {shown ? 'Hide the stack' : 'Show the stack'}
      </Button>
      {shown && (
        <FloatButtons position="bottom-left">
          <FloatButton aria-label="Help" icon="question" />
          <FloatButton aria-label="New message" icon="pen" color="primary" />
        </FloatButtons>
      )}
    </>
  );
}
```

---

### Tour

A walk through an interface, one element at a time: each `Tour.Step` is a dialog pointing at its `target`, over a dimmed page with a spotlight on the target, or without the overlay as a non-modal dialog that leaves the page usable. Done on the last step calls `onFinish`, apart from Skip and Escape. [View full documentation.](../../api/components/tour.md)

```tsx live
function TourExample() {
  const [open, setOpen] = React.useState(false);
  const filtersRef = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <Buttons>
        <Button ref={filtersRef}>Filters</Button>
        <Button color="primary" onClick={() => setOpen(true)}>
          Take the tour
        </Button>
      </Buttons>
      <Tour open={open} onOpenChange={setOpen}>
        <Tour.Step title="Welcome">A quick look around the list.</Tour.Step>
        <Tour.Step target={filtersRef} title="Filters">
          The Filters button narrows the list by status and owner.
        </Tour.Step>
      </Tour>
    </>
  );
}
```

---

## Menus

### Menu

A vertical navigation menu for sidebars, dashboards, or grouped navigation, with `Menu.Section` for groups of links that open and close. [View full documentation.](../../api/components/menu.md)

```tsx live
<Menu style={{ maxWidth: 300 }}>
  <Menu.Label>General</Menu.Label>
  <Menu.List>
    <Menu.Item href="#dashboard">Dashboard</Menu.Item>
    <Menu.Item href="#customers">Customers</Menu.Item>
  </Menu.List>
  <Menu.Label>Administration</Menu.Label>
  <Menu.List>
    <Menu.Item href="#team-settings">Team Settings</Menu.Item>
    <Menu.Item active href="#manage-your-team">
      Manage Your Team
    </Menu.Item>
  </Menu.List>
</Menu>
```

---

### Dropdown

A versatile dropdown menu for navigation, actions, or pop-up lists. [View full documentation.](../../api/components/dropdown.md)

```tsx live
<Dropdown label="Dropdown Menu">
  <Dropdown.Item>First Item</Dropdown.Item>
  <Dropdown.Item>Second Item</Dropdown.Item>
  <Dropdown.Divider />
  <Dropdown.Item>Third Item</Dropdown.Item>
  <Dropdown.Item>Fourth Item</Dropdown.Item>
  <Dropdown.Item>Fifth Item</Dropdown.Item>
</Dropdown>
```

---

### ContextMenu

A menu of actions that opens where you right-click an element, such as a table row or a card, or long press it on a touch screen. Its items are `Dropdown`'s, and its actions need a visible way in as well, such as a `Dropdown` on the same row. [View full documentation.](../../api/components/contextmenu.md)

```tsx live
<ContextMenu
  aria-label="Actions for report.pdf"
  trigger={
    <Box tabIndex={0} p="6" textAlign="centered">
      report.pdf: right-click here, or long press on a touch screen
    </Box>
  }
>
  <ContextMenu.Item as="button">Rename</ContextMenu.Item>
  <ContextMenu.Item as="button">Duplicate</ContextMenu.Item>
  <ContextMenu.Divider />
  <ContextMenu.Item as="button" color="danger">
    Delete
  </ContextMenu.Item>
</ContextMenu>
```

---

### Command

A search field over a list of things to do, which narrows as you type and runs the top match on Enter. It's inline, and `Command.Dialog` is a command palette in a modal, with a `shortcut` such as `"mod+k"` that opens it. [View full documentation.](../../api/components/command.md)

```tsx live
<Command
  label="Settings"
  placeholder="Search settings"
  actions={[
    { id: 'profile', label: 'Edit profile', group: 'Account' },
    { id: 'password', label: 'Change password', group: 'Account' },
    {
      id: 'theme',
      label: 'Dark mode',
      group: 'Appearance',
      keywords: ['theme'],
    },
  ]}
/>
```

---

## Feedback

### Badge

A small status/count indicator overlaid on a corner of its `children` (or standalone). Renders `"{max}+"` past a threshold, hides at `0` unless `showZero`, and supports a plain `dot` mode. A dot isn't read out and a count reads only what it shows, so the anchor's name says what each means. [View full documentation.](../../api/components/badge.md)

```tsx live
<Block display="flex">
  <Badge content={4} color="danger" mr="6">
    <Avatar name="Ada Lovelace" alt="Ada Lovelace, 4 new messages" />
  </Badge>
  <Badge content={128} max={99} color="info" mr="6">
    <Avatar
      name="Grace Hopper"
      alt="Grace Hopper, 128 new messages"
      shape="square"
    />
  </Badge>
  <Badge dot color="success" overlap="circle">
    <Avatar name="Katherine Johnson" alt="Katherine Johnson, online" />
  </Badge>
</Block>
```

---

### EventCalendar

Events on a month, a week or a day, from an array you pass: bars across the days of the month view, a time grid with an all-day row in the week and day views, and a header that moves between periods. It reports clicks on events and empty slots, and the rest is yours. [View full documentation.](../../api/components/eventcalendar.md)

```tsx live
<EventCalendar
  aria-label="Team schedule"
  defaultDate={new Date(2026, 9, 14)}
  events={[
    {
      id: 1,
      title: 'Conference',
      start: new Date(2026, 9, 12),
      end: new Date(2026, 9, 16),
      allDay: true,
      color: 'info',
    },
    {
      id: 2,
      title: 'Standup',
      start: new Date(2026, 9, 14, 10),
      end: new Date(2026, 9, 14, 10, 30),
      color: 'success',
    },
  ]}
  onEventClick={() => {}}
/>
```

---

### EmptyState

What a list, a table or a search shows when there's nothing in it: a picture in a soft circle, a real heading, a line of text and a way forward, written with props or with its parts. [View full documentation.](../../api/components/emptystate.md)

```tsx live
<Box>
  <EmptyState
    icon="folder-open"
    title="No projects yet"
    description="Projects you create or join show up here."
  >
    <EmptyState.Actions>
      <Button color="primary">New project</Button>
      <Button>Import</Button>
    </EmptyState.Actions>
  </EmptyState>
</Box>
```

---

### Message

A Bulma-styled message box for feedback, alerts, or notifications. [View full documentation.](../../api/components/message.md)

```tsx live
<Message color="primary" title="Primary">
  This is a primary message.
</Message>
```

---

### Toast

Brief notification messages with optional action and cancel buttons. Supports multiple positions, colors, an explicit close button, and a programmatic API. [View full documentation.](../../api/components/toast.md)

:::note
Toast and Dialog provide programmatic APIs for showing notifications from anywhere in your app. Add the container component once at your app root, then call `toast.success()` or `dialog.confirm()` from any component.
:::

:::tip Live Preview Only
The `inline` prop is only needed to display this component within the docs preview. **Do not copy it** — in your app, `Toast` renders via a portal automatically.
:::

```tsx live
function ToastExample() {
  const [showToast, setShowToast] = React.useState(false);
  return (
    <div>
      <Button color="info" onClick={() => setShowToast(true)}>
        Show Toast
      </Button>
      {showToast && (
        <Toast
          inline
          message="Item deleted"
          actionText="Undo"
          actionType="info"
          onAction={() => console.log('Undo clicked')}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
}
```

---

### Tooltip

Hover tooltips for displaying helpful information. Supports multiple positions and colors. [View full documentation.](../../api/components/tooltip.md)

```tsx live
<div className="buttons">
  <Tooltip label="This is helpful information" position="top">
    <Button>Hover me (top)</Button>
  </Tooltip>
  <Tooltip label="Positioned on the right" position="right" color="info">
    <Button color="info">Hover me (right)</Button>
  </Tooltip>
</div>
```

---

:::tip
See the full documentation for each component for more advanced usage and customization.
:::

:::info
Components are higher-level building blocks. For lower-level primitives, see the Elements section.
:::
