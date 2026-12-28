# Reference: helper APIs for building components

Everything below is public API. Where to import from depends on your context:

| Context                                       | Import from                                      |
| --------------------------------------------- | ------------------------------------------------ |
| An app depending on `@allxsmith/bestax-bulma` | `'@allxsmith/bestax-bulma'`                      |
| Inside the bestax monorepo (`bulma-ui/src/`)  | Relative paths — `'../helpers/classNames'`, etc. |

## `useBulmaClasses(props)` — `helpers/useBulmaClasses.tsx`

Turns Bulma helper props into a class string and returns the leftover (non-helper) props.

```ts
const { bulmaHelperClasses, bulmaHelperStyles, rest } = useBulmaClasses(props);
// bulmaHelperClasses: e.g. 'has-text-primary is-size-3 m-3'
// bulmaHelperStyles: inline styles for scheme-aware values, or undefined (see below)
// rest: every prop that was NOT a recognized helper; destructure your own
// component props and `style` before spreading it on a DOM element
```

`bulmaHelperStyles` is `undefined` unless `backgroundColor` is one of the six
`validSchemeColors` values (`scheme-main`, `scheme-main-bis`, `scheme-main-ter`,
`scheme-invert`, `scheme-invert-bis`, `scheme-invert-ter`). Bulma ships no
`has-background-scheme-*` classes, so those values emit no class; the hook returns
`{ backgroundColor: 'var(--bulma-<value>)' }` instead — a dark-mode-safe inline style. Put it
on the root element with `mergeBulmaStyles(bulmaHelperStyles, style)`
(`helpers/mergeBulmaStyles.ts`): the user's `style` prop wins on conflicts, and the result is
`undefined` when both are absent so unaffected components keep an attribute-free DOM.
(`useColorStyles` is the underlying per-concern hook.)

The flex container props (`flexDirection`, `flexWrap`, `justifyContent`, `alignContent`,
`alignItems`) emit a class only on a flex container: when a `display` prop is `flex` or
`inline-flex`, or when the second argument says the element's own stylesheet makes it one,
`useBulmaClasses(props, { flexContainer: true })`. That adds no `is-flex` class, so pass it only
when your CSS sets `display: flex`. `Stack`, `Group`, `Center` and `Flex` pass it, and
`useFlexboxClasses` takes the same second argument.

`BulmaClassesProps` is the union of all helper prop groups, composed from per-concern hooks
that can also be used on their own:

| Group      | Hook                   | Representative props                                                                                                                                                             |
| ---------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Color      | `useColorClasses`      | `color`, `colorShade`, `backgroundColor`, `backgroundColorShade`                                                                                                                 |
| Spacing    | `useSpacingClasses`    | `m`, `mt`, `mr`, `mb`, `ml`, `mx`, `my`, `p`, `pt`, `pr`, `pb`, `pl`, `px`, `py`, `gap`, `columnGap`, `rowGap`, `gapless`                                                        |
| Typography | `useTypographyClasses` | `textSize`, `textAlign`, `textTransform`, `textWeight`, `fontFamily` (+ responsive variants)                                                                                     |
| Visibility | `useVisibilityClasses` | `display`, `visibility` (+ per-viewport variants)                                                                                                                                |
| Flexbox    | `useFlexboxClasses`    | `flexDirection`, `flexWrap`, `justifyContent`, `alignItems`, `alignContent`, `alignSelf`, `flexGrow`, `flexShrink`                                                               |
| Other      | `useOtherClasses`      | `float`, `overflow`, `overflowX`, `overflowY`, `radius`, `shadow`, `interaction`, `cursor`, `skeleton`, `clearfix`, `pos`, `relative`, `fullHeight`, `aspectRatio`, `responsive` |

Because the component destructures these into `bulmaHelperClasses`, callers get the full Bulma
helper surface for free on every component built this way, and `rest` stays clean for DOM
spreading. (Some library compound sub-parts — `Modal.Card`, `Tabs.Tab`,
`Message.Body` — do **not** take helper props: just `className`, HTML attributes, and their own
few, e.g. `Tabs.Tab`'s required `index` and its built-in `icon`/`disabled` props. `Card.*`
sub-parts do take them.)

## `classNames(...)` and friends — `helpers/classNames.ts`

```ts
classNames('foo', ['bar', { baz: true }], { qux: false }); // => 'foo bar baz'
```

Accepts strings, numbers, arrays, and objects (truthy keys included); flattens recursively and
de-dupes. Related exports:

- `usePrefixedClassNames(...args)` — **use this in components.** Reads `classPrefix` from the
  `ConfigProvider` context and prefixes every class. With `classPrefix="bulma-"`,
  `usePrefixedClassNames('button', { 'is-primary': true })` → `'bulma-button bulma-is-primary'`.
- `prefixedClassNames(prefix, ...args)` — non-hook form; pass `undefined` for no prefix.
- `createPrefixedClassNames(prefix)` — factory returning a bound `classNames`.

## Valid-value constants — `helpers/bulmaClassHelpers.ts`

Re-exported through `useBulmaClasses`. Use them to type component-specific props and to drive
Storybook `argTypes`/tests:

`validColors`, `validColorShades`, `validSchemeColors`, `validSizes`, `validGaps`, `validTextSizes`,
`validAlignments`, `validTextTransforms`, `validTextWeights`, `validFontFamilies`,
`validDisplays`, `validVisibilities`, `validFlexDirections`, `validFlexWraps`,
`validJustifyContents`, `validAlignContents`, `validAlignItems`, `validAlignSelfs`,
`validFlexGrowShrink`, `validViewports`, `validFloats`, `validOverflows`,
`validAxisOverflows`, `validInteractions`, `validCursors`, `validRadii`,
`validShadows`, `validResponsives`, `validPositions`, `validAspectRatios`.

```ts
export type MyColor = (typeof validColors)[number];
```

`validSchemeColors` is the scheme-background tuple consumed by `bulmaHelperStyles` (above).
Components that support scheme backgrounds widen their own `bgColor` union with
`(typeof validSchemeColors)[number]` — the widening is deliberate and per-component, so a
component that has not wired `bulmaHelperStyles` onto its root element must keep the narrow
union (a compile error beats a silent no-op).

## `ConfigProvider` / `Theme` — `helpers/Config.tsx`, `helpers/Theme.tsx`

`ConfigProvider` provides the runtime `classPrefix` (and `iconLibrary` and `portalContainer`)
consumed via `useConfig`;
`classPrefix` feeds `usePrefixedClassNames` (opt-in class prefixing to avoid collisions). `Theme`
overrides `--bulma-*` custom properties at runtime —
which is exactly why component SCSS must register its vars via `cv.register-vars` rather than
hard-coding values.

## Browser-only content: `ClientOnly` / `useIsHydrated`

- `<ClientOnly fallback?>` (`helpers/ClientOnly.tsx`) renders its children only after hydration,
  and `fallback` on the server and while hydrating. Pass the children as a function to keep
  browser-only expressions off the server. Use it rather than a `typeof window` check, which
  makes the server and client markup differ.
- `useIsHydrated()` (`helpers/useIsHydrated.ts`) is the hook underneath: `false` on the server and
  during the hydrating render, `true` from the commit after.

```tsx
<ClientOnly fallback={<Skeleton variant="lines" lines={1} />}>
  {() => (
    <p>Times are in {Intl.DateTimeFormat().resolvedOptions().timeZone}.</p>
  )}
</ClientOnly>
```

## Floating content: `Portal`

A panel anchored to the button that opens it is `Popover`, which already portals
(`appendToBody`), traps focus and dismisses itself, a preview that opens on hover is
`HoverCard`, which portals the same way, and a menu that opens at a right-click or a long press
is `ContextMenu`, which always portals and places itself at the point. A command palette is
`Command.Dialog`, which is a `Modal`. `Portal` is for the overlays they don't cover.

`<Portal container?>` (`helpers/portal.tsx`) renders its children into `container` (an element or
a selector), or without one into the `portalContainer` a `ConfigProvider` sets, and
`document.body` when none is set, so floating content escapes an ancestor's `overflow`,
`transform` or stacking context. It renders nothing on the server and during hydration, so the
first client render matches; `disabled` renders in place instead. Use it rather than calling
`createPortal` yourself, which React's server renderer can't render.

Focus follows the DOM, not the React tree: portaled content sits in the Tab order where its
container is, which for the default `document.body` is last, so an overlay you build that takes
focus moves it in when it opens and back to its trigger when it closes. A `HoverCard` moves no
focus when it opens, and a `ContextMenu` moves it to its first item and closes on Tab, handing
focus back. To trap portaled content,
put the trap's ref on the element inside the `Portal`, as below with
`useFocusTrap(panelRef, { active: open, restoreFocus: buttonRef })`. A focus trap doesn't cover
what a `Portal` inside it renders, so render nested overlays inside the trapped element. The
library's own popups, such as `Popover` with `appendToBody`, portal into the `Modal`, `Dialog`
or `Command.Dialog` they're opened in, but a `Portal` of yours doesn't: inside one, give it a
`container` inside the dialog, since its `aria-modal` hides the rest of the page from screen
readers.

```tsx
{
  open && (
    <Portal>
      <div ref={panelRef} role="dialog" aria-label="Filters" tabIndex={-1}>
        …
      </div>
    </Portal>
  );
}
```

Content in `document.body` loses a scoped `Theme`'s variables and a shadow root's styles. In a web
component or a themed section, wrap the area in a `ConfigProvider` whose `portalContainer` is an
element inside it, which also covers what the library's components portal, such as `Popover`'s
`appendToBody` panel or a `Modal` with `portal`. In a shadow root, pass the
element itself, held in state from a ref callback, since a selector can't reach inside one. What
moves there is `position: fixed`, so the element must not sit under an ancestor with a
`transform`, `filter`, `backdrop-filter`, `perspective`, `will-change: transform`, or a `contain`
that includes `paint` or `layout`: that ancestor becomes the containing block, and overlays and
anchored panels land against it instead of the viewport.

## Language and direction: `LocaleProvider`

`<LocaleProvider locale? dir?>` (`helpers/LocaleProvider.tsx`) renders a `<div>` carrying `lang` and
`dir` around the part of the app it covers. A `locale` alone sets the direction of its script
(`"ar-EG"` gives `dir="rtl"`), `dir` sets it whatever the locale, and a nested provider keeps what
it leaves unset. What the library portals inside it, `Portal`'s children included, keeps the same
`dir` and `lang`, and the date pickers take its locale and start the week on its first day. With a
`locale`, the numbers the library writes (page numbers, badge counts, a slider's output) follow
it, and `Combobox`, `Autocomplete`, `Taginput` and `Command` filter ignoring accents where the language
does. With no provider nothing changes, and `<html dir="rtl">` still works on its own.

`useLocale()` returns `{ locale, dir }` from the nearest provider, both `undefined` outside one.
Pass the `locale` to your own `Intl` calls so they match the pickers, and put both on content you
portal without `Portal`. It isn't the page's direction: a component that moves with Left and Right,
or lays something out by side, reads `getComputedStyle(element).direction` when the key or the
pointer arrives, and uses logical properties (`margin-inline-start`, `inset-inline-end`) in its
CSS, so `<html dir>` works with or without a provider.

For numbers, use `useNumberFormat()` rather than an `Intl.NumberFormat` of your own. It returns a
function that writes in the `locale` you pass it, else the provider's, else the runtime's. The
function is the same from render to render for one locale, and it shares one formatter for each
locale and set of options. In JSX, `<NumberFormatter value format locale>` writes the same text in
a `<data value>` element. Inside the library, `library-contributor.md` says which hook a component
takes.

```tsx
const format = useNumberFormat();
const total = format(amount, { style: 'currency', currency: 'EUR' });
```

For a file size, use `useFileSizeFormat()`, which returns a function writing bytes as `Dropzone`
does: decimal units to one decimal place ("1.2 MB", "512 bytes"), in the provider's locale, and in
English outside one.

## Holding focus: `useFocusTrap`

`useFocusTrap(ref, { active, initialFocusRef, restoreFocus })` (`helpers/useFocusTrap.ts`) moves
focus into `ref` when `active` turns on, wraps Tab at the first and last tab stops (the ones the
browser visits, so hidden, disabled, inert and `tabIndex={-1}` elements are skipped and a radio
group counts once) and restores focus when it turns off. It handles Tab only: wire Escape to
close, and call `preventDefault()` on the Escape it closes on, so a `Modal` or `Sidebar` around
the panel stays open for the next one. Pass the trigger's ref as `restoreFocus` for a panel
opened from a button. It looks for the container again each time the component calling it
renders, so `active` can follow `open` alone even when the panel mounts a render later, as
portaled content can. The example below shows the hook's wiring; for a real filter panel opened
from a button, use `Popover`, which does all of this.

```tsx
function FilterPanel({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(panelRef, { active: open, restoreFocus: buttonRef });

  return (
    <>
      <Button
        ref={buttonRef}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        Filters
      </Button>
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Filters"
          tabIndex={-1}
          onKeyDown={e => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </>
  );
}
```

## Light and dark mode: `useColorMode`

`useColorMode({ storageKey })` (`helpers/useColorMode.ts`) returns
`{ colorMode, scheme, setColorMode }`. `colorMode` is the visitor's choice (`'light'`, `'dark'` or
`'system'`), and `scheme` is what's on screen (`'light'` or `'dark'`). `setColorMode` saves a choice
in `localStorage` under `storageKey` (`'theme'`) and writes Bulma's theme attributes on `<html>`, so
no `Theme` is needed. Everything that shares the key stays in step, other tabs included. A server
render says `system` and `light`, and so does the render that hydrates it. `getColorModeScript({
storageKey, classPrefix })` returns the `<head>` script for the first paint, and a Server Component
can call it. For a button, use `ColorModeToggle` or `ColorModeSwitch`.

## Copying text: `useClipboard`

`useClipboard({ duration, onCopiedChange, onCopyError })` (`helpers/useClipboard.ts`) returns
`{ copy, copied, error }`. `copy(text)` writes through the Clipboard API, falls back to the copy
command where that's missing (any plain `http://` page but `localhost`) or refused, and resolves
`true` or `false`; it never rejects. `copied` is `true` for `duration` ms (2000) after a copy that
worked, or until a later copy fails when `duration` is `0`, and `error` holds why the last one
failed; when copies overlap, only the latest one counts.
Call `copy` from the click with text you already have, with no `await` before it, since browsers
only allow a write shortly after the click. The hook announces nothing: say the result in a
`role="status"` region that's in the page, empty, before the click, inside the open modal dialog if
there is one, with a new element per message so a repeat is announced. For a button, use
`CopyButton`, which does all of that already.

```tsx
function CommitId({ sha }: { sha: string }) {
  const short = sha.slice(0, 7);
  const [said, setSaid] = useState({ id: 0, text: '' });
  const { copy } = useClipboard({
    onCopiedChange: done =>
      setSaid(s => ({
        id: s.id + 1,
        text: done ? `Copied commit ${short}` : '',
      })),
  });
  return (
    <>
      <LinkButton
        type="button"
        aria-label={`Copy commit ${short}`}
        onClick={() => copy(sha)}
      >
        <Code>{short}</Code>
      </LinkButton>
      <Span role="status" visibility="sr-only">
        <span key={said.id}>{said.text}</span>
      </Span>
    </>
  );
}
```

## Announcing: `StatusRegion`

`<StatusRegion items describe />` (`helpers/statusRegion.tsx`) is the visually hidden, polite
`role="status"` region the library's components announce through. It announces each item once, when
its `id` joins `items`, with the text `describe(item)` returns (`null` skips it), 100 ms after it
appears, and clears it a second later. Render it from the moment the component mounts, empty, and
keep it mounted; inside an open modal dialog, render it inside the dialog. For a line now and then,
pass the latest as `[{ id, text }]` with a new `id` each time, so a repeat is announced too, and a
`describe` defined outside the component:

```tsx
const sayText = (line: { id: string; text: string }) => line.text;

function SaveButton({ onSave }: { onSave: () => Promise<void> }) {
  const [saves, setSaves] = useState(0);
  const said = saves ? [{ id: String(saves), text: 'Saved' }] : [];
  return (
    <>
      <Button
        type="button"
        onClick={async () => {
          await onSave();
          setSaves(n => n + 1);
        }}
      >
        Save
      </Button>
      <StatusRegion items={said} describe={sayText} />
    </>
  );
}
```

## Files from a drop or a paste: `acceptsFile`, `filesFromTransfer`

For files that arrive some other way than `Dropzone`, such as images pasted into a message box,
check them as `Dropzone` does rather than writing the rules again. `filesFromTransfer(data)`
(`helpers/fileChecks.ts`) reads a drop's `dataTransfer` or a paste's `clipboardData`, in the handler
itself, into `{ file, isFolder }[]`: refuse a folder rather than take the empty `File` the browser
gives it. `acceptsFile(accept, file)` checks a file against an `accept` list (`.pdf`, `image/*`,
`application/pdf`, case-insensitive, other tokens ignored, an empty list takes everything). Neither
reads a file's contents, so a server checks the type again. For a file input, use `Dropzone`.

## State, refs, focus and motion: `useControlled`, `useMergedRef`, `focusControl`, `usePrefersReducedMotion`

`useControlled(value, defaultValue)` (`helpers/useControlled.ts`) returns `[current, setOwn]`: the
caller's value whenever it isn't `undefined` (so `null` is controlled), else one it holds, starting
at the default. `setOwn` changes only the held one and reports nothing, so call your `onChange` (or
`onOpenChange`) beside it. It's the same function while the value stays controlled, or stays
uncontrolled, so it can go in a dependency array. That's how a prop pair like `open` /
`defaultOpen` / `onOpenChange` works both ways.

`useMergedRef(ownRef, forwardedRef)` (`helpers/mergeRefs.ts`) returns one callback ref that hands
the element to up to three refs, the same one while they stay the same; put it on the element when
the component keeps a ref of its own and forwards one. `mergeRefs(...refs)` makes a new one on each
call, so use it outside a render, or inside a `useMemo` of your own to merge more than three.

`focusControl(element)` (`helpers/focusControl.ts`) moves focus to a form control through whatever
its ref holds and returns whether focus is now on it: the element itself when it takes focus, else
the first tab stop inside it (the checked radio of a group), and focus already inside stays put.
Use it for "focus the first field with an error" rather than `ref.current.focus()`, which does
nothing for the controls whose ref is an element around the parts (`Combobox` with `data`,
`Calendar`, `ColorPicker`) or for the element around a `Checkboxes` or `Radios`.

`usePrefersReducedMotion()` (`helpers/usePrefersReducedMotion.ts`) is `true` while the user asks for
reduced motion. Read it for motion that runs in script, such as `scrollIntoView({ behavior })` or a
typing effect; CSS motion takes the media query in the stylesheet. It's `false` on the server and the
first render, then reads the preference.

## Following a disabled `Fieldset`: `useFieldsetDisabled`

`useFieldsetDisabled(disabled)` (`form/FormContext.tsx`) is the component's own `disabled` prop
whenever it isn't `undefined` (so `false` wins), else whether a disabled `Fieldset` holds the
component. The browser disables native controls in a disabled fieldset on its own; use what the hook
returns for the rest, as the library's form inputs do: the disabled look, a widget that isn't a form
control (take it out of the tab order and set `aria-disabled`), and parts a disabled control stops
showing, such as a remove button. Take `disabled` with no default of your own, or `false` wins over
the Fieldset. Content in a Fieldset's `legend` reads the state from outside it, as the browser leaves
the legend's controls enabled. A plain `<fieldset disabled>` tells it nothing.

```tsx
function TopicTags({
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
```

## SCSS utilities — from the `bulma` package

```scss
@use 'bulma/sass/utilities/initial-variables' as iv; // iv.$class-prefix
@use 'bulma/sass/utilities/css-variables' as cv; // cv.getVar, cv.register-vars
```

In an app these work too (styling-ladder rung 3 in `SKILL.md`): `npm i -D sass` and Vite
compiles imported `.scss` zero-config — `bulma` resolves because it's a runtime dependency of
bestax-bulma.

- `iv.$class-prefix` — the configurable class prefix; prepend to every selector.
- `cv.getVar("name")` — emits `var(--bulma-name)`; use for both Bulma vars (`"primary"`,
  `"radius"`, `"scheme-main"`, `"text"`) and your own registered vars.
- `cv.register-vars((...))` — declares `--bulma-*` custom properties on the current selector.

## SCSS mixins — from bestax-bulma

bestax-bulma's own `extras-*` mixins, such as `extras-sr-only` and `extras-focus-outline`, load from
`@use '@allxsmith/bestax-bulma/scss/mixins-only' as *;`, which writes no CSS of its own, so your
stylesheet gets only what the mixins you include write. A mixin that runs one of the library's
keyframes, such as `extras-loading-animation` (`extras-spin`), needs `bestax.css` or `extras.css` on
the page. An older bestax-bulma has no `mixins-only`: load `scss/mixins` there, which has the same
mixins and also writes the library's `extras-*` keyframes.
