import {
  Button,
  Container,
  Hero,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import Picture from './composites/Picture.tsx';
import { HomeStreet } from './scenes/home-street';

/** The call to action for landlords, over a street of homes at dusk. */
function Landlords() {
  return (
    <Hero id="landlords" size="medium" color="light" className="rent-landlords">
      <Hero.Body>
        <Container textAlign="centered">
          <SubTitle as="h2">For landlords &amp; property managers</SubTitle>
          <Title>Want to Decrease Time on Market?</Title>
          <Paragraph className="rent-more">
            <Button
              as="a"
              href="https://github.com/aldi/awesome-bulma-templates"
              size="medium"
              color="primary"
              className="rent-lift"
            >
              Learn more
            </Button>
          </Paragraph>
          {/* The hero's street, another seed of it, at dusk, at the size of
                the original's picture. */}
          <Picture maxWidth={660}>
            <HomeStreet palette="dusk" seed={2} label="Find rentals" />
          </Picture>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default Landlords;
