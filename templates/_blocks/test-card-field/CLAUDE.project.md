## Cards in a demo: test-card-field

`src/blocks/test-card-field/` holds `TestCardField`, the card number, expiry and security code of a
form that takes no real card, and the test numbers it does take.

- Every template that takes a card uses these numbers and no others. Each starts `0000`, a range
  no card network issues from, and `TEST_CARDS` gives what each stands for: `approved`, `declined`
  or `check`, a card whose bank asks the visitor to confirm it's them. Word each one's `label` for
  the page (`cards`), and keep the numbers and what they do.
- A digit that would start a real number is dropped as it's typed or pasted, so a real card number
  never reaches the page's state, a draft or a mock API. Don't add a second card input beside this
  one, and don't turn the browser's saved cards back on: the fields set `autoComplete="off"` on
  purpose.
- The page holds the card (`value`, from `EMPTY_CARD`) and checks it when the form is sent:
  `checkTestCard(value)` gives the problems to hand back as `problems`, and with none, the test
  card, whose `outcome` the page acts on. Keep `lastFour(number)` and nothing else of a card.
- When the check finds problems, move the focus to the first field that has one, so a screen
  reader says what went wrong: the fields' ids are the `id` you give the block and `-number`,
  `-expiry` or `-code`. The preview's form shows it.
- The notice says "Demo, no real money". Pass `notice={false}` only where the page around the form
  already says so.
- No card network's name or mark goes beside the field. The icon is a plain card.
