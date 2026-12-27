# Layout archetypes

Four named, composable page patterns. For each: **when to pick it**, the **JSX skeleton**, and its
**responsive behavior**. Map the request to one archetype and build it — do not ask the user layout
questions. Full runnable versions live in `examples/`.

Wrap any page once at the root in `<ConfigProvider iconLibrary="…">` so `<Icon>` needs no per-icon
`library` prop (see `examples/app-shell.tsx` and `examples/content-page.tsx`). Inside, style with
helper props (`mt`, `textAlign`, `textColor`), never inline `style`.

---

## 1. App shell with sidebar

**Pick when:** the request is an internal/authenticated tool — dashboard, admin, console, back
office, or anything that mentions a persistent sidebar/navigation. The default for "build me an
app".

**Skeleton:**

```tsx
<AppFrame>
  <AppFrame.Header>
    <Navbar color="dark" aria-label="Site">
      <Navbar.Brand>
        <Navbar.Item href="#">Brand</Navbar.Item>
        <AppFrame.Burger />
      </Navbar.Brand>
    </Navbar>
  </AppFrame.Header>
  <AppFrame.Nav>
    <Menu>
      <Menu.Label>General</Menu.Label>
      <Menu.List>
        <Menu.Item active href="#">
          Dashboard
        </Menu.Item>
        <Menu.Item href="#">Customers</Menu.Item>
      </Menu.List>
    </Menu>
  </AppFrame.Nav>
  <AppFrame.Main>
    <Section>{/* main content */}</Section>
  </AppFrame.Main>
</AppFrame>
```

**Required:** `AppFrame` goes at the top of the app, not inside a `<main>`: it renders the page's
`<main>` itself, and its header and footer are the page's landmarks only at the top. The `Navbar`
in its header is not `fixed`, and `<html>` gets no `has-navbar-fixed-top`: the header sticks on its
own. `AppFrame.Burger` in `Navbar.Brand` replaces `Navbar.Burger`, with no state to wire.

**Responsive:** from desktop up the menu is a column beside the page that stays in view as the
page scrolls, and the burger collapses it. Below desktop the same menu is a drawer the burger
opens. Bulma hides `Navbar.Menu` below desktop, so links it would hold go in the menu column as
well, or leave `Navbar.Menu` out.

---

## 2. Marketing / landing

**Pick when:** the request is a public-facing page — landing, homepage, marketing, product or
pricing page. The default for "build me a site/page".

**Skeleton:**

```tsx
const [open, setOpen] = useState(false); // controls the burger + mobile menu

<>
  <SkipLink />
  <Navbar fixed="top">
    <Navbar.Brand>
      <Navbar.Item href="#">Brand</Navbar.Item>
      <Navbar.Burger
        active={open}
        onClick={() => setOpen(o => !o)}
        aria-label="menu"
      />
    </Navbar.Brand>
    <Navbar.Menu active={open}>
      <Navbar.Start>
        <Navbar.Item href="#">Features</Navbar.Item>
        <Navbar.Item href="#">Pricing</Navbar.Item>
      </Navbar.Start>
      <Navbar.End>
        <Navbar.Item href="#">Sign in</Navbar.Item>
      </Navbar.End>
    </Navbar.Menu>
  </Navbar>

  <main id="main-content" tabIndex={-1}>
    <Hero color="primary" size="medium">
      <Hero.Body>
        <Container textAlign="centered">
          <Title size="1">Headline</Title>
          <SubTitle size="3">Supporting line.</SubTitle>
          <Buttons isCentered>
            <Button color="light" size="large">
              Primary CTA
            </Button>
          </Buttons>
        </Container>
      </Hero.Body>
    </Hero>

    <Section size="large">
      <Container>
        <Columns>
          <Column>
            <Box>{/* feature */}</Box>
          </Column>
          <Column>
            <Box>{/* feature */}</Box>
          </Column>
          <Column>
            <Box>{/* feature */}</Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  </main>

  <Footer>
    <Container>
      <Content textAlign="centered">{/* footer */}</Content>
    </Container>
  </Footer>
</>;
```

**Required:** `Navbar.Burger`/`Navbar.Menu` are **controlled** — wire the same `active` state to
both: `active` on `Navbar.Menu` shows/hides the mobile menu, and `active` + `onClick` on
`Navbar.Burger` make the burger toggle it and animate (a bare `<Navbar.Burger />` does nothing
when clicked, with no error). And add
`has-navbar-fixed-top` to `<html>` (see `examples/landing.tsx`) so content is not hidden behind
the fixed navbar — never an inline padding offset. `SkipLink` comes before the `Navbar`, and the
`<main>` it points at keeps `id="main-content"` and `tabIndex={-1}`, or following it does nothing
or leaves nothing focused.

**Responsive:** the navbar collapses to a burger on mobile (`Navbar.Burger` + `Navbar.Menu active`).
`Section`s already stack vertically. The feature `Columns` collapse to one feature
per row on mobile. Use `Hero size="large"` / `"fullheight"` for a taller hero.

**Site chrome:** a full site adds the App-shell `Navbar` (archetype 1, minus the sidebar) above
the `Hero`; if it's `fixed="top"`, the same `<html class="has-navbar-fixed-top">` requirement
applies here too.

**Alternating section bands:** tint every other `Section` with a scheme step —
`bgColor="scheme-main-bis"` (next step `scheme-main-ter`) — not `bgColor="light"`/`"white"`:
those are fixed colors that stay light when dark mode flips the text. Scheme values emit no
class; the component renders a dark-mode-safe inline `background-color: var(--bulma-scheme-*)`
style, so bands cost zero custom CSS. The same values work on `Hero` (and its
`Head`/`Body`/`Foot`), `Footer`, `Container`, `Box`, and `Card`.

**Hero CTAs:** on a colored hero use **filled** buttons only — `color="light"` for the primary
CTA and `color="primary" isInverted` (solid white, primary text) for a secondary. A thin
`isOutlined` button on a fixed-color surface is low-contrast and degrades further under OS dark
mode. Single-mode page designs should also pin the scheme on the `<html>` in `index.html`
(`<html lang="en" data-theme="light">`); see the `bestax-theming` skill's contrast rules.

---

## 3. Centered single-column

**Pick when:** the request is one focused task — login, sign up, auth, settings, checkout, or a
single standalone form/panel.

**Skeleton:**

```tsx
<Section>
  <Container>
    <Columns isCentered>
      <Column size="half" sizeWidescreen="one-third">
        <Box>{/* form / panel */}</Box>
      </Column>
    </Columns>
  </Container>
</Section>
```

**Responsive:** the centered column is narrow on desktop and becomes full width on mobile. Tighten
or widen via the `size*` breakpoint props (`one-third` desktop, `half` tablet, full mobile).

---

## 4. Card grid / catalog

**Pick when:** the request is a collection of similar items — catalog, gallery, products, listing,
search results, "a grid of cards".

**Skeleton:**

```tsx
<Section>
  <Container>
    <Columns isMultiline>
      {items.map(item => (
        <Column
          key={item.id}
          sizeMobile="full"
          sizeTablet="half"
          sizeDesktop="one-third"
          display="flex"
          flexDirection="column"
        >
          <Card
            flexGrow="1"
            image={item.image}
            imageAlt={item.name}
            header={item.name}
            footer={item.price} // Card wraps footer items in .card-footer-item itself
          >
            {item.blurb}
          </Card>
        </Column>
      ))}
    </Columns>
  </Container>
</Section>
```

**Responsive:** `isMultiline` wraps cards onto new rows; the `size*` props set the per-row count —
1 on mobile, 2 on tablet, 3 on desktop here. Change the fractions to change the column count.

**Equal heights:** the `display="flex" flexDirection="column"` on each `Column` plus
`flexGrow="1"` on the `Card` stretches every card to its row's height — without it, cards end
at their content and rows look ragged (`height: 100%` on the card doesn't help — it resolves
against the column's auto height). Alternatively
build the whole grid with `Grid`/`Cell` (`<Grid isFixed fixedColsMobile={1} fixedColsTablet={2}
fixedColsDesktop={3} gap={4}>`) — CSS Grid keeps cells equal-height for free; see the
`Grid / Cell` section in `layout-components.md`.

**Images:** `item.image` is the URL of a picture the app serves itself, such as a file under
`public/`, with `imageAlt` naming the item. Don't point it at a placeholder or stock-photo service
such as picsum.photos: what it serves can change or disappear, and nothing records whose photo it
is. When the user has no pictures yet, use paths to the files they'll add and tell them which.

**Nothing to show:** when the collection is empty, or a search or a filter matches nothing,
render an `EmptyState` in the grid's place rather than composing one from `Box`, `Icon` and
`Title`. Its `title` is always a heading: set `titleAs` to the level under the section's own
heading. It doesn't announce itself, so a search keeps a status region beside its field the
whole time, saying the count, and "Clear search" puts focus back in the field, since the button
goes away with the empty state:

```tsx
const searchRef = useRef<HTMLInputElement>(null);
const shown = items.filter(item =>
  item.name.toLowerCase().includes(query.trim().toLowerCase())
);

<>
  <Field label="Search products">
    <Control>
      <Input
        ref={searchRef}
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
    </Control>
  </Field>
  {/* Always in the page, so a change to its text is announced. */}
  <Paragraph role="status" aria-atomic="true" visibility="sr-only">
    {shown.length === 0
      ? 'No products match the search'
      : `${shown.length} products`}
  </Paragraph>
  {shown.length === 0 ? (
    <EmptyState
      icon="magnifying-glass"
      title={`No products match “${query}”`}
      titleAs="h2"
      description="Check the spelling, or clear the search."
    >
      <Button
        onClick={() => {
          setQuery('');
          searchRef.current?.focus();
        }}
      >
        Clear search
      </Button>
    </EmptyState>
  ) : (
    <Columns isMultiline>{/* the cards, as above */}</Columns>
  )}
</>;
```

With nothing in the collection at all, the same component says so and offers the first step:
`<EmptyState icon="box-open" title="No products yet" titleAs="h2" description="…">` with one
`<Button color="primary">` as its child, or two or more in `EmptyState.Actions`. While the items
load, show a `Skeleton` or a `Loader` instead, so the empty state doesn't flash first.

---

## Combining archetypes

Archetypes nest. An "admin dashboard with a product list" is **App shell** whose `AppFrame.Main`
holds a **Card grid**. A "settings page inside the app" is **App shell** whose `AppFrame.Main` holds
a **Centered** panel. Pick the outer archetype from the dominant intent, then place another inside
its content area.
