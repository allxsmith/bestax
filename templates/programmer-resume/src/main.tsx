import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@allxsmith/bestax-bulma/bestax.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
// Instrument Sans for reading. Martian Mono, which can stretch, for the rest.
import '@fontsource-variable/instrument-sans/index.css';
import '@fontsource-variable/martian-mono/wdth.css';
import './index.css';
import { router } from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} useTransitions={false} />
  </StrictMode>
);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
