# Leaked keys

A dashboard for keys that got out, from Fobwick, an invented security app. Each of five keys at
Skelderby Ferries, an invented company, is drawn as a mobile: the key at the top, everything that
still uses it hanging below, and what people would miss under that. It's built with
[bestax](https://bestax.io), React components for Bulma v1.

- **One key:** turn it off now and everything falls on the floor. Look after the swap, and each piece
  hangs from a new key. The list under the drawing says the same in words, and the label beside it
  says where the key was found and whose it is.
- **All keys:** every key on one wall, and where Fobwick doesn't look.
- **Replace it:** the steps to a new key. Each one you finish moves its own piece across, and undoing
  one undoes those after it, since the order is what keeps things up.

It shows what used a key in 90 days, so something that runs once a year wouldn't be there. Nothing is
ever turned off, and no key is shown or asked for, only a name and a made-up word.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev fobwick`, which writes the project out with its
blocks, installs it and starts it.

## Your own key store

`src/keyStore.ts` is all the app asks of a key store, and its last line names the one in use. Write
your own beside it and name it there:

```ts
export const ourKeyStore: KeyStore = {
  now: () => new Date(),
  keys: async () => (await get('/leaked-keys')).map(toKey),
  done: () => get('/leaked-keys/steps'),
  setDone: (key, steps) => put(`/leaked-keys/${key}/steps`, { steps }),
};
```

`toKey` lists what used each key lately, when, and what people would notice. Leave the key itself out
of it. The teams and findings come from the `skelderby-world` block, so put your own in
`src/blocks/skelderby-world/world.ts`.

`src/data/mockKeyStore.ts` is the made-up one. The steps you've done stay in the browser, and "Undo
every step", at the foot of each page, clears them.

The steps are in `stepsOf` in `src/keys.ts`, with how the things that stop are counted: each use is
one, and so is each thing it does for people. A use nobody would miss counts for nothing, but it
still gets a piece and a step.

The colors are at the top of `src/index.css`, in Bulma's variables, then the wall's and the pieces'.

## Images

The favicon is a hand-written SVG drawn for this template, and `image-provenance.json` records it.
The mobile, its pieces and the mark in the bar across the top are SVGs drawn for it too, in
`src/composites/`, and the list of uses decides where each piece hangs. The icons are Font Awesome's
free set.

## License

MIT, as `LICENSE` says.
