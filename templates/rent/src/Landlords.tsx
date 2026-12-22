import {
  Block,
  Button,
  Container,
  Hero,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { HomeStreet } from './scenes/home-street';

/** The call to action for landlords, over a street of homes at dusk. */
function Landlords() {
  return (
    <Hero size="medium" color="light">
      <Hero.Body className="p-b-30">
        <Container textAlign="centered">
          <SubTitle as="h2">For landlords &amp; property managers</SubTitle>
          <Title>Want to Decrease Time on Market?</Title>
          <p className="m-t-30">
            <Button
              as="a"
              href="https://github.com/aldi/awesome-bulma-templates"
              size="medium"
              color="primary"
              className="is-shadowy"
            >
              Learn more
            </Button>
          </p>
          <div className="m-t-60">
            {/* The hero's street, another seed of it, at dusk, at the size of
                the original's picture. */}
            <Block
              className="m-t-50"
              mx="auto"
              radius="large"
              overflow="hidden"
              style={{ maxWidth: 660 }}
            >
              <HomeStreet palette="dusk" seed={2} label="Find rentals" />
            </Block>
          </div>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default Landlords;
