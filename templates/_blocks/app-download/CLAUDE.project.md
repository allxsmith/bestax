## Getting the app: app-download

`src/blocks/app-download/` holds the ways to get a mobile app.

- `StoreButtons` takes `stores`, each with a `name`, the `phone` it's for and the `href` of the
  app's page in it. A store with no `href` is a plain button that calls `onPick`.
- The stores are named in words. Apple and Google own their badges and set the terms for using
  one, so read those before you put one here.
- `QrCard` draws `value`, a whole address, as a QR code. It's for a visitor on a computer, so hide
  it on a phone with `visibilityMobile="hidden"` on what holds it.
- `SendLink` takes an address and hands it to `onSend`. A throw keeps the form and says the email
  didn't go.
