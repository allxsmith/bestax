import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// The page a block's or a scene's own project renders: its preview/App.tsx,
// on bestax's stylesheet. A preview/main.tsx of its own takes this one's
// place, for a part that has to start something first.
import '@allxsmith/bestax-bulma/bestax.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
