import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource-variable/literata';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { ReadingNook } from './scenes/reading-nook';
import { createAppRouter } from './App.tsx';
import { CLUB } from './content.ts';

// Halfleaf, an invented book club. The auth kit's own pages greet members
// by its name, with a scene under the whole of their night panel and the
// club's open book on the brand's tile.
configureAuth({
  appId: 'halfleaf',
  appName: CLUB.full,
  signedInPath: '/',
  tagline: 'Sign in to vote, RSVP and read the members’ notes.',
  art: <ReadingNook palette="night" />,
  artFit: 'cover',
  brand: { icon: <Icon name="book-open" /> },
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
