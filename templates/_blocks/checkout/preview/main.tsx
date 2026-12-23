import '@allxsmith/bestax-bulma/bestax.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { cart, fillCart, inbox } from './shop.ts';

// The inbox answers the page viewer before the viewer first asks.
inbox.start();
if (cart.getState().lines.length === 0) fillCart();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ pages: [{ path: '/', title: 'Checkout' }] })
);
