import {
  Column,
  Columns,
  Container,
  Hero,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import Picture from './composites/Picture.tsx';
import { HomeFront } from './scenes/home-front';

/** "All marketplaces", beside a home for rent. */
function Marketplaces() {
  return (
    <Hero>
      <Hero.Body>
        <Container>
          <Columns isCentered>
            <Column size="7">
              <Columns>
                <Column>
                  <Title className="rent-marketplaces">All marketplaces</Title>
                  <SubTitle as="h2">
                    Bulma Rent provides you insights into all marketplaces.
                  </SubTitle>
                </Column>
                <Column textAlign="centered">
                  {/* A row of townhouses, drawn by the scene library at the
                      size of the original's picture. */}
                  <Picture maxWidth={200}>
                    <HomeFront kind="townhouse" label="Rental marketplaces" />
                  </Picture>
                </Column>
              </Columns>
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default Marketplaces;
