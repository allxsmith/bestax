import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Bestax's stylesheet loads before the app's own CSS, so a named class in
// src/index.css wins over a Bulma rule of the same weight. bulma-social's
// brand colors are modifiers on Bulma's `.button`, so they load after it,
// one file for each brand the page shows.
import '@allxsmith/bestax-bulma/bestax.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'bulma-social/css/single/facebook/facebook.min.css';
import 'bulma-social/css/single/foursquare/foursquare.min.css';
import 'bulma-social/css/single/twitter/twitter.min.css';
import 'bulma-social/css/single/linkedin/linkedin.min.css';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer => viewer.showPageViewer());
