import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { Weathervane } from './scenes/weathervane';
import { createAppRouter } from './App.tsx';

// Vanecrest, an invented prediction market. A demo: the balance is play
// money, and nothing on it is about a real place, person or event.
configureAuth({
  appId: 'vanecrest',
  appName: 'Vanecrest',
  signedInPath: '/portfolio',
  // One person's account, with no team to leave without an owner.
  personalAccounts: true,
  tagline: 'Every question has a price. A demo, with no real money.',
  // The signed-out pages' panel is dark in both color modes. The scene stops
  // above the panel's words, which its pole would run through, and fades into
  // the panel there. The phone's band has no words, so up to 768px the scene
  // fills it.
  art: (
    <Weathervane
      palette="night"
      style={{
        height: 'max(100% - 15rem, min(100%, (769px - 100vw) * 999))',
        maskImage: 'linear-gradient(black calc(100% - 4rem), transparent)',
      }}
    />
  ),
  artFit: 'cover',
  brand: { icon: <Icon name="wind" /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).marketHandlers,
});

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
