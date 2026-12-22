import {
  Box,
  Container,
  Notification,
  Paragraph,
  Section,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Timetable, type TimetableItem } from './blocks/timetable';

interface Talk extends TimetableItem {
  title: string;
  who: string;
}

const ROOMS = [
  { id: 'hall', label: 'Main Hall', note: '900 seats · ground floor' },
  { id: 'loft', label: 'The Loft', note: '300 seats · level 2, elevator' },
  { id: 'boat', label: 'Boathouse', note: '80 seats · ground floor' },
];

const TIMES = ['8:30', '9:30', '10:30', '11:10', '11:40'].map(time => ({
  id: time,
  label: `${time} AM`,
}));

const TALKS: Talk[] = [
  {
    id: 'keynote',
    row: '9:30',
    column: 'hall',
    title: 'The web we keep',
    who: 'Amara Okafor',
  },
  {
    id: 'forms',
    row: '10:30',
    column: 'hall',
    title: 'Forms that forgive: validation people don’t hate',
    who: 'Mei-Lin Zhou',
  },
  {
    id: 'tokens',
    row: '10:30',
    column: 'loft',
    title: 'Tokens all the way down',
    who: 'Tomás Reyes',
  },
  {
    id: 'lab',
    row: '10:30',
    column: 'boat',
    title: 'Lab: a screen reader in ten minutes',
    who: 'Priya Natarajan',
  },
  {
    id: 'less',
    row: '11:40',
    column: 'hall',
    title: 'Ship less JavaScript',
    who: 'Jonah Feldt',
  },
  {
    id: 'dark',
    row: '11:40',
    column: 'loft',
    title: 'Dark mode is a design system',
    who: 'Sofia Marchetti',
  },
  {
    id: 'clinic',
    row: '11:40',
    column: 'loft',
    title: 'Clinic: bring your color tokens',
    who: 'Ines Varga',
  },
];

const BREAKS = [
  {
    row: '8:30',
    label: 'Doors open, with coffee on the deck',
    icon: 'mug-hot',
  },
  { row: '11:10', label: 'Coffee break', icon: 'mug-hot' },
];

interface Lesson extends TimetableItem {
  title: string;
  color?: 'info' | 'success' | 'warning';
}

const DAYS = [
  { id: 'mon', label: 'Mon 14' },
  { id: 'tue', label: 'Tue 15' },
  { id: 'wed', label: 'Wed 16', current: true, note: 'Early release' },
  { id: 'thu', label: 'Thu 17' },
  { id: 'fri', label: 'Fri 18' },
];

const PERIODS = [
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
].map(time => ({ id: time, label: time }));

const LESSONS: Lesson[] = [
  { id: 'm1', row: '9:00 AM', column: 'mon', title: 'Math', color: 'info' },
  { id: 'm2', row: '10:00 AM', column: 'mon', title: 'Reading' },
  {
    id: 't1',
    row: '9:00 AM',
    column: 'tue',
    title: 'Science',
    color: 'success',
  },
  {
    id: 't2',
    row: '10:00 AM',
    column: 'tue',
    title: 'Art, a double lesson',
    color: 'warning',
    rowSpan: 2,
  },
  { id: 'w1', row: '9:00 AM', column: 'wed', title: 'Math', color: 'info' },
  { id: 'w2', row: '10:00 AM', column: 'wed', title: 'Music' },
  {
    id: 'w3',
    row: '12:00 PM',
    column: 'wed',
    title: 'Early release',
    rowSpan: 2,
    fill: true,
  },
  { id: 'h1', row: '11:00 AM', column: 'thu', title: 'Reading' },
  { id: 'f1', row: '9:00 AM', column: 'fri', title: 'Assembly' },
  {
    id: 'h2',
    row: '2:00 PM',
    column: 'thu',
    title: 'Closed for staff training',
    fill: true,
  },
  { id: 'f2', row: '1:00 PM', column: 'fri', title: 'Games', color: 'success' },
];

// The block on its own: a conference day by room, with breaks across every
// room and two talks sharing a slot; a school week by day, ruled, with
// today's column marked, a double lesson and slots filled to their edges;
// and a timetable with nothing in it. On a phone each folds into a list by
// time: the first names each talk's room, the second lists today alone.
export default function App() {
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="4">
          Timetable
        </Title>
        <Title as="h2" textSize="5">
          By room
        </Title>
        <Box shadow="shadowless" p="0" mb="6" data-sample="rooms">
          <Timetable
            label="Thursday's talks"
            columns={ROOMS}
            rows={TIMES}
            items={TALKS}
            spans={BREAKS}
            renderItem={(talk, { fold }) => (
              <Box p="3" data-item={talk.id} data-fold={fold}>
                <Paragraph textWeight="semibold" mb="1">
                  {talk.title}
                </Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  {talk.who}
                </Paragraph>
              </Box>
            )}
          />
        </Box>
        <Title as="h2" textSize="5">
          By day, ruled
        </Title>
        <Box shadow="shadowless" p="0" mb="6" data-sample="week">
          <Timetable
            label="This week's lessons"
            columns={DAYS}
            rows={PERIODS}
            items={LESSONS}
            phoneColumn="wed"
            ruled
            centered
            stickyTop="0.5rem"
            renderItem={lesson =>
              lesson.fill ? (
                <Notification
                  color="warning"
                  isLight
                  mb="0"
                  data-item={lesson.id}
                >
                  {lesson.title}
                </Notification>
              ) : (
                <Box p="2" shadow="shadowless" data-item={lesson.id}>
                  {lesson.color ? (
                    <Tag color={lesson.color} isLight>
                      {lesson.title}
                    </Tag>
                  ) : (
                    <Span>{lesson.title}</Span>
                  )}
                </Box>
              )
            }
          />
        </Box>
        <Title as="h2" textSize="5">
          With nothing in it
        </Title>
        <Box shadow="shadowless" p="0" data-sample="empty">
          <Timetable
            label="Saturday's classes"
            columns={ROOMS}
            rows={TIMES}
            items={[]}
            renderItem={() => null}
            empty={
              <Notification isLight mb="0">
                No classes match. Clear a filter to see the week.
              </Notification>
            }
          />
        </Box>
      </Container>
    </Section>
  );
}
