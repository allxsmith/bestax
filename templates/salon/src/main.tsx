import '@allxsmith/bestax-bulma/bestax.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
// Marcellus, for the headings and the brand. index.css puts it on .title.
import '@fontsource/marcellus';
import './index.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App';
import { FernMark } from './composites/Brand';
import { SignInArt } from './composites/SignInArt';
import { SALON } from './data/salon';

// Clients and the front desk sign in through the same pages, which send
// each on to where they belong: /welcome tells the two apart.
configureAuth({
  appId: 'ribbonfern',
  appName: SALON.name,
  signedInPath: '/welcome',
  personalAccounts: true,
  securityPath: '/account/security',
  tagline: 'Your visits, your notes and a quiet hour, in one place.',
  art: <SignInArt />,
  artFit: 'cover',
  brand: { logo: <FernMark /> },
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
