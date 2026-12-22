## A form in steps: step-form

`src/blocks/step-form/` holds `StepForm`: a row of steps, one step's fields at a time with Back and
Continue, and the answers handed back in `onSubmit`. It brings no section or container, so it drops
into any page.

- A step is an `id`, a `label` for the row of steps, a `title`, and `render`, which draws its
  fields from the step it's handed: `answers` holds every answer so far, earlier steps' included,
  `set(name, value)` changes one, and `field(name)` gives a bestax control its `id` and its
  problem. Spread it on the control itself (`<Input label="First name" {...field('firstName')} />`),
  never on a `Field` around it, and give a control that takes no message `field(name).id` as its
  `id`, so the summary's links reach it.
- `validate` returns a problem per answer, in words that say what to do ("Enter your first name"):
  the summary lists those words as links, and nothing else names the field.
- `onNext` runs when a valid step is left, for a step that asks a server. What it returns joins the
  answers. Changing an earlier answer sends the visitor back through that step's button, so its
  answer is never stale.
- `actions: false` is for a step that draws its own way on with `next()` and `back()`. `when`
  leaves a step out, and `next` and `nextIcon` word its button.
- `review` ends the form in a list of each step's `summary`, with a Change button back to it, and
  `acknowledgement` there is a box the visitor has to tick.
- `draft` keeps a half-filled form: `session` for this tab, `local` until it's sent. Name answers
  that must never be kept, such as a signature, in its `omit`, with any JSON can't hold, such as a
  file. A draft comes back at the step it was left on, or at the first step that has to be gone
  through again: one missing an answer, or one with `onNext`, whose answer may have changed.
  Sending clears it, and `clearDraft` does for a page that resets its data.
- `onSubmit` may be async. What it resolves to goes to `sent`, which draws what replaces the form,
  and what it throws is shown above the fields with the visitor's answers kept.
- For a page that puts the row of steps somewhere else, such as a band under its navbar, call
  `useStepForm` and place `StepFormSteps` and `StepFormBody` yourself. `step` and `onStepChange`
  let a router keep the current step in the address.
