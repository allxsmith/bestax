import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@allxsmith/bestax-bulma/bestax.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
// Atkinson Hyperlegible draws l, I, 1, O and 0 so nobody mixes them up, and
// its Mono is for the passwords.
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource-variable/atkinson-hyperlegible-mono';
import './index.css';
import { router } from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
