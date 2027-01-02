# Password manager

A demo of a password manager from Brasspeg, an invented app. Every password is cut as a key: the
harder it is to guess, the more teeth it has, and two logins with the same password hang on the same
key. It's built with [bestax](https://bestax.io), React components for Bulma v1, and its forms with
bestax-forms.

**It's a demo, and no place for a real password.** Everything in it is invented, lives in the page's
memory and is gone when the page closes. It encrypts nothing. See
[A store of your own](#a-store-of-your-own) before you build on it.

- **The vault:** logins, cards, notes and passkeys in one list, with a search, folders and kinds that
  stay in the page's address. A secret shows when you ask for it, and copying one doesn't show it.
- **The checkup:** the key board. Logins that share a password hang together, easy ones have few
  teeth and old ones have gone green. Each opens a page that takes you through the change.
- **Make one:** passwords from words, letters or digits, and how hard each is to guess, in coin flips
  you can check.
- **People:** a folder for the household, things shared one at a time, and a spare key for somebody
  you trust, with days to say no.
- **Locking:** it locks by itself, and the rules for when are yours.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev brasspeg`, which writes the project out
with its blocks, installs it and starts it.

## A store of your own

The pages ask one object for everything, the `VaultStore` in `src/vault/store.ts`, and
`src/vault/index.ts` picks which one. The list a store gives the pages holds no secrets: each is asked
for by name when it's shown or copied, so a real store can keep them encrypted until then. Write one
against your server and swap it in:

```ts
import { createServerStore } from './server';

export const store: VaultStore = createServerStore('/api/vault');
```

**This template has no encryption, and that part isn't one to write yourself.** A store that holds
real passwords needs, at the least:

- Encryption on the device, with a library that has been reviewed by people outside your team, so the
  server only ever holds what it can't read.
- A key made from the passphrase by a slow function made for it, such as Argon2id, with a salt for
  each person. The passphrase itself never leaves the device.
- Sharing by each person's public key, never by sending a secret through the server in the open.
- A lock that drops the keys and every secret from memory, and not only from the screen.
- A content security policy, no third-party scripts, and sign-in you can trust.
- A security review by somebody outside before the first real password goes in.

`holdNext` keeps a password that a site may have before the vault does, so it's still there after a
lock. A real store encrypts it like any other.

`src/vault/demo.ts` is the demo's own store, over the invented vault in `src/vault/seed.ts`. The cut of
a key there is a plain hash, there to draw a picture. In a real store, work it out on the device from
a secret the server doesn't have, or don't store it.

What a visitor picks under Locking and devices lasts until the page closes, and
`src/composites/prefs.ts` says where to keep it. The words a password is made from are in
`src/vault/words.ts`, and how many teeth a key gets is worked out in `src/vault/strength.ts`, which is
a rough guide and no promise.

The colors are in `src/index.css`, in Bulma's variables.

## Images

The favicon, and the mark in the bar across the top, are a hand-written SVG drawn for this template,
and `image-provenance.json` records it. The keys are drawn in code by `src/composites/Key.tsx`, the
bank card is bestax's card scene, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
