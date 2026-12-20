---
title: Carousel
sidebar_label: Carousel
description: The `Carousel` component provides an image/content slider with navigation arrows and indicators.
---

# Carousel

## Overview

<!-- bestax:generated overview -->

The `Carousel` component provides an image/content slider with navigation arrows and indicators.

<!-- /bestax:generated overview -->

It supports auto-play, drag navigation, several items in view at once, and customizable styles.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Carousel, CarouselItem } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Carousel

A simple carousel with colored slides using the Hero component.

```tsx live
<Carousel ariaLabel="Highlights" indicatorStyle="dots">
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="danger" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 3</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Several Items in View

`itemsToShow` puts several items in view at once, and the `itemsToShow<Viewport>` props change that count at Bulma's breakpoints, the way a `Column`'s `size<Viewport>` props change its width. Here it's one card on mobile, two from tablet up, and three from desktop up.

```tsx live
<Carousel
  ariaLabel="Rooms"
  itemsToShow={1}
  itemsToShowTablet={2}
  itemsToShowDesktop={3}
>
  {[
    'Garden Room',
    'Harbor Suite',
    'Loft',
    'Courtyard Twin',
    'Terrace Room',
    'Family Suite',
  ].map(room => (
    <CarouselItem key={room}>
      <Card m="2">
        <Card.Content>
          <Title as="p" size="5">
            {room}
          </Title>
          <SubTitle as="p" size="6">
            Sleeps two
          </SubTitle>
        </Card.Content>
      </Card>
    </CarouselItem>
  ))}
</Carousel>
```

Which count applies:

- `itemsToShowMobile` applies below Bulma's tablet breakpoint.
- `itemsToShowTablet`, `itemsToShowDesktop`, `itemsToShowWidescreen` and `itemsToShowFullhd` each apply from their own breakpoint up, so `itemsToShowTablet` alone covers every width from tablet up. Where several apply, the widest one wins.
- `itemsToShow` covers every width none of them reaches. It defaults to 1, one slide at a time.

The counts are whole numbers: a fraction is rounded down, and anything below 1 counts as 1.

The widths come from the stylesheet: `Carousel` writes each count prop as a CSS variable on its own element, unless it [fades](#fading-carousel), and Bulma's breakpoint mixins pick the one for the viewport, so the first paint is right before any script runs, server rendering included. The arrows, the indicators and how far a step goes need the count too, so the component reads it from `matchMedia` on the same breakpoints once the page has hydrated, and uses `itemsToShow` until then. A Sass build that moves Bulma's breakpoints moves the widths with them, but not that reading, which follows Bulma's default breakpoints. The variables are the `--bulma-carousel-items-to-show*` rows under [CSS & Sass Variables](#css--sass-variables), and `--bulma-carousel-items-in-view` is the one the viewport picks. Set the counts with the props rather than with those variables, since the props also decide how far a step moves.

#### Stepping and indicators

`itemsToScroll` sets how many items one step moves, for an arrow, an arrow key, a swipe or an autoplay tick. It defaults to 1, and it's capped at the count in view, so a step never skips an item. A swipe moves one step however far it travels.

The indicators mark the positions a step can land on, not the items. Without `repeat`, the last position is the last full view, so the last step can be shorter and the end of the track never shows empty space: with seven items, three in view and `itemsToScroll={3}`, the positions start at items 1, 4 and 5.

```tsx live
<Carousel
  ariaLabel="Numbered items"
  itemsToShow={3}
  itemsToScroll={3}
  repeat={false}
>
  {[1, 2, 3, 4, 5, 6, 7].map(n => (
    <CarouselItem key={n}>
      <Box m="2" textAlign="centered">
        Item {n}
      </Box>
    </CarouselItem>
  ))}
</Carousel>
```

#### Spacing between items

The cards above keep apart with their own margin. To space the items themselves, set `--bulma-carousel-item-gap` to a length on the carousel's own element, for instance through a class you give it. The gap goes only between items, not at the track's edges, and the item widths make room for it. It defaults to `0px`. Like the carousel's other variables, it's declared on `.carousel`, so a value set on an ancestor doesn't reach it.

```css
.carousel.room-gallery {
  --bulma-carousel-item-gap: 1.5rem;
}
```

```tsx
<Carousel ariaLabel="Room gallery" className="room-gallery" itemsToShow={3}>
  {/* items */}
</Carousel>
```

#### How the rest of the props behave with several in view

- **`repeat`** loops only when some item is out of view. It runs the view on past the last item into the first ones, so a view can show the end and the start side by side. Copies of a full view's worth of items sit at each end of the track (as many as the widest count any viewport sets), and whichever copy of an item is on screen is the one a screen reader or the keyboard reaches.
- **Fewer children than the count in view** (or exactly as many): every item keeps its share of the width, so the cards stay the size they'd be in a full carousel, and nothing moves. No arrows or indicators render, and autoplay has nothing to do.
- **A controlled `value`** is the index of the first item in view. One between two positions is shown as given, and the next step goes on from there. With `repeat`, a value past either end wraps around; without it, one that would leave empty space after the last item shows the last full view. Neither correction calls `onChange`.
- **When the window's width changes the count**, the first item in view stays in view. Where the view can't start there any more (three in view can't start at the last item), it starts at the last full view instead.
- **`autoplay`** moves one step per `interval`. Without `repeat` it stops at the last position.

---

### Auto-playing Carousel

Carousel that automatically advances slides. Turn on `rotationControl` with `autoplay`: it shows a button at the top center of the slides (the bottom center while the indicators sit over the slides at the top), first in the carousel's tab order, that stops it until it's pressed again. WCAG asks for a way to stop anything that moves by itself for more than five seconds, so leave it off only when the page gives its own.

```tsx live
<Carousel ariaLabel="Status colors" autoplay interval={3000} rotationControl>
  <CarouselItem>
    <Hero color="info" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Info</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="warning" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Warning</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Success</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Indicator Styles

Different indicator style options.

```tsx live
function IndicatorExample() {
  const [style, setStyle] = useState<'dots' | 'circles' | 'lines' | 'bars'>(
    'dots'
  );
  return (
    <Block>
      <Buttons mb="4">
        <Button
          onClick={() => setStyle('dots')}
          color={style === 'dots' ? 'primary' : undefined}
        >
          Dots
        </Button>
        <Button
          onClick={() => setStyle('circles')}
          color={style === 'circles' ? 'primary' : undefined}
        >
          Circles
        </Button>
        <Button
          onClick={() => setStyle('lines')}
          color={style === 'lines' ? 'primary' : undefined}
        >
          Lines
        </Button>
        <Button
          onClick={() => setStyle('bars')}
          color={style === 'bars' ? 'primary' : undefined}
        >
          Bars
        </Button>
      </Buttons>
      <Carousel ariaLabel="Indicator styles" indicatorStyle={style}>
        <CarouselItem>
          <Hero color="primary" size="medium">
            <Hero.Body textAlign="centered">
              <Paragraph textColor="white">Slide 1</Paragraph>
            </Hero.Body>
          </Hero>
        </CarouselItem>
        <CarouselItem>
          <Hero color="success" size="medium">
            <Hero.Body textAlign="centered">
              <Paragraph textColor="white">Slide 2</Paragraph>
            </Hero.Body>
          </Hero>
        </CarouselItem>
        <CarouselItem>
          <Hero color="danger" size="medium">
            <Hero.Body textAlign="centered">
              <Paragraph textColor="white">Slide 3</Paragraph>
            </Hero.Body>
          </Hero>
        </CarouselItem>
      </Carousel>
    </Block>
  );
}
```

---

### Indicators Over the Slides

`indicatorInside` moves the indicators from below the slides onto them, at the bottom edge, or the top one with `indicatorPosition="top"`. On its own it also turns on the overlay look, made for photos: light arrows, and light indicators on a dark gradient band. The look's colors are the `--bulma-carousel-overlay-*` variables, and `arrowColor` doesn't apply while it's on.

```tsx live
<Carousel ariaLabel="Indicators over the slides" indicatorInside>
  <CarouselItem>
    <Hero color="dark" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="link" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 3</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

`indicatorPosition="top"` only moves indicators over the slides. Below them it has no edge to move to, so leave it unset there.

---

### Plain Indicators Over the Slides

`overlayControls` sets the overlay look apart from where the indicators sit. It follows `indicatorInside` unless you set it. On light slides, such as white cards, the band covers the bottom of each one, so `overlayControls={false}` keeps the indicators over the slides with the plain colors and no band.

The arrows and the indicators sit over the edges of each slide, so give the slide's content room to clear them. Here each card centers its text, with space above and below it:

```tsx live
<Carousel ariaLabel="Featured rooms" indicatorInside overlayControls={false}>
  {['Garden Room', 'Harbor Suite', 'Loft', 'Courtyard Twin'].map(room => (
    <CarouselItem key={room}>
      <Card m="2">
        <Card.Content px="6" py="6" textAlign="centered">
          <Title as="p" size="5" mt="5">
            {room}
          </Title>
          <SubTitle as="p" size="6" mb="5">
            Sleeps two
          </SubTitle>
        </Card.Content>
      </Card>
    </CarouselItem>
  ))}
</Carousel>
```

---

### Overlay Arrows

`overlayControls` without `indicatorInside` gives the arrows the overlay look and leaves the indicators below the slides. They keep their plain colors there, since they sit on the page rather than on the slides:

```tsx live
<Carousel ariaLabel="Overlay arrows" overlayControls>
  <CarouselItem>
    <Hero color="dark" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="link" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Without Arrows

Carousel with indicators only.

```tsx live
<Carousel ariaLabel="Navigation without arrows" arrow={false}>
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Swipe or Click Dots</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="link" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Navigation Only</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Arrows on Hover

Show arrows only when hovering over the carousel.

```tsx live
<Carousel ariaLabel="Arrows on hover" arrowHover>
  <CarouselItem>
    <Hero color="dark" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">Hover to see arrows</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">Slide 2</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">Slide 3</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Transparent Arrow Buttons

Remove the arrow button backgrounds to show just the icons.

```tsx live
<Carousel ariaLabel="Transparent arrows" arrowBackground={false}>
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="danger" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 3</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Custom Arrow Icons

Customize navigation arrows using the icon props. The Carousel uses the Icon component internally.

```tsx live
<Carousel
  ariaLabel="Font Awesome arrows"
  iconPrev="chevron-left"
  iconNext="chevron-right"
  iconLibrary="fa"
  iconVariant="solid"
>
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="danger" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 3</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

### With Material Design Icons

```tsx live
<Carousel
  ariaLabel="Material Design arrows"
  iconPrev="arrow-left"
  iconNext="arrow-right"
  iconLibrary="mdi"
>
  <CarouselItem>
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Slide 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

:::tip Icon Libraries
The icon props follow the same naming as the [Icon component](../elements/icon.md). See [Alternative Icon Libraries](../../guides/getting-started/alternative-icons.md) for setup instructions.
:::

---

### In Another Language

The arrows, the indicators and the items are named in English unless `labels` gives the words to use, and so is the button `rotationControl` shows, through `stopRotation` and `startRotation`. `indicator` gets the place of the first item an indicator brings into view, and `item` gets an item's place and the number of items, each counting from 1. The role descriptions, "carousel" on the region and "slide" on each item, take `aria-roledescription` on the `Carousel` and on each `CarouselItem`.

```tsx live
<Carousel
  lang="fr"
  aria-roledescription="carrousel"
  ariaLabel="Couleurs"
  labels={{
    previous: 'Diapositive précédente',
    next: 'Diapositive suivante',
    indicator: slide => `Aller à la diapositive ${slide}`,
    item: (current, total) => `${current} sur ${total}`,
  }}
>
  <CarouselItem aria-roledescription="diapositive">
    <Hero color="primary" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Diapositive 1</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem aria-roledescription="diapositive">
    <Hero color="info" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Diapositive 2</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem aria-roledescription="diapositive">
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Title as="p">Diapositive 3</Title>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Controlled Carousel

Externally controlled carousel with custom navigation.

```tsx live
function ControlledExample() {
  const [currentSlide, setCurrentSlide] = useState(0);
  return (
    <Block>
      <Buttons mb="4">
        <Button
          onClick={() => setCurrentSlide(0)}
          color={currentSlide === 0 ? 'primary' : undefined}
        >
          1
        </Button>
        <Button
          onClick={() => setCurrentSlide(1)}
          color={currentSlide === 1 ? 'primary' : undefined}
        >
          2
        </Button>
        <Button
          onClick={() => setCurrentSlide(2)}
          color={currentSlide === 2 ? 'primary' : undefined}
        >
          3
        </Button>
      </Buttons>
      <Carousel
        ariaLabel="Controlled slides"
        value={currentSlide}
        onChange={setCurrentSlide}
        indicator={false}
      >
        <CarouselItem>
          <Hero color="primary" size="medium">
            <Hero.Body textAlign="centered">
              <Paragraph textColor="white">Slide 1</Paragraph>
            </Hero.Body>
          </Hero>
        </CarouselItem>
        <CarouselItem>
          <Hero color="success" size="medium">
            <Hero.Body textAlign="centered">
              <Paragraph textColor="white">Slide 2</Paragraph>
            </Hero.Body>
          </Hero>
        </CarouselItem>
        <CarouselItem>
          <Hero color="danger" size="medium">
            <Hero.Body textAlign="centered">
              <Paragraph textColor="white">Slide 3</Paragraph>
            </Hero.Body>
          </Hero>
        </CarouselItem>
      </Carousel>
      <Paragraph mt="2">Current slide: {currentSlide + 1}</Paragraph>
    </Block>
  );
}
```

---

### Non-repeating Carousel

Carousel that stops at the first and last slides.

```tsx live
<Carousel ariaLabel="Slides without repeat" repeat={false}>
  <CarouselItem>
    <Hero color="danger" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">First (no previous)</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="warning" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph>Middle slide</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">Last (no next)</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

### Fading Carousel

With `animation="fade"`, the track holds still and the next slide fades in as the last fades out, over `--bulma-carousel-fade-duration`, where the default `animation="slide"` moves the track across. Past either end with `repeat`, it goes straight to the other end. A fade shows one slide at a time, whatever `itemsToShow` says. The `is-fade` class through `className` alone doesn't hold the track, so pass `animation` instead.

```tsx live
<Carousel ariaLabel="Fading slides" animation="fade">
  <CarouselItem>
    <Hero color="danger" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">First slide</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="warning" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph>Second slide</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
  <CarouselItem>
    <Hero color="success" size="medium">
      <Hero.Body textAlign="centered">
        <Paragraph textColor="white">Third slide</Paragraph>
      </Hero.Body>
    </Hero>
  </CarouselItem>
</Carousel>
```

---

## Accessibility

- Uses `role="region"` with `aria-roledescription="carousel"`
- Name each carousel for what it shows with `ariaLabel`, such as "Featured products", and leave the word "carousel" out of it, since the role description already says it. Under a visible heading, pass `aria-labelledby` with the heading's id instead, which names it ahead of the `aria-label` the default still sets. The default, "Image carousel", is a placeholder: with the role description it says "carousel" twice, and every carousel left with it has the same name
- Each item is a `group` with `aria-roledescription="slide"`, named for its place, such as "2 of 6". An item's own `aria-label` or `aria-labelledby` takes the place of that name
- Items out of view are `aria-hidden` and `inert`, so screen readers skip them and nothing in them takes focus. With several in view, every item in view is exposed. The copies a loop adds at each end of the track follow the same rule, so where the view runs past the last item, the copies on screen are the ones exposed
- The track is a polite live region, so what comes into view is announced, except while autoplay is moving it (`aria-live="off"`)
- Autoplay waits while the pointer is over the carousel (with `pauseOnHover`) and while focus is anywhere inside it, on an item, an arrow or an indicator, so nothing moves while someone reads or works it. A browser that leaves focus on an arrow or an indicator a click pressed keeps it waiting until focus moves on. It's a pause, not a stop: once the pointer and focus leave, autoplay goes on, unless the `rotationControl` button below stopped it
- With `rotationControl`, which is off by default, a button first in the carousel's tab order stops autoplay, as the rotation control of the APG carousel pattern does. Turn it on whenever you use `autoplay`, unless the page gives its own way to stop the carousel: WCAG asks for one when something moves by itself for more than five seconds. It's named "Stop slide rotation" while autoplay is on and "Start slide rotation" once it's stopped. Stopped, autoplay stays stopped wherever the pointer and focus go, and through `autoplay` turning off and on, and the track announces what comes into view, until the button starts it again. Focus on the button itself doesn't hold autoplay, so pressing it from the keyboard starts autoplay at once, unless the pointer rests over the carousel with `pauseOnHover`. It's drawn as the arrows are, and stays in view with `arrowHover`
- When the system asks for reduced motion, each step changes the view at once, with no slide, or with `animation="fade"` no fade, and a step past either end with `repeat` goes straight to the other end. The arrows and indicators change without a transition too. A drag still follows the pointer, since that's the user's own movement
- When something else takes the item holding focus out of view (a swipe, a change of width that changes the count, a new controlled `value`, or the item's removal), focus moves to the first item in view rather than dropping to the page
- Navigation arrows have `aria-label` for screen readers
- The rotation button's, the arrows', the indicators' and the items' names are English unless `labels` gives the words in the page's language, and the role descriptions take `aria-roledescription` on the `Carousel` and on each `CarouselItem`
- With `arrowBackground={false}`, an arrow with keyboard focus shows Bulma's focus outline, as a ghost `Button` does, in the overlay look too. With `arrowHover`, an arrow shows while keyboard focus is on it
- Indicators use `role="tablist"` and `role="tab"` semantics, one for each position a step can land on
- At their default sizes the indicators sit at least 24px apart, center to center, the spacing WCAG asks for around a target smaller than 24px, and each mark draws at its own size. For each style, `--bulma-carousel-indicator-gap` defaults to 24px less the mark's width, but at least `0.5rem`, and `--bulma-carousel-indicator-gap-mobile` to 24px less its width on a phone, but at least `0.375rem`, so a mark you draw wider keeps that much room. A row too long for the carousel wraps, with its rows 24px apart too. A gap you set replaces the default on every style
- The indicators take Bulma's look: a resting dot, line or bar is filled in the border color and the current one in the primary color, and a circle is a ring in the border color, filled when current. A resting one falls short of the 3:1 against the page that WCAG asks of a graphic. For that, set `--bulma-carousel-indicator-border-color` to a color such as `var(--bulma-text-weak)` on a class you pass through `className`, with the carousel's class in the selector (`.carousel.my-carousel`, `.bestax-carousel.my-carousel` under the prefixed flavor) so it wins whatever order the stylesheets load in. It draws a ring at each resting indicator's edge, circles included, and leaves the current one, and the dots, lines and bars in the overlay look, as they are. Forced colors (Windows' contrast themes) replaces the fills, so there each indicator shows its ring in the buttons' text color and the current one is filled in it.
- The Left and Right arrow keys move the carousel while focus is on its arrows or indicators, unless Alt, Ctrl or Meta is held, which leaves them to the browser. Inside an item they're left to the item's content, such as a field or a slider. On an indicator they move focus to the indicator beside it and bring its slide into view, as a click on it does
- Previous/Next buttons are disabled at the ends when not repeating. When the one holding focus is disabled, focus moves to the current indicator, or to the other arrow when there are no indicators. When a focused arrow, indicator or rotation button goes away, as an indicator does when a change of width leaves fewer positions, focus moves to the current indicator, an arrow that works, or the first item in view, rather than dropping to the page
- With `arrowHover`, a disabled arrow hides at rest with the others and shows faded with them under the pointer. It can't take keyboard focus, so focus never shows it
- In forced colors (Windows' contrast themes), a disabled arrow draws in the system's color for a disabled control, at full strength rather than faded, and with `arrowHover` it does so under the pointer
- On a right-to-left page the slides run from right to left. The previous arrow sits on the right, at the start of the line, and the next arrow on the left, and the built-in chevrons flip to match. An `iconPrev` or `iconNext` is drawn as you give it. <kbd>ArrowLeft</kbd> and a swipe to the right go to the next slide, the way the track moves.

---

## Related Components

- [Modal](./modal.md) - For displaying content in an overlay
- [Tabs](./tabs.md) - For tabbed content navigation

---

## Additional Resources

- [Storybook: Carousel Stories](https://bestax.io/storybook/?path=/story/components-carousel)

:::tip Pro Tip
Use the `pauseOnHover` prop (enabled by default) to let users interact with carousel content without it auto-advancing.
:::

---

## Props

### Carousel

<!-- bestax:generated props -->

| Prop                    | Type                                                                       | Default            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                 | `number`                                                                   | `0`                | Index of the first item in view (controlled); with one item in view, the slide shown. A value between two of the positions a step lands on (see `itemsToScroll`) is shown as given, and the next step goes on from it. With `repeat`, a value past either end wraps around; without it, one that would leave empty space after the last item shows the last full view. Neither correction calls `onChange`. A value that takes the item holding focus out of view moves focus to the first item in view, as a swipe or a change of width does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `autoplay`              | `boolean`                                                                  | `false`            | Enable auto-play: one step (`itemsToScroll` items) per `interval`. Without `repeat` it stops at the last position. It waits while the pointer is over the carousel (see `pauseOnHover`) and while focus is anywhere inside it, on an item, an arrow or an indicator, so nothing moves while someone reads or works it. A browser that leaves focus on an arrow or an indicator a click pressed keeps it waiting until focus moves on. Turn on `rotationControl` with it, for a button that stops it until pressed again.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `rotationControl`       | `boolean`                                                                  | `false`            | Show a button that stops autoplay and starts it again. Turn it on whenever you use `autoplay`, unless the page gives its own way to stop the carousel: WCAG asks for one when something moves by itself for more than five seconds. It's first in the carousel's tab order and drawn as the arrows are, at the top center of the slides, or the bottom center while the indicators sit over the slides at the top (`indicatorInside` with `indicatorPosition="top"`). With `arrowHover` it stays in view. It shows while `autoplay` is on and some item is out of view. Once pressed, autoplay stays stopped wherever the pointer and focus go, until it's pressed again, and through `autoplay` turning off and on, so a page that plays a carousel only while it's in view keeps the stop. Without `repeat`, autoplay rests at the last position and goes on once the carousel is moved back, unless it's stopped. While this prop is off, a stop doesn't apply. Focus on the button doesn't hold autoplay, as focus elsewhere in the carousel does, so pressing it starts autoplay at once, or once the pointer leaves with `pauseOnHover`, and the arrow keys don't move the carousel from it. Its names come from `labels`. |
| `interval`              | `number`                                                                   | `5000`             | Auto-play interval in milliseconds. Default: 5000.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `pauseOnHover`          | `boolean`                                                                  | `true`             | Pause auto-play on hover. Default: true.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `repeat`                | `boolean`                                                                  | `true`             | Loop back to the first position after the last. Default: true. With several items in view, the view runs on past the last item into the first ones, so it can show the end and the start side by side. Only loops when some item is out of view. Without it, the arrows are disabled at the ends, and focus on the one disabled moves to the current indicator, or to the other arrow when there are no indicators.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hasDrag`               | `boolean`                                                                  | `true`             | Enable drag/swipe navigation. Default: true. A swipe moves one step, however far it travels. A swipe toward the start of the line goes on, so on a right-to-left page a swipe right brings the next slide in. A press that becomes a swipe doesn't also click what it started on, an arrow or a link in a slide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `animation`             | `'slide'` \| `'fade'`                                                      | `'slide'`          | How the view changes from one position to the next: `slide` moves the track across, and `fade` holds it still and fades the next item in as the last fades out, over `--bulma-carousel-fade-duration`. A fade shows one item at a time, whatever `itemsToShow` and its viewport variants say. With `repeat`, it goes straight from either end to the other. When the system asks for reduced motion, the view changes at once, with no fade either. `fade` sets the stylesheet's `is-fade` class and holds the track. That class through `className` alone doesn't hold the track, so the slide shown moves out of view.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `itemsToShow`           | `number`                                                                   | `1`                | How many items are in view at once, at every width no `itemsToShow<Viewport>` prop covers. Those props read the way a `Column`'s `size<Viewport>` props do: `itemsToShowMobile` applies below Bulma's tablet breakpoint, each of the others from its own breakpoint up, and where several apply the widest one wins. A whole number, rounded down and at least 1. The widths come from the stylesheet, so they are right on the first paint; the arrows, indicators and steps use the count for the window's width once the page has hydrated, and this one until then. With this many children or fewer, every item keeps its share of the width, nothing moves, and no arrows or indicators render.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `itemsToShowMobile`     | `number`                                                                   | —                  | Items in view at any width below Bulma's tablet breakpoint (769px), fractional ones included. Falls back to `itemsToShow`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `itemsToShowTablet`     | `number`                                                                   | —                  | Items in view from Bulma's tablet breakpoint (769px) up, until a wider viewport's prop takes over. Falls back to `itemsToShow`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `itemsToShowDesktop`    | `number`                                                                   | —                  | Items in view from Bulma's desktop breakpoint (1024px) up, until a wider viewport's prop takes over. Falls back to `itemsToShowTablet`, then `itemsToShow`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `itemsToShowWidescreen` | `number`                                                                   | —                  | Items in view from Bulma's widescreen breakpoint (1216px) up, until `itemsToShowFullhd` takes over. Falls back to `itemsToShowDesktop`, and on down to `itemsToShow`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `itemsToShowFullhd`     | `number`                                                                   | —                  | Items in view from Bulma's fullhd breakpoint (1408px) up. Falls back to `itemsToShowWidescreen`, and on down to `itemsToShow`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `itemsToScroll`         | `number`                                                                   | `1`                | How many items one step moves, for an arrow, an arrow key on an arrow, a swipe or an autoplay tick. A whole number, capped at the count in view so a step never skips an item. Without `repeat`, the last step stops at the last full view, so it can be shorter; with `repeat`, the step after the last position goes on to the first one. The indicators mark these positions, one per step rather than one per item. When the count in view changes with the window's width, the first item in view stays in view.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `arrow`                 | `boolean`                                                                  | `true`             | Show navigation arrows. Default: true. They render `type="button"`, so a carousel inside a form is not submitted by moving between slides.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `arrowHover`            | `boolean`                                                                  | `false`            | Only show arrows on hover. An arrow also shows while keyboard focus is on it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `indicator`             | `boolean`                                                                  | `true`             | Show slide indicators. Default: true. There is one for each position a step can land on (see `itemsToScroll`). They render `type="button"`, so a carousel inside a form is not submitted by picking a slide. Left and Right on an indicator move focus to the indicator beside it and bring its slide into view, as a click on it does, mirrored on a right-to-left page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `indicatorInside`       | `boolean`                                                                  | `false`            | Puts the indicators over the slides instead of below them, at the edge `indicatorPosition` names. It also turns on the overlay look unless `overlayControls` says otherwise, so on its own it gives the look made for photos: light arrows, and light indicators on a dark gradient band.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `overlayControls`       | `boolean`                                                                  | `indicatorInside`  | The overlay look, made for photos. The arrows take the `--bulma-carousel-overlay-arrow-*` colors, and indicators over the slides take the `--bulma-carousel-overlay-indicator-*` colors on a dark gradient band. Indicators below the slides keep their plain colors, since they sit on the page. It follows `indicatorInside` unless you set it, so `overlayControls={false}` puts the indicators over the slides with the plain look, and `overlayControls` alone gives the arrows the overlay look with the indicators below. While it's on, `arrowColor` doesn't apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `indicatorPosition`     | `'bottom'` \| `'top'`                                                      | `'bottom'`         | The edge of the slides `indicatorInside` puts the indicators on. Default: 'bottom'. Without `indicatorInside` they sit below the slides whatever this says, so leave it unset there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `indicatorStyle`        | `'circles'` \| `'dots'` \| `'lines'` \| `'bars'`                           | `'dots'`           | Indicator style. Default: 'dots'.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `iconPrev`              | `string`                                                                   | —                  | Icon name for the previous arrow button. On a right-to-left page that button sits on the right and the built-in chevron flips to point there, but an icon you name is drawn as given, so pick one that points the way the page reads.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `iconNext`              | `string`                                                                   | —                  | Icon name for the next arrow button. On a right-to-left page it sits on the left, and an icon you name is drawn as given, as with `iconPrev`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLibrary`           | `'fa'` \| `'mdi'` \| `'ion'` \| `'material-icons'` \| `'material-symbols'` | —                  | Icon library to use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `iconVariant`           | `string`                                                                   | —                  | Icon style variant (e.g., 'solid', 'outlined').                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `iconSize`              | `'small'` \| `'medium'` \| `'large'`                                       | —                  | Icon size modifier.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `iconFeatures`          | `string` \| `string[]`                                                     | —                  | Additional icon modifiers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `arrowBackground`       | `boolean`                                                                  | `true`             | Show semi-transparent background on arrow buttons. Set to `false` for icon-only arrows, which show Bulma's focus outline while they have keyboard focus, as a ghost `Button` does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `arrowColor`            | `'light'` \| `'dark'`                                                      | —                  | Color theme for navigation arrows. Not applied while the overlay look is on (see `overlayControls`, which `indicatorInside` turns on), whose arrows take `--bulma-carousel-overlay-arrow-color`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ariaLabel`             | `string`                                                                   | `'Image carousel'` | The carousel region's name. Name it for what it shows, such as "Featured products", and leave out the word "carousel", which the region's role description already says. Under a visible heading, `aria-labelledby` with the heading's id names it instead, ahead of the `aria-label` the default still sets. The default is a placeholder that says "carousel" twice with the role description, and is the same on every carousel left with it. Default: 'Image carousel'.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `labels`                | `CarouselLabels`                                                           | —                  | The words it writes for its arrows, indicators, items and rotation button, for another language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `onChange`              | `(value: number) => void`                                                  | —                  | Called with the index of the first item in view when an arrow, an arrow key, an indicator, a swipe or autoplay moves the carousel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `children`              | `React.ReactNode`                                                          | —                  | CarouselItem children.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `className`             | `string`                                                                   | —                  | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`                   | `React.Ref<HTMLElement>`                                                   | —                  | Ref forwarded to the carousel element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`                   | All standard `<div>` attributes and Bulma helper props                     | —                  | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Types:**

- `CarouselLabels`: The words a Carousel writes for its arrows, indicators, items and the button that stops and starts autoplay. Each is English unless you give your own, and a word that's empty, or a function that returns one, keeps the English. The role descriptions, "carousel" on the region and "slide" on each item, take `aria-roledescription` on the Carousel and on each CarouselItem. Its fields:
  - `stopRotation`: `string` — The name of the button that stops autoplay, while it's on. Default `'Stop slide rotation'`.
  - `startRotation`: `string` — The name of the button that starts autoplay again, once it's stopped. Default `'Start slide rotation'`.
  - `previous`: `string` — The previous arrow's name. Default `'Previous slide'`.
  - `next`: `string` — The next arrow's name. Default `'Next slide'`.
  - `indicator`: `(slide: number) => string` — An indicator's name. It gets the place of the first item the indicator brings into view, counting from 1. Default `(slide) => 'Go to slide ' + slide`.
  - `item`: `(current: number, total: number) => string` — The name of an item that has no `aria-label` or `aria-labelledby` of its own. It gets the item's place, counting from 1, and the number of items. Default `(current, total) => current + ' of ' + total`.

<!-- /bestax:generated props -->

### CarouselItem

| Prop        | Type              | Default | Description                                                                                                                                                                                                                      |
| ----------- | ----------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `active`    | `boolean`         | —       | Whether this item is in view. `Carousel` sets it on every item in view, so with several in view several are active.                                                                                                              |
| `children`  | `React.ReactNode` | —       | The slide's content. An image in it is held to the slide's width at its own height, unless something sizes the image itself: a ratio `Image` fills its frame, and an `Avatar`'s photo its circle, as they do outside a carousel. |
| `className` | `string`          | —       | Additional CSS classes.                                                                                                                                                                                                          |

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Carousel` registers these variables on its own `.carousel` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                                           | Sass Variable                                   | Default                                                                                 |
| ------------------------------------------------------ | ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| `--bulma-carousel-arrow-size`                          | `$carousel-arrow-size`                          | `48px`                                                                                  |
| `--bulma-carousel-arrow-size-mobile`                   | `$carousel-arrow-size-mobile`                   | `36px`                                                                                  |
| `--bulma-carousel-arrow-background`                    | `$carousel-arrow-background`                    | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), 0.8)`   |
| `--bulma-carousel-arrow-background-hover`              | `$carousel-arrow-background-hover`              | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), 0.95)`  |
| `--bulma-carousel-arrow-color`                         | `$carousel-arrow-color`                         | `var(--bulma-text)`                                                                     |
| `--bulma-carousel-arrow-disabled-opacity`              | `$carousel-arrow-disabled-opacity`              | `0.3`                                                                                   |
| `--bulma-carousel-arrow-offset`                        | `$carousel-arrow-offset`                        | `1rem`                                                                                  |
| `--bulma-carousel-arrow-offset-mobile`                 | `$carousel-arrow-offset-mobile`                 | `0.5rem`                                                                                |
| `--bulma-carousel-arrow-icon-size`                     | `$carousel-arrow-icon-size`                     | `24px`                                                                                  |
| `--bulma-carousel-arrow-icon-size-mobile`              | `$carousel-arrow-icon-size-mobile`              | `18px`                                                                                  |
| `--bulma-carousel-arrow-radius`                        | `$carousel-arrow-radius`                        | `var(--bulma-radius)`                                                                   |
| `--bulma-carousel-indicator-size`                      | `$carousel-indicator-size`                      | `10px`                                                                                  |
| `--bulma-carousel-indicator-size-mobile`               | `$carousel-indicator-size-mobile`               | `8px`                                                                                   |
| `--bulma-carousel-indicator-gap`                       | `$carousel-indicator-gap`                       | `max(0.5rem, calc(24px - var(--bulma-carousel-indicator-size)))`                        |
| `--bulma-carousel-indicator-gap-mobile`                | `$carousel-indicator-gap-mobile`                | `max(0.375rem, calc(24px - var(--bulma-carousel-indicator-size-mobile)))`               |
| `--bulma-carousel-indicator-background`                | `$carousel-indicator-background`                | `var(--bulma-border)`                                                                   |
| `--bulma-carousel-indicator-background-hover`          | `$carousel-indicator-background-hover`          | `var(--bulma-border-hover)`                                                             |
| `--bulma-carousel-indicator-background-active`         | `$carousel-indicator-background-active`         | `var(--bulma-primary)`                                                                  |
| `--bulma-carousel-indicator-border-color`              | `$carousel-indicator-border-color`              | `transparent`                                                                           |
| `--bulma-carousel-indicator-border-color-hover`        | `$carousel-indicator-border-color-hover`        | `var(--bulma-carousel-indicator-border-color)`                                          |
| `--bulma-carousel-indicator-border-width`              | `$carousel-indicator-border-width`              | `2px`                                                                                   |
| `--bulma-carousel-indicator-line-border-width`         | `$carousel-indicator-line-border-width`         | `1px`                                                                                   |
| `--bulma-carousel-indicator-circle-size`               | `$carousel-indicator-circle-size`               | `12px`                                                                                  |
| `--bulma-carousel-indicator-line-width`                | `$carousel-indicator-line-width`                | `30px`                                                                                  |
| `--bulma-carousel-indicator-line-width-mobile`         | `$carousel-indicator-line-width-mobile`         | `20px`                                                                                  |
| `--bulma-carousel-indicator-line-height`               | `$carousel-indicator-line-height`               | `4px`                                                                                   |
| `--bulma-carousel-indicator-line-height-mobile`        | `$carousel-indicator-line-height-mobile`        | `3px`                                                                                   |
| `--bulma-carousel-indicator-line-radius`               | `$carousel-indicator-line-radius`               | `var(--bulma-radius-small)`                                                             |
| `--bulma-carousel-indicator-bar-width`                 | `$carousel-indicator-bar-width`                 | `24px`                                                                                  |
| `--bulma-carousel-indicator-bar-width-mobile`          | `$carousel-indicator-bar-width-mobile`          | `16px`                                                                                  |
| `--bulma-carousel-indicator-bar-height`                | `$carousel-indicator-bar-height`                | `6px`                                                                                   |
| `--bulma-carousel-indicator-bar-height-mobile`         | `$carousel-indicator-bar-height-mobile`         | `4px`                                                                                   |
| `--bulma-carousel-overlay-arrow-background`            | `$carousel-overlay-arrow-background`            | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.3)` |
| `--bulma-carousel-overlay-arrow-background-hover`      | `$carousel-overlay-arrow-background-hover`      | `hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-invert-l), 0.5)` |
| `--bulma-carousel-overlay-arrow-color`                 | `$carousel-overlay-arrow-color`                 | `var(--bulma-white)`                                                                    |
| `--bulma-carousel-overlay-indicator-background`        | `$carousel-overlay-indicator-background`        | `hsla(var(--bulma-white-h), var(--bulma-white-s), var(--bulma-white-l), 0.5)`           |
| `--bulma-carousel-overlay-indicator-background-hover`  | `$carousel-overlay-indicator-background-hover`  | `hsla(var(--bulma-white-h), var(--bulma-white-s), var(--bulma-white-l), 0.8)`           |
| `--bulma-carousel-overlay-indicator-background-active` | `$carousel-overlay-indicator-background-active` | `var(--bulma-white)`                                                                    |
| `--bulma-carousel-transition-duration`                 | `$carousel-transition-duration`                 | `var(--bulma-duration)`                                                                 |
| `--bulma-carousel-fade-duration`                       | `$carousel-fade-duration`                       | `0.5s`                                                                                  |
| `--bulma-carousel-item-gap`                            | `$carousel-item-gap`                            | `0px`                                                                                   |
| `--bulma-carousel-items-to-show`                       | —                                               | `1`                                                                                     |
| `--bulma-carousel-items-to-show-mobile`                | —                                               | `var(--bulma-carousel-items-to-show)`                                                   |
| `--bulma-carousel-items-to-show-tablet`                | —                                               | `var(--bulma-carousel-items-to-show)`                                                   |
| `--bulma-carousel-items-to-show-desktop`               | —                                               | `var(--bulma-carousel-items-to-show-tablet)`                                            |
| `--bulma-carousel-items-to-show-widescreen`            | —                                               | `var(--bulma-carousel-items-to-show-desktop)`                                           |
| `--bulma-carousel-items-to-show-fullhd`                | —                                               | `var(--bulma-carousel-items-to-show-widescreen)`                                        |
| `--bulma-carousel-items-in-view`                       | —                                               | `var(--bulma-carousel-items-to-show-mobile)`                                            |

<!-- /bestax:generated cssvars -->

The `--bulma-carousel-overlay-*` variables color the arrows, and indicators over the slides, only while the overlay look is on: with `overlayControls`, which `indicatorInside` turns on unless you set it. Otherwise the colors come from the `--bulma-carousel-arrow-*` and `--bulma-carousel-indicator-*` variables, which set the sizes either way. The overlay colors stay light in either color scheme, since they sit on a dark tint. The dark band behind indicators over the slides isn't a variable: `overlayControls={false}` leaves it off, as [Plain Indicators Over the Slides](#plain-indicators-over-the-slides) shows.
