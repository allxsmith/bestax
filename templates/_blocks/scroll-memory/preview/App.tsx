import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  createBrowserRouter,
  Link,
  Outlet,
  RouterProvider,
  type RouteObject,
} from 'react-router';
import {
  Box,
  Buttons,
  Button,
  ConfigProvider,
  Container,
  Content,
  Paragraph,
  ScrollArea,
  Section,
  Stack,
  Title,
} from '@allxsmith/bestax-bulma';
import { ScrollMemory, useScrollPlace } from './blocks/scroll-memory';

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
        <Button as={Link} to="/notes/soil">
          Soil notes
        </Button>
        <Button as={Link} to="/notes/seeds">
          Seed notes
        </Button>
        <Button as={Link} to="/notes/soil#spring">
          Spring jobs
        </Button>
        <Button as={Link} to="/chat">
          Chat
        </Button>
      </Buttons>
    </nav>
  );
}

// The block goes in the layout every page shares, and draws nothing.
function Layout() {
  return (
    <Section>
      <ScrollMemory />
      <Container>
        <a href="#main">Skip to the page</a>
        <PageLinks label="Pages" />
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
        <PageLinks label="More pages" />
      </Container>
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

const SCROLLS = { height: '20rem', overflowY: 'auto' } as const;

// Two pages in one element that scrolls and stays as they change, as an app's
// frame does.
function Notes() {
  const place = useScrollPlace();
  return (
    <Stack ref={place} id="notes" style={SCROLLS}>
      <Outlet />
    </Stack>
  );
}

function Note({ title }: { title: string }) {
  return (
    <>
      <Title as="h1">{title}</Title>
      <Paragraph>
        <a href="#spring">Go to spring</a>
      </Paragraph>
      <Paragraph style={{ minHeight: '50rem' }}>
        This page scrolls in its box, and Back returns to its place too.
      </Paragraph>
      <Title as="h2" size="4" id="spring">
        Spring
      </Title>
      <Paragraph style={{ minHeight: '50rem' }}>Dig it over once.</Paragraph>
    </>
  );
}

// Kept until the page is loaded again, as an app keeps what it has fetched.
let fetched = false;

/** A page that is short until its content comes, the first time it opens. */
function Feed() {
  const place = useScrollPlace();
  const [ready, setReady] = useState(fetched);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => {
      fetched = true;
      setReady(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [ready]);
  return (
    <Stack ref={place} id="feed" style={SCROLLS}>
      <Title as="h1">Feed</Title>
      <Paragraph style={{ minHeight: '25rem' }}>Today</Paragraph>
      {ready && (
        <Paragraph id="earlier" style={{ minHeight: '80rem' }}>
          Earlier
        </Paragraph>
      )}
    </Stack>
  );
}

/**
 * A thread that goes to its end as it opens and scrolls in a ScrollArea of its
 * own, as ChatThread does.
 */
function Thread() {
  const thread = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    thread.current?.scrollTo(0, thread.current.scrollHeight);
  }, []);
  return (
    <ScrollArea ref={thread} id="thread" height="20rem" aria-label="Chat">
      <Stack>
        <Paragraph style={{ minHeight: '80rem' }}>When do I sow?</Paragraph>
        <Paragraph>Now is fine.</Paragraph>
      </Stack>
    </ScrollArea>
  );
}

function Chat() {
  const place = useScrollPlace();
  return (
    <>
      <Title as="h1">Chat</Title>
      <div ref={place}>
        <Thread />
      </div>
    </>
  );
}

const routes: RouteObject[] = [
  {
    Component: Layout,
    children: [
      { path: '/guide', element: <Sections title="Growing salad" /> },
      { path: '/settings', Component: Settings },
      {
        path: '/notes',
        Component: Notes,
        children: [
          { path: 'soil', element: <Note title="Soil" /> },
          { path: 'seeds', element: <Note title="Seeds" /> },
        ],
      },
      { path: '/feed', Component: Feed },
      { path: '/chat', Component: Chat },
      { path: '*', element: <Sections title="A small garden" /> },
    ],
  },
];

const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});

// At ?prefix, the whole page under a class prefix, as an app on a prefixed
// Bulma build has it. The style is what that build would give the thread.
const PREFIX = new URLSearchParams(window.location.search).has('prefix');

export default function App() {
  return PREFIX ? (
    <ConfigProvider classPrefix="acme-">
      <style>
        {'.acme-scroll-area-viewport { height: 20rem; overflow-y: auto; }'}
      </style>
      <RouterProvider router={router} />
    </ConfigProvider>
  ) : (
    <RouterProvider router={router} />
  );
}
