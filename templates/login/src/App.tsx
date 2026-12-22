import {
  Block,
  Column,
  Columns,
  Container,
  Hero,
} from '@allxsmith/bestax-bulma';
import AccountLinks from './AccountLinks.tsx';
import LoginForm from './LoginForm.tsx';
import SiteFooter from './SiteFooter.tsx';
import { Lighthouse } from './scenes/lighthouse';

function App() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {/* The page's picture, fixed behind it as the original's background
          photo was, and as still: nothing moves behind the sign-in form. It is
          decoration, so screen readers pass over it. */}
      <Block overlay pos="fixed" mb="0" aria-hidden>
        <Lighthouse fit="cover" palette="dusk" still />
      </Block>
      <Hero id="main-content" as="main" size="fullheight">
        <Hero.Body>
          <Container>
            <Columns isCentered>
              <Column
                sizeMobile="12"
                sizeTablet="8"
                sizeDesktop="8"
                sizeWidescreen="4"
              >
                <LoginForm />
                <AccountLinks />
              </Column>
            </Columns>
          </Container>
        </Hero.Body>
        <SiteFooter />
      </Hero>
    </>
  );
}

export default App;
