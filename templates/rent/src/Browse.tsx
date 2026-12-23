import {
  Column,
  Columns,
  Container,
  Hero,
  Link,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import ListingCard, { homeFor } from './ListingCard.tsx';

/** Two rows of four, each a line break between the kind and the city. */
const STATES = [
  [
    { kind: 'Houses', city: 'Dallas, TX' },
    { kind: 'Apartments', city: 'San Antonio, TX' },
    { kind: 'Houses', city: 'Phoenix, AZ' },
    { kind: 'Apartments', city: 'Denver, CO' },
  ],
  [
    { kind: 'Houses', city: 'Houston, TX' },
    { kind: 'Apartments', city: 'San Francisco, CA' },
    { kind: 'Houses', city: 'San Diego, CA' },
    { kind: 'Apartments', city: 'Austin, TX' },
  ],
];

/**
 * Where a state's card falls among the cards of its own kind, so the houses
 * and the apartments each take their homes in turn.
 */
const kindIndex = (state: { kind: string; city: string }) =>
  STATES.flat()
    .filter(other => other.kind === state.kind)
    .indexOf(state);

/** "Dallas houses for rent", from the card's own kind and city. */
const photoAlt = ({ kind, city }: { kind: string; city: string }) =>
  `${city.split(',')[0]} ${kind.toLowerCase()} for rent`;

const REGIONS = [
  {
    name: 'From the West',
    cities: ['Seattle', 'Las Vegas', 'Portland', 'San Jose', 'Mesa'],
  },
  {
    name: 'From the Midwest',
    cities: [
      'Indianapolis',
      'Kansas City',
      'Minneapolis',
      'Albuquerque',
      'Columbus',
    ],
  },
  {
    name: 'From the South',
    cities: ['Charlotte', 'Atlanta', 'Nashville', 'Jacksonville', 'Raleigh'],
  },
  {
    name: 'From the East',
    cities: ['Washington', 'New York', 'Baltimore', 'Brooklyn', 'Boston'],
  },
];

const NEIGHBORHOODS = [
  { name: 'Washington Park Denver, CO', alt: 'Washington park rentals' },
  { name: 'Upper West Side New York', alt: 'Upper West Side NYC rentals' },
  { name: 'Downtown Dallas, TX', alt: 'Downtown Dallas rentals' },
  { name: 'Lincoln Park Chicago, IL', alt: 'Lincoln Park Chicago rentals' },
  {
    name: 'Washington Sq. Philadelphia',
    alt: 'Washington Square West Philadelphia rentals',
  },
];

/**
 * Rentals by state, by region and by neighborhood. Give each link an href once
 * the site has a page for it.
 */
function Browse() {
  return (
    <Hero id="browse" size="medium">
      <Hero.Body>
        <Container>
          <Columns isCentered>
            <Column size="10">
              <div className="rent-group">
                <Title as="h3" textSize="4">
                  Find rentals in all States
                </Title>
                <SubTitle as="h4" textSize="6">
                  Whether you are looking for apartments or single family homes
                  we got &apos;em all.
                </SubTitle>
                {STATES.map((row, index) => (
                  <Columns key={index}>
                    {row.map(state => (
                      <Column key={state.city}>
                        <ListingCard
                          alt={photoAlt(state)}
                          home={homeFor(
                            kindIndex(state),
                            state.kind === 'Houses' ? 'houses' : 'apartments',
                            100
                          )}
                        >
                          <Title as="h2" textSize="6">
                            <Link>
                              {state.kind} for rent in
                              <br />
                              {state.city}
                            </Link>
                          </Title>
                        </ListingCard>
                      </Column>
                    ))}
                  </Columns>
                ))}
              </div>
              <div className="rent-group">
                <Columns>
                  {REGIONS.map(region => (
                    <Column key={region.name}>
                      <Title as="h4" textSize="6" textTransform="uppercase">
                        {region.name}
                      </Title>
                      <ul className="rent-cities">
                        {region.cities.map(city => (
                          <li key={city}>
                            <Link>Rentals in {city}</Link>
                          </li>
                        ))}
                      </ul>
                    </Column>
                  ))}
                </Columns>
              </div>
              <div className="rent-group">
                <Title as="h3" textSize="4">
                  Browse by popular neighborhoods
                </Title>
                <Columns>
                  {NEIGHBORHOODS.map((neighborhood, index) => (
                    <Column key={neighborhood.name}>
                      <ListingCard
                        alt={neighborhood.alt}
                        home={homeFor(index, undefined, 200)}
                      >
                        <Title as="h3" textSize="7">
                          <Link>{neighborhood.name}</Link>
                        </Title>
                      </ListingCard>
                    </Column>
                  ))}
                </Columns>
              </div>
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default Browse;
