import { useState } from 'react';
import { Block, Container, Hero, Theme } from '@allxsmith/bestax-bulma';
import {
  initialColorMode,
  saveColorMode,
  type ColorMode,
} from './colorMode.ts';
import EventIntro from './EventIntro.tsx';
import ParticipationForm from './ParticipationForm.tsx';
import SiteFooter from './SiteFooter.tsx';
import ThemeToggle from './ThemeToggle.tsx';
import { GalaLights } from './scenes/gala-lights';

function App() {
  const [mode, setMode] = useState<ColorMode>(initialColorMode);

  const changeMode = (next: ColorMode) => {
    setMode(next);
    saveColorMode(next);
  };

  return (
    <Theme isRoot colorMode={mode}>
      <Hero size="fullheight" color="dark">
        {/* The drifting gold lights behind the page, a scene that draws no
            field of its own, so it takes the palette of the scheme on screen.
            It is decoration, so screen readers pass over it. */}
        <Block overlay mb="0" aria-hidden>
          <GalaLights
            fit="cover"
            palette={mode === 'dark' ? 'night' : 'sunlit'}
          />
        </Block>
        <ThemeToggle mode={mode} onChange={changeMode} />
        <Hero.Body>
          <Container as="main" textAlign="centered">
            <EventIntro mode={mode} />
            <ParticipationForm />
          </Container>
        </Hero.Body>
        <SiteFooter />
      </Hero>
    </Theme>
  );
}

export default App;
