# Purslet, a crypto wallet and its browser extension

A wallet that leads with what other sites can take from you. It's built with
[bestax](https://bestax.io), React components for Bulma v1, its chart with bestax-charts and its
forms with bestax-forms. One build makes the site and a browser extension, and both are drawn by the
same code.

**It's a demo, and it holds no coins.** Every coin, network, site, person and address in it is
invented, and nothing you type leaves your browser. There's no wallet code and no blockchain package
in it. It never asks for, makes or keeps a real key or recovery phrase, so don't type one.

- **In reach:** how much could leave without asking you, which sites could take it, and how to lower
  a site's limit or cut it off.
- **Send:** a slip says what will happen before anything does, and a copy of an address you know is
  caught.
- **A site's request:** allow it once, up to a limit, or refuse it.
- **Receive**, **Activity**, **Addresses**, **Networks** and **Recovery**.
- **Extension:** the toolbar window, working in the page, and how to load the real one.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev crypto-wallet`, which writes the project out with
its blocks and scenes, installs it and starts it.

The demo's wallet lives in the page's memory, so a reload starts it over. Send 13 of any coin to see
a payment fail.

## Load the extension

1. Run `npm run build`.
2. Open your browser's extensions page (`chrome://extensions` in Chrome) and turn on its developer
   mode.
3. Load the unpacked extension from the `dist` folder.

`public/manifest.json` describes the extension, and `popup.html` is its window. The `dist` folder
holds the site and the extension together, and you can host it as the site without taking anything
out. To ship the extension alone, build it from a copy without `index.html`.

**What was tested:** the built extension loads in Chromium with no errors in its manifest, and its
window opens, sends and answers a request there. Firefox, Safari and the extension stores weren't
tried. Its request from a site is a made-up one. A real one needs a content script to speak to the
page, a background worker to hold the request while the window is shut, and permissions in the
manifest, and the template has none of the three.

## Plug in a real wallet

The pages and the window ask for everything through one type, `Wallet` in `src/wallet/types.ts`, and
one line in `src/wallet/index.ts` says which wallet that is:

```ts
export const wallet: Wallet = createMockWallet();
```

Write an object of that type and put it in the line. The pages don't change. A method that can't do
its work throws an `Error`, and the person reads its message. No key and no recovery phrase passes
through the type: whatever you plug in keeps those to itself and shows its own screens for them.

This is what a wallet behind your own API could look like. It's an example only: nothing in the
template uses it, and it hasn't been run against a server. A wallet that signs on the device does
the same with its library's calls.

```ts
import type { Wallet } from './types.ts';

const DATES = new Set(['at', 'until', 'lastUsed', 'known', 'checkedAt']);

export function createHttpWallet(base: string, everyMs = 15_000): Wallet {
  async function call<T>(
    path: string,
    method = 'GET',
    body?: object
  ): Promise<T> {
    const answer = await fetch(base + path, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const text = await answer.text();
    if (!answer.ok) throw new Error(text || 'The wallet isn’t answering.');
    // JSON carries dates as text.
    const revive = (key: string, value: unknown) =>
      DATES.has(key) && typeof value === 'string' ? new Date(value) : value;
    return (text ? JSON.parse(text, revive) : undefined) as T;
  }
  const at = (kind: string, id: string) => `/${kind}/${encodeURIComponent(id)}`;

  return {
    unlock: () => call('/session', 'POST'),
    lock: () => call('/session', 'DELETE'),
    isOpen: async () => (await call<{ open: boolean }>('/session')).open,

    networks: () => call('/networks'),
    setNetwork: (id, on) => call(at('networks', id), 'PUT', { on }),
    accounts: () => call('/accounts'),
    holdings: id => call(`${at('accounts', id)}/holdings`),
    moves: (id, search) =>
      call(`${at('accounts', id)}/moves/search`, 'POST', search),

    prepare: order => call('/slips', 'POST', order),
    // Only the slip's id goes back, so what was read is what is sent.
    send: slip => call(`${at('slips', slip.id)}/send`, 'POST'),

    grants: id => call(`${at('accounts', id)}/grants`),
    setLimit: (id, limit) =>
      limit === null
        ? call(at('grants', id), 'DELETE')
        : call(at('grants', id), 'PUT', { limit }),
    asks: () => call('/asks'),
    answer: (id, answer) => call(`${at('asks', id)}/answer`, 'POST', answer),

    people: () => call('/people'),
    addPerson: person => call('/people', 'POST', person),
    removePerson: id => call(at('people', id), 'DELETE'),

    waysBack: () => call('/ways-back'),
    checkWayBack: id => call(`${at('ways-back', id)}/check`, 'POST'),

    onChange(changed) {
      const timer = setInterval(changed, everyMs);
      return () => clearInterval(timer);
    },
  };
}
```

`src/address.ts` knows the shape of the demo's invented addresses. Change it for your network's, and
check an address's own checksum there with your network's library.

The demo's clock stands at one moment. Once the figures are yours, make `IS_LIVE` true in
`src/clock.ts`. The name, the demo line, the tabs and the limit Purslet offers a site are in
`src/site.ts`, and the colors are at the top of `src/index.css`.

## Images

The shut purse is the clasp-purse scene of the bestax scene library, drawn as code. Press its clasp.
The open purse, the coins and the sites' marks are inline SVG drawn for this template. The favicon is
a hand-written file, and the extension's icon is a picture exported from a drawing in `design/`.
`image-provenance.json` records both. The chart is drawn by bestax-charts from the data, the QR code
by bestax from the address, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
