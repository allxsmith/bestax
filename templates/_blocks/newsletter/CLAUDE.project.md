## Newsletter sign-up: newsletter

`src/blocks/newsletter/` holds `NewsletterForm`, an email and a button for a mailing list.

- `onJoin(email)` is where the address goes to your list. The button waits on it, and a throw says
  the address wasn't added. Until you write one, the form thanks the visitor and sends nothing.
- `thanks(email)` gives the words that take the form's place. They take the keyboard's focus too.
- The heading and the box or band round the form are the page's own. In a card, leave
  `layout` alone. Where a line has room for both, `layout="row"` joins the button to the field.
- Two forms on one page need a `label` each, so a screen reader can tell their fields apart.
