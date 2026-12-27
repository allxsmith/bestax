import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { SaplingOnAChart } from './scenes/sapling-on-a-chart';
import { createAppRouter } from './App.tsx';

// Oakfurrow, an invented brokerage: its public site and the investing app
// behind a sign-in. A demo, with no real money.
configureAuth({
  appId: 'oakfurrow',
  appName: 'Oakfurrow',
  signedInPath: '/app',
  // One person's account, with no team to leave without an owner.
  personalAccounts: true,
  tagline: 'Shares in invented companies. A demo, with no real money.',
  // The signed-out pages' panel is dark in both color modes. The scene stops
  // above the panel's words, which would sit on its coins, and fades into the
  // sky there. The phone's band has no words, so up to 768px, where the band
  // gives way to the panel, the scene fills it.
  art: (
    <SaplingOnAChart
      palette="night"
      style={{
        height: 'max(100% - 21rem, min(100%, (769px - 100vw) * 999))',
        maskImage: 'linear-gradient(black calc(100% - 4rem), transparent)',
      }}
    />
  ),
  artFit: 'cover',
  brand: { icon: <Icon name="seedling" /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).brokerHandlers,
});

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
