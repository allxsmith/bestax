import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { DataRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { RequestHandler } from 'msw';
// The icons the kit's pages show, by name, through bestax's Icon.
import '@fortawesome/fontawesome-free/css/all.min.css';

export interface StartOptions {
  // The template's own mock handlers, for its data. Loaded with the mock, so
  // they stay out of the app's bundle too.
  mockHandlers?: () => Promise<RequestHandler[]>;
  root?: HTMLElement;
  // React Router's own option. By default it draws what it loads in a React
  // transition, which any other update can overtake, so a page that says a
  // change went through can say so before the change shows. With false, what's
  // loaded is drawn in its turn.
  useTransitions?: boolean;
}

// Starts the app: the mock API first, then the router, then React.
//
// The order matters. createBrowserRouter runs the first navigation's
// middleware and loaders straight away, and they call the API, so the
// router is made only once the mock answers. The mock loads as a chunk of
// its own, so the app's bundle doesn't carry it, and setting VITE_API_MOCK
// to "off" (in .env, say) leaves it out of the build entirely, for an app
// whose /api is a real server.
export async function startApp(
  createRouter: () => DataRouter,
  {
    mockHandlers,
    root = document.getElementById('root')!,
    useTransitions,
  }: StartOptions = {}
) {
  if (import.meta.env.VITE_API_MOCK !== 'off') {
    const { startMockApi } = await import('./mocks/browser.ts');
    await startMockApi(await mockHandlers?.());
  }
  const router = createRouter();
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} useTransitions={useTransitions} />
    </StrictMode>
  );
  return router;
}
