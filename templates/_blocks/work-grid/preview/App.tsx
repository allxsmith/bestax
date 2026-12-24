import { useState } from 'react';
import { BrowserRouter } from 'react-router';
import {
  Button,
  Code,
  Container,
  Flex,
  Icon,
  IconButton,
  Link,
  Section,
  SegmentedControl,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import {
  PaletteCover,
  SlotCover,
  WorkCard,
  WorkDescription,
  WorkFigure,
  WorkFigures,
  WorkFooter,
  WorkGrid,
  WorkMeta,
  WorkTags,
  WorkTitle,
  type CoverTone,
} from './blocks/work-grid';

// The block on its own, for an invented studio's work and an invented
// developer's projects: bare cards under poster covers, two across, a case
// study's opening cover, and Cards with a slot cover, figures and actions,
// three across.

interface Project {
  slug: string;
  client: string;
  icon: string;
  tone: CoverTone;
  title: string;
  line: string;
  year: number;
  kinds: string[];
}

const WORK: Project[] = [
  {
    slug: 'tidewater',
    client: 'Tidewater Ferries',
    icon: 'ship',
    tone: 'link',
    title: 'A timetable people can read on a moving deck',
    line: 'Across, on time.',
    year: 2026,
    kinds: ['Product', 'Brand'],
  },
  {
    slug: 'larkspur',
    client: 'Larkspur Rooms',
    icon: 'seedling',
    tone: 'success',
    title: 'A coworking brand that grows with its members',
    line: 'Room to grow, by the desk.',
    year: 2025,
    kinds: ['Brand', 'Website'],
  },
  {
    slug: 'emberly',
    client: 'Emberly',
    icon: 'mug-hot',
    tone: 'warning',
    title: 'An online shop for a small roastery',
    line: 'Roasted Monday. Posted Tuesday.',
    year: 2025,
    kinds: ['Website'],
  },
  {
    slug: 'quillmark',
    client: 'Quillmark',
    icon: 'feather',
    tone: 'deep',
    title: 'A quarterly, redesigned for slow reading',
    line: 'Read it twice.',
    year: 2024,
    kinds: ['Brand', 'Motion'],
  },
  {
    slug: 'redline',
    client: 'Redline Couriers',
    icon: 'bicycle',
    tone: 'danger',
    title: 'A courier brand that moves',
    line: 'Across town by lunch.',
    year: 2024,
    kinds: ['Motion'],
  },
  {
    slug: 'harbor',
    client: 'Harbor Fund',
    icon: 'anchor',
    tone: 'primary',
    title: 'Every grant a fund makes, in plain sight',
    line: 'Every grant, in the open.',
    year: 2023,
    kinds: ['Website'],
  },
  {
    slug: 'skylane',
    client: 'Skylane',
    icon: 'cloud',
    tone: 'info',
    title: 'A weather app for people who cycle',
    line: 'Dry by nine.',
    year: 2023,
    kinds: ['Product'],
  },
  {
    slug: 'nightdesk',
    client: 'Nightdesk',
    icon: 'moon',
    tone: 'dark',
    title: 'A dashboard for depots that never sleep',
    line: 'Where is it? Right here.',
    year: 2022,
    kinds: ['Product'],
  },
];

const TOOLS = [
  {
    name: 'marlinspike',
    kind: 'CLI',
    line: (
      <>
        Release notes people read, written from{' '}
        <Link href="#commits">your commits</Link>.
      </>
    ),
    lang: ['TypeScript', '#3178c6'],
    stars: '4.2k',
    extra: '380k a week',
  },
  {
    name: 'bellcache',
    kind: 'Build',
    line: 'A content-addressed build cache.',
    lang: ['Rust', '#dea584'],
    stars: '2.9k',
    extra: '61k a week',
  },
  {
    name: 'gutterglow-for-very-long-project-names',
    kind: 'Editor',
    archived: true,
    line: 'Test coverage in your editor’s gutter, updated every time you save, on every file you open.',
    lang: ['TypeScript', '#3178c6'],
    stars: '1.6k',
    extra: '48k installs',
  },
];

const KINDS = ['All', 'Product', 'Brand', 'Website', 'Motion'];

export default function App() {
  const [kind, setKind] = useState('All');
  const shown = WORK.filter(p => kind === 'All' || p.kinds.includes(kind));
  return (
    <BrowserRouter>
      <Section>
        <Container>
          <Title as="h1">Work grid</Title>
          <SegmentedControl
            aria-label="Kind of work"
            mb="5"
            value={kind}
            onChange={setKind}
          >
            {KINDS.map(value => (
              <SegmentedControl.Segment key={value} value={value}>
                {value}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
          <div id="work">
            <WorkGrid items={shown} itemKey={p => p.slug}>
              {p => (
                <WorkCard
                  to={`/work/${p.slug}`}
                  cover={
                    <PaletteCover
                      tone={p.tone}
                      icon={p.icon}
                      wordmark={p.client}
                      line={p.line}
                    />
                  }
                >
                  <WorkMeta>
                    {p.client} · {p.year}
                  </WorkMeta>
                  <WorkTitle to={`/work/${p.slug}`} arrow>
                    {p.title}
                  </WorkTitle>
                  <WorkTags tags={p.kinds} />
                </WorkCard>
              )}
            </WorkGrid>
          </div>
        </Container>
      </Section>
      <Section>
        <Container>
          <div id="hero">
            <PaletteCover
              size="hero"
              tone="link"
              icon="ship"
              wordmark="Tidewater Ferries"
              line="Across, on time."
            />
          </div>
        </Container>
      </Section>
      <Section>
        <Container>
          <div id="tools">
            <WorkGrid items={TOOLS} itemKey={p => p.name} columns={3}>
              {p => (
                <WorkCard
                  surface="card"
                  to={`/projects/${p.name}`}
                  cover={
                    <SlotCover>
                      <Flex
                        justifyContent="space-between"
                        alignItems="flex-start"
                        gap="2"
                      >
                        <Code bgColor="inherit" textColor="white">
                          $ npx {p.name} --since v3.1.0
                        </Code>
                        <IconButton
                          icon="copy"
                          aria-label={`Copy the ${p.name} command`}
                          size="small"
                        />
                      </Flex>
                    </SlotCover>
                  }
                >
                  <WorkTitle
                    to={`/projects/${p.name}`}
                    tag={
                      p.archived ? (
                        <PaleTag color="warning">
                          <Icon name="box-archive" size="small" />
                          <span>Archived</span>
                        </PaleTag>
                      ) : (
                        <Link href={`#${p.kind}`}>
                          <Tag>{p.kind}</Tag>
                        </Link>
                      )
                    }
                  >
                    {p.name}
                  </WorkTitle>
                  <WorkDescription>{p.line}</WorkDescription>
                  <WorkFigures>
                    <WorkFigure dot={p.lang[1]}>{p.lang[0]}</WorkFigure>
                    <WorkFigure icon="star" iconColor="warning">
                      {p.stars}
                    </WorkFigure>
                    <WorkFigure icon="download">{p.extra}</WorkFigure>
                  </WorkFigures>
                  <WorkFooter>
                    <Button size="small" color="primary" isLight>
                      <span>Case study</span>
                      <Icon name="arrow-right" />
                    </Button>
                    <Button size="small">
                      <Icon name="code" />
                      <span>Source</span>
                    </Button>
                  </WorkFooter>
                </WorkCard>
              )}
            </WorkGrid>
          </div>
        </Container>
      </Section>
    </BrowserRouter>
  );
}
