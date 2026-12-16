import '@allxsmith/bestax-bulma/bestax.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PAGES } from './pages.ts';

// The page viewer over a stand-in site with no router, as it sits on a
// ported template. It opens at once, which is the picture the gallery's
// Blocks page shows, unless the address says ?closed.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({
    pages: PAGES,
    defaultOpen: !new URLSearchParams(window.location.search).has('closed'),
  })
);
