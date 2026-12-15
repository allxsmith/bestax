import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';

// https://vite.dev/config/
//
// msw's plugin serves mockServiceWorker.js in dev and writes it into the
// build, so no copy of the worker sits in public/ to fall behind the msw
// version installed. 'worker-only' keeps the app on msw's stable setupWorker.
export default defineConfig({
  plugins: [react(), msw({ mode: 'worker-only' })],
});
