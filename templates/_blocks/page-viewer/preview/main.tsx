import '@allxsmith/bestax-bulma/bestax.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PAGES } from './pages.ts';

// The page viewer over a stand-in site with no router, as it sits on a
// ported template. At #card it opens at once, for the gallery's picture.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({
    pages: PAGES,
    defaultOpen: window.location.hash === '#card',
  })
);
