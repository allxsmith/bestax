// The stylesheets load here and the app after them, in a file of its own. A
// build splits the app into parts, each with its CSS, and this keeps Bulma's
// ahead of every one of them, so a block's rule wins over Bulma's.
import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './index.css';

const { router } = await import('./start.tsx');

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
