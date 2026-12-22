import '@allxsmith/bestax-bulma/bestax.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';
import { PRODUCT } from './content.ts';

// Keyfold, an invented account kit, showing every page it has. The kit's
// own pages greet visitors by its name, with the kit's key-shield mascot
// beside them.
configureAuth({
  appId: 'keyfold',
  appName: PRODUCT.name,
  signedInPath: '/app',
  tagline: PRODUCT.tagline,
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
