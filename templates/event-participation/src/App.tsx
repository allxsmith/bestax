import { Block, Container, Hero, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import EventIntro from './EventIntro.tsx';
import ParticipationForm from './ParticipationForm.tsx';
import SiteFooter from './SiteFooter.tsx';
import ThemeToggle from './ThemeToggle.tsx';
import { GalaLights } from './scenes/gala-lights';

function App() {
  // The visitor's choice, or the system's scheme until they make one, and the
  // scheme that leaves on screen. Theme keeps `data-theme` on <html> in step.
  const { mode, scheme } = useColorMode();
  const palette = scheme === 'dark' ? 'night' : 'sunlit';

  return (
    <Theme isRoot colorMode={mode}>
      <Hero size="fullheight" relative className="event-page">
        {/* The drifting gold lights behind the page, a scene that draws no
            field of its own, so it takes the palette of the scheme on screen.
            It is decoration, so screen readers pass over it. */}
        <Block overlay mb="0" aria-hidden>
          <GalaLights fit="cover" palette={palette} />
        </Block>
        <ThemeToggle />
        <Hero.Body>
          <Container as="main" textAlign="centered">
            <EventIntro palette={palette} />
            <ParticipationForm />
          </Container>
        </Hero.Body>
        <SiteFooter />
      </Hero>
    </Theme>
  );
}

export default App;
