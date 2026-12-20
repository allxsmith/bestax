// The viewer's own root: a node at the end of <body>, outside the app's
// tree, so it needs nothing from the app but its stylesheet.
import '@fortawesome/fontawesome-free/css/all.min.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PageViewer, type PageViewerProps } from './PageViewer.tsx';

export function mountPageViewer(props: PageViewerProps) {
  const host = document.createElement('div');
  host.dataset.pageViewerRoot = '';
  document.body.append(host);
  createRoot(host).render(
    <StrictMode>
      <PageViewer {...props} />
    </StrictMode>
  );
}
