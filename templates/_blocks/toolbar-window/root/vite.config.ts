import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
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
      // Every page beside this file is built: index.html, the site, and
      // popup.html, the window the extension opens.
      input: readdirSync(import.meta.dirname).filter(name =>
        name.endsWith('.html')
      ),
    },
  },
});
