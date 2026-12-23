## The ends of a form: inquiry-form

`src/blocks/inquiry-form/` holds the two ends of a form that asks a business something, such as
an application, a tour request or a valuation. The fields between them are the page's.

- **`ErrorSummary`** goes over the fields and takes `problems`, each the `id` of a control and
  what is wrong with it. It renders nothing while there are none. Each time it is handed a new
  array it takes focus and is announced, and each line moves focus to its field, so give every
  control the `id` its problem names and show the same message under the control. Hand it a new
  array only when a send fails: one made as the visitor types takes focus out of the field.
- **`SentCard`** takes the form's place once it is sent: a `title`, a line under it, `next`, the
  steps that follow in order, each with an icon, and `actions` at the foot. The card takes
  focus as it appears, unless `takesFocus` is off, as for a page a visitor can open on its own.
  Its heading is the page's `h1` unless `titleAs` says `h2`. An action that brings the form back
  takes the card away with its focus, so move focus to the form's first field.
- Nothing here sends anything. A template's form is a demo until its `onSubmit` posts to a
  server of your own.
