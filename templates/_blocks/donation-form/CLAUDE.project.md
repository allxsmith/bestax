## Giving: donation-form

`src/blocks/donation-form/` holds `DonationForm`, a donation page's form, and `GiftReceipt` for the
page that says thank you. It's a demo: it takes no payment, and says so over the form and under the
give button. Keep both notices for as long as that's true.

- Give it the `amounts` for a gift made once and for a monthly one, each with what it `does`, and
  what a gift can go `toward`. The visitor picks an amount or types one, down to `minimum`.
- `does(gift)` writes the summary's line for the gift, typed amounts included. Without it, the
  summary repeats the picked amount's own line and says nothing for a typed one.
- `onSubmit` gets the `Donation`: money in whole cents (`gift`, `fee`, `total`), the giver, who it's
  given for, a receipt number, and the card's last four digits, which is all that's kept of it.
  `formatCents` writes an amount, and `short` leaves off a `.00`.
- Pass an amount picked on another page as `initial`: one the form offers starts picked, and any
  other starts typed.
- The card is the test-card-field block's, and starts filled in with the number that goes through.
  The other number listed declines, which the form says beside the field.
- A send that finds problems lists them in a box over the form, which takes the focus, and each
  links to its field. The links move focus and leave the address alone, so they work in a template
  that routes on the hash.
- `GiftReceipt` shows the receipt's lines and saves them as a text file. `receiptRows` gives the
  lines alone.
