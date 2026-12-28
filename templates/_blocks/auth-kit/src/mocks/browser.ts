import type { RequestHandler } from 'msw';
import { setupWorker } from 'msw/browser';
import { defineNetwork, InterceptorSource } from 'msw/experimental';
import { FetchInterceptor } from '@mswjs/interceptors/fetch';
import { withFolder } from '../address.ts';
import { authHandlers } from './handlers/index.ts';

export type MockMode = 'service worker' | 'fetch interceptor';

function withTimeout<T>(promise: Promise<T>, ms: number, what: string) {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`${what} timed out after ${ms} ms`)),
        ms
      )
    ),
  ]);
}

// Whether the mock answers a request. Anything else (a dev server's
// index.html, a network error) means it is not in the request's path.
async function mockAnswers() {
  try {
    const response = await withTimeout(
      fetch('/api/demo/health', { cache: 'no-store' }),
      4000,
      'GET /api/demo/health'
    );
    const body = (await response.json()) as { ok?: unknown };
    return body.ok === true;
  } catch {
    return false;
  }
}

// Starts the mock API and resolves once it answers. msw's service worker is
// the usual path. Where a page can't register one, or the worker never
// answers, the same handlers run behind a patched fetch instead: StackBlitz
// keeps its own service worker in charge of its preview, so there the
// fallback is the only path. msw falls back by itself only when the browser
// has no service worker API at all. Either way the handlers run in this
// page, so the "server" is the visitor's browser.
export async function startMockApi(
  handlers: RequestHandler[] = []
): Promise<MockMode> {
  const all = [...handlers, ...authHandlers];
  if ('serviceWorker' in navigator) {
    const worker = setupWorker(...all);
    try {
      await withTimeout(
        worker.start({
          onUnhandledFrame: 'bypass',
          quiet: true,
          serviceWorker: { url: withFolder('/mockServiceWorker.js') },
        }),
        8000,
        'Starting the mock API worker'
      );
      if (await mockAnswers()) return 'service worker';
      worker.stop();
    } catch {
      // Falls through to the fetch interceptor.
    }
  }
  const network = defineNetwork({
    sources: [
      new InterceptorSource({ interceptors: [new FetchInterceptor()] }),
    ],
    handlers: all,
    onUnhandledFrame: 'bypass',
  });
  await network.enable();
  if (!(await mockAnswers())) {
    throw new Error('The mock API did not start.');
  }
  return 'fetch interceptor';
}
