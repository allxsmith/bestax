import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@allxsmith/bestax-bulma/bestax.css';
// Overpass for everything but what a tool prints, which takes JetBrains Mono.
import '@fontsource-variable/overpass';
import '@fontsource-variable/jetbrains-mono';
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
