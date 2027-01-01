import { useSyncExternalStore } from 'react';
import {
  Container,
  Content,
  Hero,
  Navbar,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { PAGES } from './pages.ts';

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

// Fernhill, an invented design studio, as a few plain pages to open from
// the viewer.
const COPY: Record<string, string> = {
  '/': 'A small studio for brands that would rather be remembered than seen everywhere.',
  '/#/work':
    'Identities, packaging and websites for bakeries, bike shops and one very patient orchestra.',
  '/#/studio':
    'Four people in a converted print shop, with a press we still use on Fridays.',
  '/#/contact':
    'Write to hello@fernhill.example, and we answer within two working days.',
};

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const path = hash.startsWith('#/') ? `/${hash}` : '/';
  const page = PAGES.find(entry => entry.path === path) ?? PAGES[0];
  return (
    <>
      <Navbar>
        <Navbar.Brand>
          <Navbar.Item href={import.meta.env.BASE_URL}>
            <strong>Fernhill</strong>
          </Navbar.Item>
        </Navbar.Brand>
      </Navbar>
      <Hero color="primary" size="medium">
        <Hero.Body>
          <Container>
            <Title as="h1">{page.title}</Title>
            <SubTitle as="p">{COPY[page.path]}</SubTitle>
          </Container>
        </Hero.Body>
      </Hero>
      <Section>
        <Container>
          <Content>
            <p>
              The button on the right edge opens the page viewer. It lists every
              page here and opens any of them, and on a template with accounts
              it shows the demo accounts and the messages the template would
              have sent.
            </p>
          </Content>
        </Container>
      </Section>
    </>
  );
}
