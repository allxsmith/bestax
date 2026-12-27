import '@allxsmith/bestax-bulma/bestax.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
import './index.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';
import { Mark } from './composites/Brand.tsx';
import { Lake } from './composites/Lake.tsx';

// Skimstone, an invented AI assistant: its public site, its accounts and
// the web app people chat in.
configureAuth({
  appId: 'skimstone',
  appName: 'Skimstone',
  signedInPath: '/app',
  teamName: 'Halyard Studio',
  demoInvitations: [{ email: 'petra@halyard.example', role: 'member' }],
  // Where the team's only owner makes someone else one.
  teamPath: '/app/settings/team',
  tagline: 'Ask anything. See how it thinks.',
  // The lake beside the sign-in, and Skimstone's pebble as the brand's mark.
  art: <Lake />,
  artFit: 'cover',
  brand: { logo: <Mark size={32} /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
});

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
