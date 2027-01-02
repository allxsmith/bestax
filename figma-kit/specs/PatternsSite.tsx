import { createMemoryRouter, Link, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Content,
  Field,
  Flex,
  Icon,
  Input,
  Link as TextLink,
  Navbar,
  Paragraph,
  Section,
  Strong,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { SiteNavbar } from '../../templates/_blocks/site-navbar/src';
import {
  DocsSidebar,
  type DocSection,
} from '../../templates/_blocks/docs-sidebar/src';
import { ErrorPage } from '../../templates/_blocks/error-page/src';
import SiteFooter from '../../templates/_blocks/site-footer/preview/App';
import SiteSearch from '../../templates/_blocks/site-search/preview/App';
import ColorScheme from '../../templates/_blocks/color-scheme/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
/** A page of a site, at its address. */
const at = (path: string, Component: RouteObject['Component']) => () => (
  <RouterProvider
    router={createMemoryRouter([{ path: '*', Component }], {
      initialEntries: [path],
    })}
  />
);
const Shop = () => (
  <>
    <SiteNavbar
      contained
      brand={
        <Flex alignItems="center" gap="2">
          <Icon name="leaf" textColor="primary" />
          <Strong textSize="5">Fernhill Books</Strong>
        </Flex>
      }
      links={[
        { label: 'Shop', to: '/' },
        { label: 'Events', to: '/events', within: '/events/*' },
        { label: 'About', to: '/about' },
        { label: 'Contact', to: '/#contact' },
      ]}
      actions={
        <Button as={Link} to="/events" color="primary">
          <Icon name="ticket" />
          <span>Book a seat</span>
        </Button>
      }
    />
    <Section>
      <Container>
        <Title as="h1" textSize="3">
          New, used and rare books
        </Title>
        <SubTitle as="p" textSize="5">
          Three floors of shelves, a reading room upstairs and an event most
          weeks.
        </SubTitle>
      </Container>
    </Section>
  </>
);
const DOCS: DocSection[] = [
  {
    label: 'Get started',
    items: [
      { to: '/', label: 'Introduction' },
      { to: '/install', label: 'Install' },
    ],
  },
  {
    label: 'Concepts',
    items: [
      { to: '/stations', label: 'Stations' },
      {
        label: 'Forecasts',
        pages: [
          { to: '/forecasts/tides', label: 'Tide tables' },
          {
            to: '/forecasts/surge',
            label: 'Storm surge',
            tag: <Tag color="success">New</Tag>,
          },
        ],
      },
      { to: '/units', label: 'Units and datums' },
    ],
  },
  { label: 'Reference', items: [{ to: '/api', label: 'API' }] },
];
const Docs = () => (
  <Section>
    <Container>
      <Columns gap="6">
        <Column sizeTablet="one-third" sizeDesktop="one-quarter">
          <nav aria-label="Docs">
            <Box bgColor="scheme-main-bis" shadow="shadowless" p="4">
              <DocsSidebar sections={DOCS} onMuted />
            </Box>
          </nav>
        </Column>
        <Column>
          <Title as="h1">Tide tables</Title>
          <SubTitle as="p" textSize="5">
            Read a station’s highs and lows for a day, a week or a year.
          </SubTitle>
          <Content>
            <p>
              A tide table lists the high and low waters at one station. Each
              row has a time, a height and whether the water is coming in or
              going out. Times are in the harbor’s own time zone, summer time
              included, so you never convert them.
            </p>
            <h2>Pick a station</h2>
            <p>
              Search by name, or ask for the nearest one to a place on the map.
              Stations that stopped measuring stay in the list with their last
              year of data.
            </p>
            <h2>Read the heights</h2>
            <ul>
              <li>
                Heights are measured from chart datum, the level the sea rarely
                falls below.
              </li>
              <li>Negative heights mean less water than the chart shows.</li>
              <li>
                Wind and pressure can add to a height. See storm surge for those
                days.
              </li>
            </ul>
            <p>
              Next: <Link to="/forecasts/surge">Storm surge</Link>
            </p>
          </Content>
        </Column>
      </Columns>
    </Container>
  </Section>
);
const bar = (
  <Navbar aria-label="Site">
    <Container>
      <Navbar.Brand>
        <Navbar.Item>
          <Strong>Driftwire</Strong>
        </Navbar.Item>
      </Navbar.Brand>
    </Container>
  </Navbar>
);
const Lost = () => (
  <ErrorPage
    header={bar}
    scene={
      <img
        src="/img/scenes/probe-adrift.jpg"
        alt="A probe adrift among the stars"
        style={{ objectFit: 'cover' }}
      />
    }
    code="Error 404"
    icon="compass"
    color="primary"
    title="This page drifted out of range"
    text="The link might be broken, or the page has moved. Search for it, or head somewhere we know is there."
    actions={
      <>
        <Button color="primary" size="medium">
          <Icon name="house" />
          <span>Go to the dashboard</span>
        </Button>
        <Button size="medium">
          <Icon name="arrow-left" />
          <span>Go back</span>
        </Button>
      </>
    }
    foot={
      <>
        Followed a link on our site? <TextLink>Tell us it’s broken</TextLink>.
      </>
    }
  >
    <Field hasAddons>
      <Field.Control isExpanded iconLeftName="magnifying-glass">
        <Input
          aria-label="Search"
          placeholder="Search the docs and your workspace"
        />
      </Field.Control>
      <Field.Control>
        <Button>Search</Button>
      </Field.Control>
    </Field>
  </ErrorPage>
);
const Offline = () => (
  <ErrorPage
    reversed
    header={bar}
    scene={
      <img
        src="/img/scenes/probe-offline.jpg"
        alt="A probe calling out over a quiet world"
        style={{ objectFit: 'cover' }}
      />
    }
    code="No connection"
    icon="wifi"
    title="You’re offline"
    text="We’ll pick up where you left off as soon as you’re back."
    actions={
      <Button color="primary" size="medium">
        <Icon name="rotate-right" />
        <span>Try now</span>
      </Button>
    }
  >
    <Box>Three pages are saved on this device.</Box>
  </ErrorPage>
);
// The blocks as a site uses them. Where a block's own demo already reads like a site, the screen is that demo.
export default kit({
  name: 'PatternsSite',
  group: 'Patterns',
  page: 'Site navigation',
  sets: [],
  screens: [
    screen('Site navbar', at('/', Shop)),
    screen('Site footer', () => <SiteFooter />, {
      act: say({
        'An invented bookshop on': 'A bookshop on',
        ' An invented shop, made for a bestax template.': '',
      }),
    }),
    screen('Site search', () => <SiteSearch />, {
      act: say({
        'Site search': 'Tidebook docs',
        'You are at /': 'Guides, examples and every call in the API.',
        'Results for “station” on a page': 'Results for “station”',
      }),
    }),
    screen('Docs sidebar', at('/forecasts/tides', Docs)),
    screen('Color scheme', () => <ColorScheme />, {
      act: say({
        'Color scheme': 'Appearance',
        'You picked system, so the page is light.|You picked system, so the page is dark.':
          'System follows the setting of your device.',
      }),
    }),
    screen('Error page', () => <Lost />, { height: 900 }),
    screen('Error page, offline', () => <Offline />, { height: 900 }),
  ],
});
