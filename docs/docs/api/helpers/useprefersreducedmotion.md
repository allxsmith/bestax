---
title: usePrefersReducedMotion
sidebar_label: usePrefersReducedMotion
description: usePrefersReducedMotion says whether the user has asked for reduced motion, for motion that runs in script, such as a smooth scroll or a typing effect.
keywords:
  - usePrefersReducedMotion
  - prefers-reduced-motion
  - reduced motion
  - animation
---

# usePrefersReducedMotion

## Overview

`usePrefersReducedMotion` says whether the user has asked for reduced motion (`prefers-reduced-motion: reduce`), for motion that runs in script, where a stylesheet's media query can't reach it: a smooth scroll, a typing effect, an autoplaying carousel.

It's what `Carousel`, `Collapse`, `Reveal`, `Lightbox` and `FloatButton` read before they move anything from script. Motion that CSS draws, a transition or an animation, takes the media query in the stylesheet instead, which applies from the first paint.

---

## Import

```tsx
import { usePrefersReducedMotion } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A Scroll That Respects the Preference

Read it where the motion starts, and do the same thing without the movement when it's `true`. Turn on reduced motion in your system's settings (on macOS, Accessibility, Display, Reduce motion) and the button below jumps to the end of the list instead of scrolling there.

```tsx live
function JumpToEnd() {
  const reduceMotion = usePrefersReducedMotion();
  const endRef = React.useRef<HTMLParagraphElement>(null);

  return (
    <>
      <Button
        type="button"
        mb="3"
        onClick={() =>
          endRef.current?.scrollIntoView({
            behavior: reduceMotion ? 'auto' : 'smooth',
            block: 'nearest',
          })
        }
      >
        Go to the end
      </Button>
      <ScrollArea maxHeight="8rem" aria-label="Releases">
        {Array.from({ length: 12 }, (_, i) => (
          <Paragraph key={i}>Release {13 - i}</Paragraph>
        ))}
        <p ref={endRef}>
          <strong>Release 1, the first</strong>
        </p>
      </ScrollArea>
      <Paragraph mt="2" textSize="7">
        Reduced motion is {reduceMotion ? 'on' : 'off'}.
      </Paragraph>
    </>
  );
}
```

### On the Server and While Hydrating

It's `false` on the server and on the first render in the browser, so the markup a server renders and the first render that hydrates it agree. It reads the preference in an effect straight after, and the component renders again if it's on. So motion that starts from script as the component mounts, such as an autoplay or a typing effect, starts in an effect that lists the hook's value among its dependencies: when the value turns `true`, the effect's cleanup stops the motion, and the effect runs again without it.

It follows a change the user makes while the page is open. In a browser whose media queries have no `addEventListener`, it listens through the older `addListener`. A `matchMedia` with neither, such as a bare mock in a test, is read once and not followed. Where the browser has no `matchMedia`, it stays `false`.

---

## API

```ts
function usePrefersReducedMotion(): boolean;
```

It takes nothing, and returns `true` while the user has asked for reduced motion.

---

## Accessibility

- Reduced motion means less movement, not none of the feedback. Keep the change itself, such as the new position or the new content, and drop the animation that gets there.
- Large movements are the ones to drop first: parallax, a slide across the screen, a zoom, a scroll the reader didn't start. Small fades and color changes are usually fine.
- An autoplaying carousel or a looping animation also needs a way to pause it, whatever the preference ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).

---

## Related Components

- [`Carousel`](../components/carousel.md): Changes the view at once, with no slide, when reduced motion is on.
- [`Reveal`](../components/reveal.md): Shows its content at once when reduced motion is on.

---

## Additional Resources

- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- [WCAG 2.2 Understanding 2.3.3: Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
