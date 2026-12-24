import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  IconButton,
  IconText,
  ListItem,
  Paragraph,
  Span,
  Strong,
  Table,
  Tabs,
  Tbody,
  Td,
  Th,
  Thead,
  Timeline,
  Title,
  Tr,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { NoteTag } from '../composites/NoteTag';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Band, SoftTag } from '../blocks/marketing-kit';
import { saveMeetings } from '../composites/calendar';
import { Cover } from '../composites/Cover';
import { clock, DateTile, longDay } from '../composites/DateTile';
import { PageHead } from '../composites/PageHead';
import { Face, shortName, useNameOf, memberNamed } from '../composites/Person';
import { RsvpButton, useGoing } from '../composites/Rsvp';
import { Stars } from '../composites/Stars';
import {
  ATTENDANCE,
  CANDIDATES,
  CLUB,
  CURRENT,
  MEETINGS,
  NEXT,
  PAST,
  USUAL_CROWD,
  type Meeting,
} from '../content';

/** Each meeting's name in a calendar file. */
const TITLES: [Meeting, string][] = [
  [MEETINGS.december, CURRENT.title],
  [MEETINGS.january, NEXT.title],
  [MEETINGS.february, 'the book we vote for'],
  [MEETINGS.march, 'the book we nominate in January'],
  [MEETINGS.april, 'a book not picked yet'],
  [MEETINGS.may, 'the spring book swap'],
];

const saveOne = (meeting: Meeting) =>
  saveMeetings(
    `halfleaf-${meeting.id}.ics`,
    TITLES.filter(([one]) => one === meeting).map(([one, title]) => ({
      meeting: one,
      title,
    }))
  );

/** A meeting's row in the timeline: its calendar leaf beside a box of what it's for. */
function Row({ meeting, children }: { meeting: Meeting; children: ReactNode }) {
  return (
    <Flex gap="4" alignItems="flex-start" mt="2">
      {/* The line over the box says the date in words, so a phone skips it. */}
      <Block mb="0" displayMobile="none">
        <DateTile date={meeting.date} />
      </Block>
      <Box flexGrow="1" mb="0" style={{ minWidth: 0 }}>
        {children}
      </Box>
    </Flex>
  );
}

const when = (meeting: Meeting) =>
  `${longDay(meeting.date)}, ${clock(meeting.start)}`;

function Upcoming() {
  const december = useGoing(MEETINGS.december);
  return (
    <Timeline titleAs="h2" active={0} color="primary">
      <Timeline.Item
        icon="book-open"
        title={CURRENT.title}
        time={when(MEETINGS.december)}
        dateTime={MEETINGS.december.date}
      >
        <Row meeting={MEETINGS.december}>
          <Flex gap="4" flexWrap="wrap" alignItems="center">
            <Cover book={CURRENT} decorative width="3.5rem" />
            <div>
              <SoftTag color="success" icon="circle-dot" isRounded>
                Tomorrow
              </SoftTag>
              <Paragraph textSize="7" mt="2">
                by {CURRENT.author} · Hosted by{' '}
                {shortName(MEETINGS.december.host)} ·{' '}
                <Strong>{december.going} going</Strong>
              </Paragraph>
            </div>
            <Flex gap="2" ml="auto">
              <RsvpButton meeting={MEETINGS.december} size="small" />
              <IconButton
                size="small"
                aria-label={`Add ${longDay(MEETINGS.december.date)} to my calendar`}
                icon={<Icon name="calendar-plus" />}
                onClick={() => saveOne(MEETINGS.december)}
              />
            </Flex>
          </Flex>
        </Row>
      </Timeline.Item>
      <Timeline.Item
        icon="calendar"
        title={NEXT.title}
        time={when(MEETINGS.january)}
        dateTime={MEETINGS.january.date}
      >
        <Row meeting={MEETINGS.january}>
          <Flex gap="4" flexWrap="wrap" alignItems="center">
            <Cover book={NEXT} decorative width="3.5rem" />
            <Paragraph textSize="7">
              by {NEXT.author} · Hosted by {shortName(MEETINGS.january.host)} ·
              Picked in November’s vote
            </Paragraph>
            <Flex gap="2" ml="auto">
              <RsvpButton
                meeting={MEETINGS.january}
                size="small"
                label="I’ll be there"
              />
              <IconButton
                size="small"
                aria-label={`Add ${longDay(MEETINGS.january.date)} to my calendar`}
                icon={<Icon name="calendar-plus" />}
                onClick={() => saveOne(MEETINGS.january)}
              />
            </Flex>
          </Flex>
        </Row>
      </Timeline.Item>
      <Timeline.Item
        icon="square-check"
        title="Four books on the ballot"
        time={when(MEETINGS.february)}
        dateTime={MEETINGS.february.date}
      >
        <Row meeting={MEETINGS.february}>
          <Flex gap="4" flexWrap="wrap" alignItems="center">
            <Flex gap="1">
              {CANDIDATES.map(book => (
                <Cover key={book.slug} book={book} decorative width="2.25rem" />
              ))}
            </Flex>
            <div>
              <SoftTag color="success" icon="square-check">
                Voting open
              </SoftTag>
              <Paragraph textSize="7" mt="2">
                Hosted by {shortName(MEETINGS.february.host)} · Voting closes
                Sunday, December 20, at 9:00 PM.
              </Paragraph>
            </div>
            <Button as={Link} to="/vote" color="primary" size="small" ml="auto">
              <Icon name="square-check" />
              <span>Vote</span>
            </Button>
          </Flex>
        </Row>
      </Timeline.Item>
      <Timeline.Item
        icon="hourglass-half"
        title="Not picked yet"
        time={when(MEETINGS.march)}
        dateTime={MEETINGS.march.date}
      >
        <Row meeting={MEETINGS.march}>
          <Paragraph textSize="7">
            Nominations open on January 4. Hosted by{' '}
            {shortName(MEETINGS.march.host)}
          </Paragraph>
        </Row>
      </Timeline.Item>
      <Timeline.Item
        icon="hourglass-half"
        title="Not picked yet"
        time={when(MEETINGS.april)}
        dateTime={MEETINGS.april.date}
      >
        <Row meeting={MEETINGS.april}>
          <NoteTag icon="arrow-right-arrow-left">Moved from April 15</NoteTag>
          <Paragraph textSize="7" mt="2">
            The library is closed for its spring break the week before, so we
            meet a week late.
          </Paragraph>
        </Row>
      </Timeline.Item>
      <Timeline.Item
        icon="gift"
        title="The spring book swap"
        time={when(MEETINGS.may)}
        dateTime={MEETINGS.may.date}
      >
        <Row meeting={MEETINGS.may}>
          <SoftTag icon="gift">Social</SoftTag>
          <Paragraph textSize="7" mt="2">
            Bring two books you loved and leave with two you haven’t read. In
            the library garden, rain or shine.
          </Paragraph>
        </Row>
      </Timeline.Item>
    </Timeline>
  );
}

/** The last fifteen meetings: who came, in a chart, and each one in a table. */
function PastMeetings() {
  // Oldest first for the chart, which reads left to right.
  const months = PAST.map((book, k) => ({
    month: (book.read ?? '').replace(/^(\w{3})\w* 20(\d\d)$/, '$1 ’$2'),
    came: ATTENDANCE[k],
  })).reverse();
  return (
    <>
      <ChartPanel
        icon="mug-hot"
        title="Who came"
        note="Members at each of the last fifteen meetings"
        figure={USUAL_CROWD}
        figureLabel="at a meeting, on average"
        mb="5"
      >
        <BarChart
          label="Members at each meeting"
          data={months}
          dataKey="month"
          series={[{ name: 'came', label: 'Members', color: 'primary' }]}
          height={240}
        />
      </ChartPanel>
      <Table isFullwidth isHoverable isResponsive aria-label="Past meetings">
        <Thead>
          <Tr>
            <Th displayMobile="none">Meeting</Th>
            <Th>Book</Th>
            <Th>Came</Th>
            <Th displayMobile="none">Rated</Th>
          </Tr>
        </Thead>
        <Tbody>
          {PAST.map((book, k) => (
            <Tr key={book.slug}>
              <Td displayMobile="none">{book.read}</Td>
              <Td>
                <Link to={`/books/${book.slug}`}>{book.title}</Link>
                <Span display="block" textSize="7" textColor="grey">
                  {book.author}
                </Span>
                {/* A phone has no room for the other two columns. */}
                <Span display="block" textSize="7" displayTablet="none">
                  {book.read}, rated {book.rating?.toFixed(1)}
                </Span>
              </Td>
              <Td>{ATTENDANCE[k]}</Td>
              <Td displayMobile="none">
                <Flex alignItems="center" gap="2">
                  <Stars value={book.rating ?? 0} size="small" />
                  <Span textSize="7" aria-hidden>
                    {book.rating?.toFixed(1)}
                  </Span>
                </Flex>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </>
  );
}

const HOSTS = [
  [MEETINGS.december.host, 'December'],
  [MEETINGS.january.host, 'January'],
  [MEETINGS.february.host, 'February'],
  [MEETINGS.march.host, 'March'],
];

function Aside() {
  const nameOf = useNameOf();
  return (
    <>
      <Box>
        <Title as="h2" textSize="5">
          Where we meet
        </Title>
        <Flex flexDirection="column" gap="3" textSize="7">
          <IconText
            iconProps={{ name: 'location-dot', textColor: 'grey' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            <Strong>{CLUB.venue}</Strong>
            <br />
            {CLUB.room}, {CLUB.floor}
            <br />
            {CLUB.address}
          </IconText>
          <IconText
            iconProps={{ name: 'universal-access', textColor: 'grey' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            Step-free entrance, elevator to the second floor, hearing loop
          </IconText>
          <IconText
            iconProps={{ name: 'square-parking', textColor: 'grey' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            Free parking behind the library after 6 PM
          </IconText>
          <IconText
            iconProps={{ name: 'bus', textColor: 'grey' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            Routes 4 and 12 stop outside
          </IconText>
        </Flex>
      </Box>
      <Box>
        <Title as="h2" textSize="5" mb="2">
          Hosts this season
        </Title>
        <Paragraph textSize="7" textColor="grey" mb="4">
          The host brings tea and keeps the talk moving.
        </Paragraph>
        <UnorderedList>
          {HOSTS.map(([name, month]) => (
            <ListItem key={name} mb="3">
              <Flex alignItems="center" gap="3">
                <Face name={name} size="32x32" />
                <Strong>{shortName(nameOf(memberNamed(name), name))}</Strong>
                <Span ml="auto" textSize="7" textColor="grey">
                  {month}
                </Span>
              </Flex>
            </ListItem>
          ))}
        </UnorderedList>
        <Button
          as="a"
          href={`mailto:${CLUB.email}?subject=${encodeURIComponent('I’d like to host a meeting')}`}
          color="ghost"
          size="small"
        >
          <Icon name="hand" />
          <span>Offer to host</span>
        </Button>
      </Box>
      <Box bgColor="primary" backgroundColorShade="soft" hasShadow={false}>
        <Flex gap="3">
          <Icon name="comment-dots" textColor="primary" colorShade="bold" />
          <div>
            <Strong>Can’t make it?</Strong>
            <Paragraph textSize="7" mt="1">
              Leave a{' '}
              <Link to={`/books/${CURRENT.slug}?tab=notes`}>
                <Span textTransform="underlined">member note</Span>
              </Link>{' '}
              on the book and the host reads one out at the meeting.
            </Paragraph>
          </div>
        </Flex>
      </Box>
    </>
  );
}

export function Schedule() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageHead
        crumb="Schedule"
        title="Schedule"
        text={`We meet on the third Thursday of every month, 7:00 to 8:30 PM, in ${CLUB.room} at the ${CLUB.venue}. Doors open at 6:45 PM.`}
        actions={
          <Button
            color="primary"
            onClick={() =>
              saveMeetings(
                'halfleaf-meetings.ics',
                TITLES.map(([meeting, title]) => ({ meeting, title }))
              )
            }
          >
            <Icon name="calendar-plus" />
            <span>Add all to my calendar</span>
          </Button>
        }
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            <Tabs value={tab} onChange={setTab}>
              <Tabs.List>
                <Tabs.Tab index={0}>
                  <Icon name="calendar-days" size="small" />
                  <span>Upcoming</span>
                </Tabs.Tab>
                <Tabs.Tab index={1}>
                  <Icon name="clock-rotate-left" size="small" />
                  <span>Past meetings</span>
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Content>
                <Tabs.Content.Item index={0}>
                  <Upcoming />
                </Tabs.Content.Item>
                <Tabs.Content.Item index={1}>
                  <PastMeetings />
                </Tabs.Content.Item>
              </Tabs.Content>
            </Tabs>
          </Column>
          <Column sizeDesktop="4">
            <Aside />
          </Column>
        </Columns>
      </Band>
    </>
  );
}
