import '@allxsmith/bestax-bulma/bestax.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
// Fredoka, for the headings and the brand. index.css puts it on .title.
import '@fontsource-variable/fredoka';
import './index.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App';
import { BoardMark } from './composites/Brand';
import { HeroArt } from './composites/HeroArt';
import { LEAGUE } from './data/league';

// The league's admin signs in through the auth kit, which lands them on the
// score entry. The art beside the sign-in pages is the home page's.
configureAuth({
  appId: 'clovermead-cornhole',
  appName: LEAGUE.name,
  signedInPath: '/admin',
  tagline: 'Score entry for league nights, frame by frame.',
  art: <HeroArt />,
  artFit: 'cover',
  brand: { logo: <BoardMark /> },
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
