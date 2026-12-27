import { useEffect } from 'react';
import {
  Link as RouterLink,
  Outlet,
  useMatches,
  useNavigate,
} from 'react-router';
import {
  Avatar,
  Button,
  Container,
  Flex,
  Footer,
  Link,
  Paragraph,
  Theme,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { SiteNavbar } from './blocks/site-navbar';
import { Brand } from './composites/Brand';
import { SITE, SITE_NAV } from './content';
import { startOver, useStudent } from './course';
import { LESSONS } from './lessons';

/** The browser tab takes the deepest page's title. */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    document.title =
      title && title !== 'Home'
        ? `${title} - ${SITE.name}`
        : `${SITE.name} - find your way by the sun`;
  }, [title]);
}

/** Every page: the theme, the tab's title and the place each page was left at. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  return (
    <Theme isRoot colorMode={mode}>
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

/** The course's own site, for someone who hasn't enrolled. */
export function Site() {
  return (
    <>
      <SiteNavbar
        contained
        brand={<Brand />}
        links={SITE_NAV}
        touchActions={
          <Button as={RouterLink} to="/enroll" color="primary" size="small">
            Enroll
          </Button>
        }
        actions={
          <>
            <SchemeToggle />
            <Button as={RouterLink} to="/my-course">
              My course
            </Button>
            <Button as={RouterLink} to="/enroll" color="primary">
              Enroll
            </Button>
          </>
        }
      />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Brand />}
        about={`A course in finding your way by the sun and stars, taught by ${SITE.teacher}.`}
        columns={[
          {
            title: 'Learn',
            items: [
              { label: 'The course', to: '/' },
              { label: 'Syllabus', to: '/syllabus' },
              { label: 'Try a lesson', to: '/lessons/why-the-sun-knows' },
            ],
          },
          {
            title: 'Join',
            items: [
              { label: 'Price', to: '/#price' },
              { label: 'Questions', to: '/#questions' },
              { label: 'Give it as a gift', to: '/enroll?gift=1' },
            ],
          },
          {
            title: 'Students',
            items: [
              { label: 'My course', to: '/my-course' },
              { label: 'Schedule', to: '/schedule' },
              {
                label: SITE.email,
                icon: 'envelope',
                href: `mailto:${SITE.email}`,
              },
            ],
          },
        ]}
        copyright={SITE.note}
      />
    </>
  );
}

const FOOT = [
  { label: 'Tables', to: '/tables' },
  { label: 'Certificate', to: '/certificate' },
  { label: 'The course’s site', to: '/' },
];

/** The student's side: the same navbar, with the course's own pages. */
export function Student() {
  const student = useStudent();
  const lesson =
    LESSONS.find(
      ({ slug, kind }) => kind !== 'practice' && !student.done.includes(slug)
    ) ?? LESSONS[0];
  const navigate = useNavigate();
  const who = (
    <Avatar
      name={student.name}
      role="img"
      aria-label={`Signed in as ${student.name}`}
      color="primary"
    />
  );
  return (
    <Flex flexDirection="column" className="noon-student">
      <div className="noon-no-print">
        <SiteNavbar
          contained
          label="Course"
          brand={<Brand />}
          links={[
            { label: 'My course', to: '/my-course' },
            {
              label: 'Lessons',
              to: `/lessons/${lesson.slug}`,
              within: '/lessons',
            },
            { label: 'Practice', to: '/practice' },
            { label: 'Schedule', to: '/schedule' },
          ]}
          touchActions={who}
          actions={
            <>
              <SchemeToggle />
              {who}
            </>
          }
        />
      </div>
      <main id="main" className="noon-main">
        <Outlet />
      </main>
      <Footer py="5" className="noon-no-print">
        <Container>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
          >
            <Paragraph textSize="7">{SITE.note}</Paragraph>
            <Flex gap="4" flexWrap="wrap" alignItems="center">
              {FOOT.map(({ label, to }) => (
                <Link key={to} as={RouterLink} to={to} textSize="7">
                  {label}
                </Link>
              ))}
              <Button
                size="small"
                onClick={async () => {
                  // A lesson's video saves its place as it goes, so the page
                  // is left before the record is put back.
                  await navigate('/my-course', { flushSync: true });
                  startOver();
                  window.scrollTo(0, 0);
                }}
              >
                Start the demo over
              </Button>
            </Flex>
          </Flex>
        </Container>
      </Footer>
    </Flex>
  );
}
