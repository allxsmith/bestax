import {
  createMemoryRouter,
  Link as RouterLink,
  useLocation,
} from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Column,
  Columns,
  Container,
  Flex,
  Link,
  Paragraph,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  Marked,
  SearchButton,
  SiteSearch,
  searchEntries,
  type SearchEntry,
} from './blocks/site-search';

// The block on its own: a search over the docs of an invented tide-reading
// library. The results under the button are the same search on a page.
const ENTRIES: SearchEntry[] = [
  {
    to: '/forecasts/tides',
    title: 'Tide tables',
    group: 'Guides',
    text: 'Read a station’s highs and lows for a day or a year.',
    body: 'Ask a station for its highs and lows, and it answers in the harbor’s own time, summer time included, so a table never needs converting.',
    icon: 'water',
    hint: 'Forecasts',
  },
  {
    to: '/forecasts/surge',
    title: 'Storm surge',
    group: 'Guides',
    text: 'Add the weather to the tide.',
    keywords: ['flood', 'warning'],
    icon: 'wind',
    hint: 'Forecasts',
  },
  {
    to: '/api/station',
    title: 'tides.station()',
    group: 'API',
    text: 'Finds a station by name or by where it is.',
    icon: 'code',
  },
  {
    to: '/api/table',
    title: 'station.table()',
    group: 'API',
    text: 'The highs and lows between two dates.',
    icon: 'code',
  },
];

function Page() {
  const { pathname } = useLocation();
  return (
    <SiteSearch
      entries={ENTRIES}
      label="Search the docs"
      suggested={['/forecasts/tides', '/api/station']}
      tries={['table', 'surge']}
      help={
        <Link as={RouterLink} to="/forum">
          Ask in the forum
        </Link>
      }
    >
      <Section>
        <Container>
          <Columns isCentered>
            <Column sizeTablet="8">
              <Flex justifyContent="space-between" alignItems="center" mb="5">
                <Title as="h1" textSize="4" mb="0">
                  Site search
                </Title>
                <SearchButton compact label="Search the docs" />
              </Flex>
              <SearchButton size="medium" isFullwidth label="Search the docs" />
              <Paragraph my="5" role="status">
                You are at {pathname}
              </Paragraph>
              <SubTitle as="h2" textSize="5">
                Results for “station” on a page
              </SubTitle>
              {searchEntries(ENTRIES, 'station').map(({ entry, text }) => (
                <Paragraph key={entry.to} mb="3">
                  <strong>
                    <Marked text={entry.title} query="station" />
                  </strong>
                  <br />
                  <Marked text={text ?? ''} query="station" />
                </Paragraph>
              ))}
            </Column>
          </Columns>
        </Container>
      </Section>
    </SiteSearch>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }]);

export default function App() {
  return <RouterProvider router={router} />;
}
