import {
  Block,
  Column,
  Columns,
  Container,
  Hero,
  Reveal,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import NotifyForm from './NotifyForm.tsx';
import SiteFooter from './SiteFooter.tsx';
import SocialLinks from './SocialLinks.tsx';
import { BuildingSite } from './scenes/building-site';

function App() {
  return (
    <>
      {/* The page's picture, fixed behind it as the original's background
          photo was, and as still: nothing moves behind the signup form. It is
          decoration, so screen readers pass over it. */}
      <Block overlay pos="fixed" mb="0" aria-hidden>
        <BuildingSite fit="cover" still />
      </Block>
      <Hero as="main" size="fullheight" relative>
        <Hero.Body>
          <Container textAlign="centered">
            <Columns isCentered>
              <Column sizeTablet="10" sizeDesktop="10" sizeWidescreen="8">
                {/* The page comes in piece by piece, as the original's does.
                    One Reveal holds them all, so they start together when the
                    page opens, wherever each one sits on the screen. */}
                <Reveal
                  cascade
                  delay={300}
                  cascadeInterval={430}
                  duration={1000}
                >
                  <Title textWeight="bold" className="soon-title">
                    COMING SOON.
                  </Title>
                  <Block>
                    <SocialLinks />
                  </Block>
                  <SubTitle
                    as="p"
                    size="5"
                    textWeight="light"
                    pt="2"
                    mx="auto"
                    mb="6"
                    className="soon-intro"
                  >
                    Our website is under construction, but we are ready to go!
                    Want to know more about us, tell us about your project or
                    just to say hello? Contact us on social media and we will
                    get back as soon as possible.
                  </SubTitle>
                  <Block>
                    <NotifyForm />
                  </Block>
                </Reveal>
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
