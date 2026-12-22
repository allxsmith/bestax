import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  Control,
  Field,
  Hero,
  InputBase,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import SiteNavbar from './SiteNavbar.tsx';
import { HomeStreet } from './scenes/home-street';

/** The first screen: the navbar, the search box and the house. */
function SearchHero() {
  return (
    <Hero size="fullheight" color="light">
      <Hero.Head>
        <SiteNavbar />
      </Hero.Head>
      <Hero.Body className="p-b-30">
        <Container>
          <SubTitle as="h2" textAlign="centered">
            Search hundreds of thousands of apartments, condos and houses for
            rent.
          </SubTitle>
          <Title textSize="2" textAlign="centered">
            Find A Place You’ll Love.
          </Title>
          <Columns isCentered>
            <Column size="7">
              {/* The original's form reloads the page when Enter is pressed
                  in the box. It stays on the page instead; run the search
                  from here. */}
              <form onSubmit={event => event.preventDefault()}>
                <Field hasAddons className="has-shadow-field">
                  <Control
                    hasIconsLeft
                    isExpanded
                    iconLeft={{ name: 'magnifying-glass', size: 'small' }}
                  >
                    <InputBase
                      type="text"
                      id="mainSearch"
                      aria-label="Find rentals in"
                      placeholder="Find rentals in..."
                      size="large"
                    />
                  </Control>
                  <Control>
                    <Button
                      type="submit"
                      size="large"
                      color="primary"
                      textWeight="semibold"
                    >
                      Go!
                    </Button>
                  </Control>
                </Field>
              </form>
            </Column>
          </Columns>
          {/* A street of homes, drawn by the scene library at the size of
              the original's picture. Its sky fills the box, so the box rounds
              its corners, as the other pictures' boxes do. */}
          <Block
            className="m-t-50"
            mx="auto"
            radius="large"
            overflow="hidden"
            style={{ maxWidth: 561 }}
          >
            <HomeStreet label="Find rentals" />
          </Block>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default SearchHero;
