import {
  createBrowserRouter,
  Link,
  Outlet,
  RouterProvider,
} from 'react-router';
import {
  Box,
  Buttons,
  Button,
  Container,
  Content,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { ScrollMemory } from './blocks/scroll-memory';

const SECTIONS = [
  { id: 'plan', title: 'Plan the bed' },
  { id: 'sow', title: 'Sow the seeds' },
  { id: 'water', title: 'Water and wait' },
  { id: 'pick', title: 'Pick the first leaves' },
];

/** The links every page has, at its top and its end. */
function PageLinks({ label }: { label: string }) {
  return (
    <nav aria-label={label}>
      <Buttons>
        <Button as={Link} to="/">
          Home
        </Button>
        <Button as={Link} to="/guide">
          Guide
        </Button>
        <Button as={Link} to="/guide#water">
          Watering
        </Button>
        <Button as={Link} to="/settings">
          Settings
        </Button>
      </Buttons>
    </nav>
  );
}

// The block goes in the layout every page shares, and draws nothing.
function Layout() {
  return (
    <Section>
      <Container>
        <a href="#main">Skip to the page</a>
        <PageLinks label="Pages" />
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
        <PageLinks label="More pages" />
      </Container>
      <ScrollMemory />
    </Section>
  );
}

/** A page of sections, with a plain link to each. */
function Sections({ title }: { title: string }) {
  return (
    <>
      <Title as="h1">{title}</Title>
      <Content>
        <ul>
          {SECTIONS.map(section => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.title}</a>
            </li>
          ))}
        </ul>
      </Content>
      {SECTIONS.map(section => (
        <section key={section.id} id={section.id}>
          <Box mb="5">
            <Title as="h2" size="4">
              {section.title}
            </Title>
            {/* Tall, so each section can reach the top of the window. */}
            <Paragraph style={{ minHeight: '50rem' }}>
              Scroll on, follow a link, then press Back: the page opens where
              you left it.
            </Paragraph>
          </Box>
        </section>
      ))}
      <Paragraph>
        <a href="#water">Back up to watering</a>
      </Paragraph>
    </>
  );
}

/** A page with a list that scrolls on its own. */
function Settings() {
  return (
    <>
      <Title as="h1">Settings</Title>
      <Paragraph style={{ minHeight: '50rem' }}>
        The log below scrolls on its own, and a link can go to one of its lines.
      </Paragraph>
      <Box
        id="log"
        tabIndex={0}
        role="region"
        aria-label="Log"
        style={{ height: '12rem', overflow: 'auto' }}
      >
        {Array.from({ length: 40 }, (_, line) => (
          <Paragraph key={line} id={`line-${line + 1}`}>
            Line {line + 1}
          </Paragraph>
        ))}
      </Box>
      <Paragraph style={{ minHeight: '50rem' }}>
        <a href="#line-30">Go to line 30</a>
      </Paragraph>
      <Paragraph>
        <a href="#top">Back to the top</a>
      </Paragraph>
    </>
  );
}

const router = createBrowserRouter([
  {
    Component: Layout,
    children: [
      { path: '/guide', element: <Sections title="Growing salad" /> },
      { path: '/settings', Component: Settings },
      { path: '*', element: <Sections title="A small garden" /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
