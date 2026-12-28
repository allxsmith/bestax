# form/ — form controls

Bulma's Field/Control composition model: `Field` wraps label + control + help text; `Control`
wraps a single input and handles icons/loading. Inputs compose inside them — there is **no form
library** in bestax-bulma and none should be added here; validation is userland
(`skills/bestax-form` teaches the pattern). The binding to a form library is a package of its
own, `@allxsmith/bestax-forms` (`bestax-forms/`), which connects React Hook Form to these
controls through props they already take: `value`, `onChange`, `onBlur`, the ref, `name`,
`disabled`, and `color`, `aria-invalid` and `message` for a field's error. So a control here stays
bindable by keeping those props to their usual meanings, and takes no dependency for it.

**Belongs here?** Anything a user types into or selects with. Display widgets go in
`../components/`.

Conventions:

- `FormContext.tsx` is presence detection, not state: `useInsideField`/`useInsideControl` let
  an input skip rendering its own Field/Control wrapper when already inside one, and it backs
  group components (Radios). Preserve that skip-if-wrapped behavior in new inputs. Decide the
  Field with `rendersOwnField` rather than `!insideField` alone: `Control` provides no field
  context, so that test puts a `.field` inside a bare `.control` (#905). Pass it every prop
  that changes the Field's own markup, and add a new one to its list, or a bare `Control`
  silently drops it; a new wrapper also joins the table in `__tests__/bare-control.test.tsx`.
  `Autocomplete` and `Numberinput` still decide with `!insideField`, because the helper
  cannot fix them: Autocomplete's own markup carries a `.control`, and Numberinput's root is
  itself a `.field`, so either one still nests inside a bare `Control` with no Field of its
  own. Bringing them in means changing that markup first.
  Decide the Control with `rendersOwnControl` the same way: pass it every prop you hand your
  own `Control`, as the caller gave it rather than after a default, so that inside a caller's
  `Control`, where those props do nothing, it can warn about the ones set (#921). A picker
  passes its `inline` too, since inline it renders no Control in either place. A new
  Control-level prop joins `ControlLevelProps`, and `bare-control.test.tsx` fails until it does.
- A labeled `Field` names the one control it holds (#495, #939), and a new input keeps that
  working by going through the label hooks in `useAutoLabelId.ts` rather than wiring ids
  itself. One that renders its own input calls `useAutoLabelId` and puts `controlId` on that
  input after any props spread, where an undefined `id` key would wipe it, passing
  `hasInput: false` in a mode that renders none, so nothing derives ids from the Field's. A group calls `useAutoLabelledBy` with its remaining props as `callerProps`,
  so an `aria-label` or `aria-labelledby` the caller set still wins, and puts
  `ariaLabelledBy` on its group element. Once the Field's content has mounted, its label keeps
  the generated `for` only while some content has reported holding the Field's id, so
  `useAutoLabelId` reports when the control took it (#1004). Anything new that puts that id
  on an element takes it through `useFieldLabelTarget` or `useAutoLabelId`, which report it,
  and never reads `useFieldLabelId` itself, or the label drops the `for` that names it.
  `__tests__/field-label-readers.test.ts` fails on a module outside its `READERS` list that
  reads it. Content that takes no id, a group included, has nothing to report.
- `*Base.tsx` files (`InputBase`, `SelectBase`, `DateInputBase`, `TimeInputBase`, …) are the
  raw controls without the Field/Control wrapping — deliberately exported from `src/index.ts`
  as escape hatches, so they are public API too. A base with a single input of its own takes
  its id from `useFieldLabelTarget`, which hands it the Field's id when the caller set none and
  tells the Field when it did, as `InputBase` does, so a labeled `Field` names it when
  composed by hand (#968). A picker base passes `!inline` as its `hasInput`, since inline it
  renders no input. A base that is a group, as `DateRangeInputBase` is, calls
  `useAutoLabelledBy` with no label of its own and puts `ariaLabelledBy` on its group in
  every mode, `inline` too, so a labeled `Field` names it as it names the wrapper (#1005).
- A control's `onFocus` and `onBlur` are the control's, not its parts': each is called once, as
  focus enters the control and as it leaves, because a form marks a field touched and validates
  it on blur (#2918). A control with more than one part that takes focus puts the caller's two
  handlers through `useFocusWithin` (`../helpers/useFocusWithin.ts`) on the element around the
  parts, with `portaledId` for a popover that may render in the body, `target` for its field, so
  the event's `target` has the field's `name` and `value` whichever part focus left from, and
  `currentTarget` when the handlers were on another element before.
  `__tests__/control-focus.test.tsx` has a case per control and mode, and a new one joins it.
- A red control with a `message` is announced as invalid (#2917). A control that renders a `message`
  puts `fieldInvalid(…)` (`useFieldMessage.tsx`) in `aria-invalid`, after any props spread, on the
  element that takes the caller's own `aria-invalid`, so `aria-invalid={false}` still wins. Give it
  the `color` the caller passed rather than a default, and `undefined` where `color` is the text
  color helper or, as on `Rate`, the icons' look. Leave it off a `role="group"` or a plain
  `<div>`, which ARIA doesn't support it on.
- A control that keeps its own value answers a reset of its form through `useFormReset`
  (`../helpers/useFormReset.ts`), since nothing else tells React state the form was reset
  (#2920). Uncontrolled, it goes back to `defaultValue` and calls `onChange` with it when that
  changes the value. Controlled, it calls nothing and leaves the value to its owner, as a
  controlled native input does: a control with `bind` is always controlled, and a call
  there would overwrite the defaults React Hook Form had just put back. TreeSelect and Cascader
  came first and report an empty value when controlled, except when they are bound;
  don't copy that. `__tests__/form-reset.test.tsx` has a case per control, and a new one joins
  it.
- Every wrapper control that holds a value takes `bind`, a field of a form (`fieldBinding.ts`).
  The type names no form library and never will, so any of them can make one, and
  `__tests__/bindable.test.tsx` makes one from `useState` to hold that. bestax-forms' `Form<Name>`
  controls don't use it yet (#2911). A control
  gets it by exporting `bindable(XControl, shape)` (`bindable.tsx`), where `XControl` is the
  `forwardRef` and `shape` says what's the control's own: its empty value, the prop that holds the
  value, how to read a change, and whether it has a `color` and in which modes it takes `aria-invalid`. Without `bind`, the wrapper renders the
  control as it is. The TSDoc stays above the exported const, which is where the docs generator
  reads it. An option of a group (`Radio`, `RadioCard`) and a `*Base` control take none.
- Basic inputs (Input, Select, TextArea, …) ship no CSS, but more of this folder has SCSS
  than you'd guess: even Checkbox and Radio have themed partials, File has one for its keyboard
  focus ring and a boxed CTA's corners, and every extended input (Autocomplete, DateInput,
  Numberinput, Rate, Slider, Switch, Taginput, …) does too. Check `../scss/form/_index.scss` for
  the authoritative list before changing visuals.
- `__tests__/form-control-contract.test.tsx` holds every control here, wrapper and base, to
  what a form library needs from it (#2912): a ref that takes focus, `onBlur` on leaving the
  control, `onChange` in a known shape, `value` and `defaultValue`, `name` and reset, `disabled`
  and `readOnly`, and an error that's announced. A new control gets a row for each of its modes,
  and the test fails until it has one. A line a control doesn't meet yet is listed in its row's
  `known` with the issue that fixes it, and the test expects that line to fail, so the fix
  removes the entry in the same PR.

Follow the anatomy rule in `bulma-ui/CLAUDE.md` (test + story + docs page + export + catalog).
