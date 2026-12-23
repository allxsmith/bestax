import { useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink, useLocation, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Code,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Input,
  Link,
  Paragraph,
  Section,
  SegmentedControl,
  Select,
  Span,
  SubTitle,
  TableOfContents,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';
import { ChangeView } from '../composites/ChangeView';
import { KindTags } from '../composites/KindTags';
import { PlanPreview } from '../composites/PlanPreview';
import { useSubscribe } from '../composites/Subscribe';
import { useTitle } from '../composites/useTitle';
import {
  AREAS,
  KINDS,
  RELEASES,
  kindsOf,
  longDay,
  monthOf,
  pathOf,
  type Kind,
  type Release,
} from '../content';
import { SteppingStones } from '../scenes/stepping-stones';

/** How many releases show before the reader asks for the rest. */
const FIRST = 5;

const idOf = (month: string) => month.toLowerCase().replace(' ', '-');

function Head() {
  const subscribe = useSubscribe();
  return (
    <Section bgColor="scheme-main-bis">
      <Container>
        <Columns isVCentered gap="6">
          <Column>
            <Eyebrow icon="clock-rotate-left">Changelog</Eyebrow>
            <Title as="h1" textSize="1" textSizeMobile="2" mt="3" mb="3">
              What’s new in Pebblepath
            </Title>
            <SubTitle as="p" textSize="5">
              New features, improvements and fixes, newest first. We ship
              something most weeks.
            </SubTitle>
            <Buttons>
              <Button color="primary" onClick={() => subscribe()}>
                <Icon name="envelope" />
                <span>Get updates by email</span>
              </Button>
              <Button as="a" href={`${import.meta.env.BASE_URL}feed.xml`}>
                <Icon name="square-rss" />
                <span>Feed</span>
              </Button>
            </Buttons>
          </Column>
          <Column sizeDesktop="5">
            <Block mb="0" radius="large" overflow="hidden">
              <SteppingStones />
            </Block>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

/** One release in the list: the short of it, and the way to the rest. */
function Entry({ release }: { release: Release }) {
  const [first] = release.changes;
  return (
    <>
      <KindTags release={release} />
      <Paragraph my="3">{release.summary}</Paragraph>
      {release.hasPicture && <PlanPreview />}
      <ChangeView change={{ ...first, text: undefined }} />
      <Link
        as={RouterLink}
        to={pathOf(release.version)}
        textWeight="medium"
        aria-label={`Read the release notes for ${release.version}`}
      >
        Read the release notes <Icon name="arrow-right" size="small" />
      </Link>
    </>
  );
}

function MailBox() {
  const subscribe = useSubscribe();
  const [email, setEmail] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    subscribe(email);
  };
  return (
    <Box>
      <Title as="h2" textSize="6" mb="2">
        Never miss an update
      </Title>
      <Paragraph textSize="7" mb="3">
        One email a month, or one for each release. You pick.
      </Paragraph>
      <form onSubmit={submit} noValidate>
        <Input
          type="email"
          aria-label="Email"
          autoComplete="email"
          placeholder="you@example.com"
          iconLeftName="envelope"
          value={email}
          onChange={event => setEmail(event.target.value)}
        />
        <Button type="submit" color="primary" isFullwidth mt="2">
          Subscribe
        </Button>
      </form>
    </Box>
  );
}

/**
 * Every release, newest first, narrowed by what it did and where. The address
 * holds how it's narrowed, so Back from a release returns to the same list.
 */
export function Changelog() {
  useTitle();
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const set = (changes: Record<string, string>) =>
    setParams(
      before => {
        for (const [name, value] of Object.entries(changes)) {
          if (value) before.set(name, value);
          else before.delete(name);
        }
        return before;
      },
      { replace: true, preventScrollReset: true }
    );
  const asked = params.get('kind') ?? '';
  const kind = Object.keys(KINDS).includes(asked) ? asked : 'all';
  const area = AREAS.find(each => each === params.get('area')) ?? '';
  // A link to a month that's further down shows the rest too.
  const showAll =
    params.has('all') ||
    RELEASES.slice(FIRST).some(({ day }) => `#${idOf(monthOf(day))}` === hash);
  const filtersRef = useRef<HTMLDivElement>(null);
  // The button for older releases goes once it's pressed, so the first of them
  // takes the keyboard, that once.
  const asksOlderRef = useRef(false);
  const landOnOlder = (title: HTMLElement | null) => {
    if (!title || !asksOlderRef.current) return;
    asksOlderRef.current = false;
    title.focus();
  };
  const isFiltered = kind !== 'all' || area !== '';
  const matches = RELEASES.filter(
    release =>
      (kind === 'all' || kindsOf(release).includes(kind as Kind)) &&
      (!area || release.areas.some(each => each === area))
  );
  // A search through the filters shows all it finds.
  const shown = showAll || isFiltered ? matches : matches.slice(0, FIRST);
  const months = [...new Set(shown.map(({ day }) => monthOf(day)))];
  const clear = () => {
    set({ kind: '', area: '' });
    // Its button goes, so the filters take the keyboard.
    filtersRef.current?.querySelector<HTMLElement>('[role="radio"]')?.focus();
  };
  return (
    <>
      <Head />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column>
              <Flex
                ref={filtersRef}
                flexWrap="wrap"
                alignItems="center"
                gap="3"
                mb="5"
              >
                <SegmentedControl
                  aria-label="Kind of change"
                  size="small"
                  color="primary"
                  value={kind}
                  onChange={next => set({ kind: next === 'all' ? '' : next })}
                >
                  <SegmentedControl.Segment value="all">
                    All
                  </SegmentedControl.Segment>
                  {(Object.keys(KINDS) as Kind[]).map(each => (
                    <SegmentedControl.Segment key={each} value={each}>
                      {KINDS[each].label}
                    </SegmentedControl.Segment>
                  ))}
                </SegmentedControl>
                <Select
                  aria-label="Area"
                  size="small"
                  value={area}
                  onChange={event => set({ area: event.target.value })}
                >
                  <option value="">All areas</option>
                  {AREAS.map(each => (
                    <option key={each}>{each}</option>
                  ))}
                </Select>
                <Span textSize="7" role="status">
                  {isFiltered &&
                    `${matches.length} ${matches.length === 1 ? 'release' : 'releases'}`}
                </Span>
              </Flex>
              {months.map(month => (
                <section key={month} aria-labelledby={idOf(month)}>
                  <Title as="h2" id={idOf(month)} textSize="5" mb="4">
                    {month}
                  </Title>
                  <Timeline titleAs="h3" mb="5">
                    {shown
                      .filter(({ day }) => monthOf(day) === month)
                      .map(release => (
                        <Timeline.Item
                          key={release.version}
                          color="primary"
                          dateTime={release.day}
                          time={
                            <>
                              {longDay(release.day)}{' '}
                              <Code>v{release.version}</Code>
                            </>
                          }
                          title={
                            <Span textSize="4" textWeight="bold">
                              <span
                                tabIndex={-1}
                                ref={
                                  release === RELEASES[FIRST]
                                    ? landOnOlder
                                    : undefined
                                }
                              >
                                {release.title}
                              </span>
                            </Span>
                          }
                        >
                          <Entry release={release} />
                        </Timeline.Item>
                      ))}
                  </Timeline>
                </section>
              ))}
              {!matches.length && (
                <EmptyState
                  icon={<Icon name="filter-circle-xmark" />}
                  title="No release matches both filters"
                  titleAs="h2"
                  description="Try another kind of change, or every area."
                >
                  <EmptyState.Actions>
                    <Button onClick={clear}>
                      <Icon name="xmark" />
                      <span>Clear filters</span>
                    </Button>
                  </EmptyState.Actions>
                </EmptyState>
              )}
              {shown.length < matches.length && (
                <Button
                  onClick={() => {
                    asksOlderRef.current = true;
                    set({ all: '1' });
                  }}
                >
                  <Icon name="chevron-down" />
                  <span>Show older updates</span>
                </Button>
              )}
            </Column>
            <Column sizeDesktop="3">
              <div className="changelog-aside">
                {months.length > 0 && (
                  <Block visibilityTouch="hidden">
                    <TableOfContents
                      key={months.join()}
                      labels={{ title: 'Jump to' }}
                      items={months.map(month => ({
                        id: idOf(month),
                        label: month,
                      }))}
                    />
                  </Block>
                )}
                <MailBox />
              </div>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
