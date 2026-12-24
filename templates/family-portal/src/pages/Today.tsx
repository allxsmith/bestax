import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { ActivityFeed } from '../blocks/activity-feed';
import { EventList } from '../blocks/event-list';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import {
  DAYS,
  EVENTS,
  KIDS,
  KID_IDS,
  NOW,
  REPORTS,
  SUBJECT,
  TODAY,
  clock,
  lessonsOf,
  minutes,
  type Kid,
} from '../data/seed';
import { listDays, say } from '../dates';
import { PageHeader } from '../composites/PageHeader';
import { KidAvatar, SoftTag, SubjectTile } from '../composites/Parts';
import { ReportAbsence } from '../composites/ReportAbsence';
import { WriteMessage } from '../composites/WriteMessage';
import { useNarrow } from '../composites/useNarrow';
import { usePortal } from '../composites/usePortal';

/** Today on the timetable, or nothing at a weekend. */
const TODAYS = DAYS.find(day => day.date === TODAY);

function ChildCard({ kid }: { kid: Kid }) {
  const { absences } = usePortal();
  const child = KIDS[kid];
  const lessons = lessonsOf(kid).filter(l => l.day === TODAYS?.id);
  const at = lessons.findIndex(
    l => minutes(l.at) <= minutes(NOW) && minutes(NOW) < minutes(l.until)
  );
  const now = lessons[at];
  const next = lessons[at + 1];
  const done = now
    ? ((minutes(NOW) - minutes(now.at)) /
        (minutes(now.until) - minutes(now.at))) *
      100
    : 0;
  // The days away, together where they're for the same part of the day.
  const away = new Map<string, string[]>();
  for (const { kids, day, span } of absences)
    if (kids.includes(kid)) away.set(span, [...(away.get(span) ?? []), day]);
  return (
    <Box p="5" mb="0" flexGrow="1" role="region" aria-label={child.name}>
      <Flex alignItems="center" flexWrap="wrap" gap="2" mb="4">
        <KidAvatar kid={kid} size={44} />
        <Block mb="0" flexGrow="1">
          <Title as="h2" textSize="5" mb="1">
            {child.name}
          </Title>
          <Paragraph textSize="7">
            {child.grade} · {child.teacher}, {child.room}
          </Paragraph>
        </Block>
        {TODAYS ? (
          <SoftTag tone="success" icon="circle-check">
            In at 8:14 AM
          </SoftTag>
        ) : (
          <SoftTag>No school today</SoftTag>
        )}
      </Flex>
      {now?.subject && (
        <Box hasShadow={false} bgColor="scheme-main-bis" p="4" mb="4">
          <Flex alignItems="center" gap="2">
            <SubjectTile subject={now.subject} icon={now.icon} size={40} />
            <Block mb="0" flexGrow="1">
              <Paragraph textSize="7">Now, until {clock(now.until)}</Paragraph>
              <Strong>{now.title}</Strong>
              <Progress
                value={done}
                max={100}
                size="small"
                color="link"
                mt="2"
                mb="0"
                aria-label={`How far through ${now.title}`}
              />
            </Block>
          </Flex>
        </Box>
      )}
      {next && (
        <Paragraph mb="4">
          Next: <Strong>{next.title}</Strong> at {clock(next.at)}. Home at{' '}
          {clock('1:20')} today.
        </Paragraph>
      )}
      <Flex flexWrap="wrap" gap="1" mb="4">
        {lessons.map(
          l =>
            l.subject && (
              <SoftTag
                key={l.at}
                tone={SUBJECT[l.subject].tone}
                icon={l.icon ?? SUBJECT[l.subject].icon}
              >
                {l.title}
              </SoftTag>
            )
        )}
      </Flex>
      <Paragraph>
        <Icon name="bag-shopping" /> Bring: <Strong>{child.bring}</Strong>
      </Paragraph>
      {[...away].map(([span, days]) => (
        <Paragraph key={span} mt="2">
          <Icon name="calendar-xmark" /> Away {listDays(days)},{' '}
          {span.toLowerCase()}. The office knows.
        </Paragraph>
      ))}
    </Box>
  );
}

function Tiles() {
  const { work, threads } = usePortal();
  const size = useNarrow() ? 'small' : undefined;
  const due = work.filter(
    w => (w.state === 'To do' || w.state === 'Doing') && w.due <= '2026-12-18'
  );
  const read = (kid: Kid) =>
    work.find(w => w.kid === kid && w.reading)?.reading ?? {
      days: [],
      goal: 0,
    };
  const sum = (kid: Kid) => read(kid).days.reduce((a, b) => a + b, 0);
  const minutesRead = KID_IDS.reduce((all, kid) => all + sum(kid), 0);
  const goal = KID_IDS.reduce((all, kid) => all + read(kid).goal, 0);
  const days = KID_IDS.map(kid => REPORTS[kid].days);
  const present = days.reduce((all, one) => all + one.in, 0);
  const possible = days.reduce((all, one) => all + one.of, 0);
  const unread = threads.filter(t => t.unread);
  return (
    <Columns isMultiline isMobile mb="4">
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Homework this week"
          value={due.length}
          description={KID_IDS.map(
            kid => `${KIDS[kid].name} ${due.filter(w => w.kid === kid).length}`
          ).join(', ')}
          icon="book-open"
          color="link"
        />
      </Column>
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Minutes read"
          value={minutesRead}
          description={`of ${goal} this week`}
          icon="book-open-reader"
          color="success"
        >
          <Progress
            value={minutesRead}
            max={goal}
            size="small"
            color="success"
            mb="0"
            aria-label="Minutes read, of this week’s goal"
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Attendance"
          value={present / possible}
          format={{ style: 'percent' }}
          locale="en-US"
          description="this school year"
          icon="calendar-check"
          color="info"
        />
      </Column>
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Unread messages"
          value={unread.length}
          description={
            unread.length
              ? unread.map(t => t.with).join(', ')
              : 'You’re caught up'
          }
          icon="comments"
          color="warning"
        />
      </Column>
    </Columns>
  );
}

const AHEAD = EVENTS.filter(
  e => (e.end ?? e.date) > TODAY && e.kind !== 'early'
)
  .sort((a, b) => a.date.localeCompare(b.date))
  .slice(0, 5);

const EVENT_TONE = {
  school: 'primary',
  pta: 'danger',
  off: 'info',
  early: 'warning',
  ollie: 'link',
  mila: 'success',
} as const;

export function Today() {
  const { parent, slip } = usePortal();
  const [absence, setAbsence] = useState(false);
  const [writing, setWriting] = useState(false);
  return (
    <>
      <PageHeader
        title={`Good morning, ${parent.split(' ')[0]}`}
        description={`${say(TODAY, { weekday: 'long', month: 'long', day: 'numeric' })}. School is out early, at 1:20 PM, and Mila sings in the winter concert tomorrow at 6 PM.`}
        actions={
          <>
            <Button onClick={() => setAbsence(true)}>
              <Icon name="calendar-xmark" />
              <Span>Report an absence</Span>
            </Button>
            <Button color="primary" onClick={() => setWriting(true)}>
              <Icon name="paper-plane" />
              <Span>Message a teacher</Span>
            </Button>
          </>
        }
      />
      {!slip && (
        <Box
          hasShadow={false}
          bgColor="warning"
          backgroundColorShade="soft"
          p="4"
          mb="5"
        >
          <Flex alignItems="center" flexWrap="wrap" gap="2">
            <Icon
              name="file-signature"
              size="medium"
              textColor="warning"
              colorShade="bold"
            />
            <Block mb="0" flexGrow="1">
              <Strong textColor="warning" colorShade="bold">
                A permission slip needs your signature by Friday
              </Strong>
              <Paragraph textColor="warning" colorShade="bold">
                Ollie’s grade 4 trip to the Kitefield Science Center, Thursday,
                January 14.
              </Paragraph>
            </Block>
            <Button as={Link} to="/app/forms/science-center" color="primary">
              <Icon name="pen-nib" />
              <Span>Review and sign</Span>
            </Button>
          </Flex>
        </Box>
      )}
      <Columns isMultiline mb="2">
        {KID_IDS.map(kid => (
          <Column
            key={kid}
            sizeTablet="full"
            sizeDesktop="half"
            display="flex"
            flexDirection="column"
          >
            <ChildCard kid={kid} />
          </Column>
        ))}
      </Columns>
      <Tiles />
      <Columns isMultiline>
        <Column
          sizeTablet="full"
          sizeDesktop="half"
          display="flex"
          flexDirection="column"
        >
          <SectionBox
            icon="calendar-days"
            title="Coming up"
            actions={<Link to="/app/calendar">See the calendar</Link>}
            flexGrow="1"
          >
            <EventList
              label="Coming up"
              layout="lines"
              items={AHEAD.map(e => ({ ...e, color: EVENT_TONE[e.kind] }))}
            />
          </SectionBox>
        </Column>
        <Column
          sizeTablet="full"
          sizeDesktop="half"
          display="flex"
          flexDirection="column"
        >
          <SectionBox
            icon="bell"
            title="From school"
            note="What’s happened since yesterday"
            flexGrow="1"
          >
            <ActivityFeed
              events={[
                {
                  id: 'wear',
                  icon: 'comment',
                  color: 'success',
                  title: (
                    <>
                      <Link to="/app/messages/concert">Mr. Lindgren</Link> wrote
                      about what to wear tomorrow
                    </>
                  ),
                  time: 'Today, 9:12 AM',
                },
                {
                  id: 'back',
                  icon: 'circle-check',
                  color: 'link',
                  title: (
                    <>
                      Ollie’s{' '}
                      <Link to="/app/homework/multiplication">
                        multiplication check-in
                      </Link>{' '}
                      came back
                    </>
                  ),
                  detail: 'Meets. “Careful with the 7s!”',
                  time: 'Yesterday, 3:40 PM',
                },
                {
                  id: 'fair',
                  icon: 'book',
                  color: 'danger',
                  title: 'The book fair is open until Friday',
                  detail: 'In the library, 8 AM to 3:30 PM, and late tomorrow.',
                  time: 'Yesterday',
                },
                {
                  id: 'lunch',
                  icon: 'utensils',
                  color: 'warning',
                  title: 'Lunch today is a bean and cheese burrito',
                  detail: 'With Spanish rice, corn salsa and pineapple.',
                  time: 'Cafeteria',
                },
              ]}
            />
          </SectionBox>
        </Column>
      </Columns>
      <ReportAbsence open={absence} onClose={() => setAbsence(false)} />
      <WriteMessage open={writing} onClose={() => setWriting(false)} />
    </>
  );
}
