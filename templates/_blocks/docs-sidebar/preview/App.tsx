import { createMemoryRouter, Link, useLocation } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Box,
  Column,
  Columns,
  Container,
  Content,
  Section,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  DocsSidebar,
  pagesAround,
  trailTo,
  type DocSection,
} from './blocks/docs-sidebar';

// The block on its own: the docs of an invented tide-reading library, whose
// every page here only says where it sits.
const SECTIONS: DocSection[] = [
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
  {
    label: 'Reference',
    items: [{ to: '/api', label: 'API' }],
  },
];

function Page() {
  const { pathname } = useLocation();
  const trail = trailTo(SECTIONS, pathname);
  const { previous, next } = pagesAround(SECTIONS, pathname);
  return (
    <Section>
      <Container>
        <Columns gap="6">
          <Column sizeTablet="one-third" sizeDesktop="one-quarter">
            <nav aria-label="Docs">
              <Box bgColor="scheme-main-bis" shadow="shadowless" p="4">
                <DocsSidebar sections={SECTIONS} onMuted />
              </Box>
            </nav>
          </Column>
          <Column>
            <Title as="h1">{trail.at(-1)}</Title>
            <SubTitle as="p" textSize="5">
              {trail.slice(0, -1).join(', ')}
            </SubTitle>
            <Content>
              <p>
                Before it:{' '}
                {previous ? (
                  <Link to={previous.to}>{previous.label}</Link>
                ) : (
                  'nothing, it comes first'
                )}
                .
              </p>
              <p>
                After it:{' '}
                {next ? (
                  <Link to={next.to}>{next.label}</Link>
                ) : (
                  'nothing, it comes last'
                )}
                .
              </p>
            </Content>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }], {
  initialEntries: ['/forecasts/tides'],
});

export default function App() {
  return <RouterProvider router={router} />;
}
