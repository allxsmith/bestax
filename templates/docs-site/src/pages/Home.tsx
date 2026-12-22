import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Card,
  Cell,
  CodeBlock,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Section,
  Span,
  Strong,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { pickCode } from '../blocks/doc-parts';
import { BackdropHero } from '../blocks/hero';
import { IconTile } from '../blocks/marketing-kit';
import { SearchButton } from '../blocks/site-search';
import { useTitle } from '../composites/useTitle';
import { SITE } from '../content';
import { FerryCrossing } from '../scenes/ferry-crossing';

const STARTS = [
  {
    to: '/guides/install',
    icon: 'download',
    title: 'Install',
    text: 'Add the library and start a worker on your laptop.',
    time: '2 min',
  },
  {
    to: '/guides/quick-start',
    icon: 'rocket',
    title: 'Your first job',
    text: 'Define a job, queue it, and watch it run.',
    time: '5 min',
  },
  {
    to: '/guides/deploy',
    icon: 'server',
    title: 'Deploy workers',
    text: 'Run workers next to your app, or on their own.',
    time: '10 min',
  },
];

const LANGUAGES = [
  { name: 'Node', command: 'npm install ferrylight', version: 'v3.4.2' },
  { name: 'Python', command: 'pip install ferrylight', version: 'v3.4.0' },
  { name: 'Go', command: 'go get ferrylight.example/go', version: 'v3.3.5' },
];

const CONCEPTS = [
  {
    to: '/guides/jobs',
    icon: 'box',
    title: 'Jobs',
    text: 'A unit of work with a name, its data and how to retry it.',
  },
  {
    to: '/guides/queues',
    icon: 'layer-group',
    title: 'Queues',
    text: 'Where jobs wait, in order, until a worker is free.',
  },
  {
    to: '/guides/workers',
    icon: 'gears',
    title: 'Workers',
    text: 'Processes that take jobs off queues and run them.',
  },
  {
    to: '/guides/retries',
    icon: 'arrows-rotate',
    title: 'Retries',
    text: 'Run a failed job again, a little later each time.',
  },
  {
    to: '/guides/schedules',
    icon: 'calendar-days',
    title: 'Schedules',
    text: 'Jobs that run on a cron, or once at a set time.',
  },
  {
    to: '/guides/watch#events',
    icon: 'bolt',
    title: 'Events',
    text: 'Hooks for each job’s start, success and failure.',
  },
];

const POPULAR = [
  { to: '/guides/retries', label: 'Retries' },
  { to: '/guides/schedules', label: 'Cron schedules' },
  { to: '/guides/deploy', label: 'Deploy workers' },
];

/** The docs' front door: a search over a night harbor, then where to start. */
export function Home() {
  useTitle();
  return (
    <>
      <BackdropHero
        size="medium"
        backdrop={
          // Closer in and moved left, so the near pier and its lamp are out
          // of the frame and the ferry sails beside the words.
          <FerryCrossing
            fit="cover"
            style={{ width: '150%', marginLeft: '-27%' }}
          />
        }
        phoneArt={
          <Block mb="0" radius="large" overflow="hidden">
            <FerryCrossing />
          </Block>
        }
      >
        {/* At the left, clear of the ferry. */}
        <Columns>
          <Column size="6">
            <Link as={RouterLink} to="/releases">
              <Tag isRounded color="white">
                v3.4 adds scheduled jobs
              </Tag>
            </Link>
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              textColor="white"
              mt="4"
              mb="3"
            >
              {SITE.name} docs
            </Title>
            <SubTitle as="p" textSize="5" textColor="white">
              {SITE.line}
            </SubTitle>
            <SearchButton size="medium" isFullwidth label="Search the docs" />
            <Paragraph textSize="7" textColor="white" mt="4">
              Popular:{' '}
              {POPULAR.map((page, at) => (
                <Span key={page.to}>
                  {at > 0 && ', '}
                  <Link
                    as={RouterLink}
                    to={page.to}
                    textColor="white"
                    textTransform="underlined"
                  >
                    {page.label}
                  </Link>
                </Span>
              ))}
            </Paragraph>
          </Column>
        </Columns>
      </BackdropHero>

      <Section>
        <Container>
          <Title as="h2" textSize="4">
            Start here
          </Title>
          <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
            {STARTS.map((start, at) => (
              <Cell key={start.to}>
                <Card fullHeight>
                  <Card.Content>
                    <Flex justifyContent="space-between" mb="4">
                      <IconTile name={start.icon} />
                      <Span textSize="3" textWeight="bold" textColor="grey">
                        {at + 1}
                      </Span>
                    </Flex>
                    <Title as="h3" textSize="5" mb="2">
                      <Link as={RouterLink} to={start.to} textColor="inherit">
                        {start.title}
                      </Link>
                    </Title>
                    <Paragraph>{start.text}</Paragraph>
                    <Span textSize="7">
                      <Icon name="clock" size="small" /> {start.time}
                    </Span>
                  </Card.Content>
                </Card>
              </Cell>
            ))}
          </Grid>

          <Title as="h2" textSize="4" mt="6">
            Pick your language
          </Title>
          <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
            {LANGUAGES.map(language => (
              <Cell key={language.name}>
                <Box className="doc-panel" fullHeight>
                  <Flex justifyContent="space-between" mb="3">
                    <Strong>
                      <Icon
                        name="code"
                        textColor="primary"
                        colorShade="on-scheme"
                      />{' '}
                      {language.name}
                    </Strong>
                    <Tag>{language.version}</Tag>
                  </Flex>
                  <CodeBlock
                    language="bash"
                    size="small"
                    code={language.command}
                    mb="3"
                  />
                  <Link
                    as={RouterLink}
                    to="/guides/install"
                    onClick={() => pickCode(language.name)}
                  >
                    {language.name} guide
                  </Link>
                </Box>
              </Cell>
            ))}
          </Grid>

          <Title as="h2" textSize="4" mt="6">
            Concepts
          </Title>
          <Grid
            isFixed
            fixedCols={1}
            fixedColsTablet={2}
            fixedColsDesktop={3}
            gap={5}
          >
            {CONCEPTS.map(concept => (
              <Cell key={concept.title}>
                <Flex gap="4">
                  <IconTile name={concept.icon} />
                  <Block mb="0">
                    <Title as="h3" textSize="6" mb="1">
                      <Link as={RouterLink} to={concept.to} textColor="inherit">
                        {concept.title}
                      </Link>
                    </Title>
                    <Paragraph>{concept.text}</Paragraph>
                  </Block>
                </Flex>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
    </>
  );
}
