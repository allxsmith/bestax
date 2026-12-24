import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { OpsSky } from './scenes/ops-sky';
import { createAppRouter } from './App.tsx';

// Mossgate, an invented SaaS, and the admin its team runs it from.
configureAuth({
  appId: 'mossgate-admin',
  appName: 'Mossgate',
  signedInPath: '/app',
  tagline: 'Every workspace, invoice and signup, live.',
  // The ops sky under the whole of the sign-in's night panel, behind the
  // brand and the pitch, and Mossgate's seedling on the brand's tile.
  art: <OpsSky />,
  artFit: 'cover',
  brand: { icon: <Icon name="seedling" /> },
  // Where the team's only owner makes someone else an owner, before
  // deleting their account.
  teamPath: '/app/settings/team',
  securityPath: '/app/account/security',
  demoInvitations: [{ email: 'felix.hartmann@example.com', role: 'member' }],
});

const router = await startApp(createAppRouter, {
  mockHandlers: async () => (await import('./mocks/handlers.ts')).adminHandlers,
});

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
