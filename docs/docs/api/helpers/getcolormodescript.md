---
title: getColorModeScript
sidebar_label: getColorModeScript
description: getColorModeScript returns the script that puts a visitor's saved light or dark choice on the page before the first paint, so it never flashes the other scheme.
keywords:
  - dark mode
  - flash
  - FOUC
  - Content-Security-Policy
  - getColorModeScript
---

# getColorModeScript

## Overview

`getColorModeScript` returns the script that puts a visitor's saved light, dark or system choice on the page before the first paint, so it never flashes the other scheme.

[`useColorMode`](./usecolormode.md) and its two controls bring a saved choice back as soon as React
renders, but a page can paint before React runs. A visitor who picked dark on a light machine would
see a light page first. This script runs in the `<head>`, before anything is drawn.

It returns JavaScript as a string, not a tag. Put it in a plain inline `<script>`. One with
`type="module"`, `async` or `defer` can run after the first paint.

---

## Import

```tsx
import { getColorModeScript } from '@allxsmith/bestax-bulma';
```

---

## Usage

### Vite

A small plugin in `vite.config.ts` writes it into `index.html`, in the dev server and in the build.

```ts title="vite.config.ts"
import { getColorModeScript } from '@allxsmith/bestax-bulma';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'color-mode-script',
      transformIndexHtml: () => [
        {
          tag: 'script',
          children: getColorModeScript(),
          injectTo: 'head-prepend',
        },
      ],
    },
  ],
});
```

### Next.js

Render it in the root layout. It's a plain function, so a Server Component can call it. The script
changes `<html>` before React hydrates it, so tell React to expect that with
`suppressHydrationWarning`, which covers that one element's attributes and nothing inside it.

```tsx title="app/layout.tsx"
import { getColorModeScript } from '@allxsmith/bestax-bulma';
import '@allxsmith/bestax-bulma/bestax.css';
import type { ReactNode } from 'react';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: getColorModeScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

### A Page With No Build Step

Print the script, and paste it into a `<script>` in the page's `<head>`.

```bash
node --input-type=module -e "import { getColorModeScript } from '@allxsmith/bestax-bulma'; console.log(getColorModeScript())"
```

### A Key or a Class Prefix of Your Own

The script runs outside React, so it can't read `ConfigProvider`. Give it the `storageKey` the
controls have, and the `classPrefix` the app sets.

```tsx
getColorModeScript({ storageKey: 'tallypost-mode', classPrefix: 'bestax-' });
```

---

## Content-Security-Policy

A policy without `'unsafe-inline'` blocks inline scripts, this one included. The page still works,
and shows the saved choice once React renders. To let the script run, pick one:

- **A nonce,** when a server renders each page. Put the request's nonce on the script. Browsers hide
  a nonce from the page once it's parsed, which React 18 reports as a mismatch in development, so give
  the script `suppressHydrationWarning` too.

  ```tsx
  <script
    nonce={nonce}
    suppressHydrationWarning
    dangerouslySetInnerHTML={{ __html: getColorModeScript() }}
  />
  ```

- **A hash,** when the pages are static files. The string is the same for the same options, so work
  the hash out where you write the policy. Do it in the build rather than by hand: the script can
  change with a bestax release.

  ```ts
  import { createHash } from 'node:crypto';
  import { getColorModeScript } from '@allxsmith/bestax-bulma';

  const hash = createHash('sha256')
    .update(getColorModeScript())
    .digest('base64');
  const policy = `script-src 'self' 'sha256-${hash}'`;
  ```

- **A file of your own,** under `script-src 'self'`. Write the string to a file in the build and load
  it from the `<head>` with `<script src="/color-mode.js"></script>`. It holds the page up for one
  more request.

The options are escaped, so a key or a prefix can't end the string, the script or its tag, whatever
is in it. The script reads one `localStorage` key, compares the value with `light`, `dark` and
`system`, and never puts it in the page as anything else.

---

## What It Does

| Saved                       | On `<html>`                                                           |
| --------------------------- | --------------------------------------------------------------------- |
| `light` or `dark`           | `data-theme` is set to it, and the prefixed attribute with a prefix   |
| `system`                    | Both attributes are removed, a pinned scheme included                 |
| Nothing, or storage blocked | Nothing changes, so Bulma follows the OS, or the scheme the page pins |

---

## Coming From a Script of Your Own

A page that already saves `light` or `dark` under `theme` needs no change to the saved value: the
hook reads it. Replace the old script when you can, since one written for two choices handles two
cases differently:

- **It may ignore a saved `system`.** On a page that pins a scheme, that visitor sees the pinned one
  until React renders. The page is right after that.
- **It may write the OS's scheme when nothing is saved.** The hook reads that as a scheme the page
  pins, so the page stops following the OS until the visitor picks System.

---

## Accessibility

- A flash of the other scheme is a full-screen change in brightness, which is hard on people with
  photophobia or migraine, and a dark page that opens white is the worst case.

---

## Related Components

- [`useColorMode`](./usecolormode.md): The hook that saves the choice.
- [`ColorModeToggle`](../components/colormodetoggle.md) and
  [`ColorModeSwitch`](../components/colormodeswitch.md): The controls.
- [`Theme`](./theme.md): Says how a page that shows one scheme pins it.

---

## Additional Resources

- [MDN: Content-Security-Policy script-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src)
- [Vite: transformIndexHtml](https://vite.dev/guide/api-plugin.html#transformindexhtml)

---

## API

```tsx
function getColorModeScript(options?: {
  storageKey?: string;
  classPrefix?: string;
}): string;
```

| Option        | Type     | Default   | Description                                                                              |
| ------------- | -------- | --------- | ---------------------------------------------------------------------------------------- |
| `storageKey`  | `string` | `'theme'` | The `localStorage` key the choice is saved under, the one the controls have.             |
| `classPrefix` | `string` | `''`      | The `ConfigProvider`'s class prefix, to write the attribute a prefixed stylesheet reads. |
