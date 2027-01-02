## The extension's window: toolbar-window

`src/blocks/toolbar-window/` holds `ToolbarWindow`, the small window a browser extension opens from
its button, and this block's `vite.config.ts` builds every page beside it, so `popup.html` comes out
of the same build as the site.

- `popup.html` has no script written in it, since an extension's pages refuse one. It loads
  `src/popup.tsx`, which shows `ToolbarWindow` and nothing around it.
- `isFramed` draws a browser's toolbar over the window, to show the extension on a page.
- `public/manifest.json` is the extension's own file. Ask for a permission there only when the code
  uses it.
- Load `dist` as an unpacked extension after `npm run build`. Code fetched from another site won't
  run in an extension, so install what you need.
