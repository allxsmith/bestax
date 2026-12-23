import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';

// https://vite.dev/config/
//
// msw's plugin serves mockServiceWorker.js in dev and writes it into the
// build, so no copy of the worker sits in public/ to fall behind the msw
// version installed. 'worker-only' keeps the app on msw's stable setupWorker.
//
// The mock API loads as a chunk of its own, SimpleWebAuthn's server code and
// msw, past Vite's 500 kB warning by design, and a build without the mock
// leaves it out. The limit sits just above it, so a warning still means
// something.
export default defineConfig({
  plugins: [react(), msw({ mode: 'worker-only' })],
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        // One stylesheet, in the order the code imports it, as in dev. When a
        // build splits the app into parts, a part's CSS can load ahead of
        // Bulma's, and then Bulma's rules win over the app's own.
        codeSplitting: {
          groups: [
            {
              name: 'styles',
              test: /\.(css|less|sass|scss|styl|stylus|pcss|postcss|sss)$/,
            },
          ],
        },
      },
    },
  },
});
