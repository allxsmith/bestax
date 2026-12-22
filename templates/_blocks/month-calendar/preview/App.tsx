import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { Container, LocaleProvider, Section } from '@allxsmith/bestax-bulma';
import {
  MonthCalendar,
  type CalendarEvent,
  type CalendarKind,
} from './blocks/month-calendar';

const KINDS: Record<string, CalendarKind> = {
  class: { label: 'Classes', color: 'primary' },
  show: { label: 'Shows', color: 'danger' },
  closed: { label: 'Closed', color: 'grey' },
  early: { label: 'Closing early', color: 'warning' },
};

const EVENTS: CalendarEvent[] = [
  {
    id: 'glaze',
    date: '2026-12-02',
    title: 'Glazing night',
    to: '/classes/glazing',
    kind: 'class',
    time: '6:00 PM',
    place: 'Kiln room',
  },
  {
    id: 'wheel',
    date: '2026-12-08',
    title: 'First time at the wheel',
    kind: 'class',
    time: '5:30 PM',
    place: 'Studio',
  },
  {
    id: 'show',
    date: '2026-12-10',
    end: '2026-12-15',
    title: 'Winter pot show',
    kind: 'show',
    time: '10:00 to 5:00',
    place: 'Front room',
  },
  {
    id: 'talk',
    date: '2026-12-12',
    title: 'Potter’s talk',
    kind: 'show',
    time: '2:00 PM',
    place: 'Front room',
  },
  {
    id: 'kids',
    date: '2026-12-12',
    title: 'Family clay morning',
    kind: 'class',
    time: '9:30 AM',
    place: 'Studio',
  },
  {
    id: 'sale',
    date: '2026-12-12',
    title: 'Seconds sale',
    kind: 'show',
    time: '11:00 AM',
    place: 'Yard',
  },
  {
    id: 'raku',
    date: '2026-12-12',
    title: 'Raku firing',
    kind: 'class',
    time: '4:00 PM',
    place: 'Yard',
  },
  {
    id: 'hand',
    date: '2026-12-16',
    title: 'Hand building',
    kind: 'class',
    time: '6:00 PM',
    status: 'moved',
  },
  {
    id: 'throw',
    date: '2026-12-17',
    title: 'Throwing big bowls',
    kind: 'class',
    time: '6:00 PM',
    status: 'cancelled',
  },
  { id: 'early', date: '2026-12-18', title: 'Closing at 2:00', kind: 'early' },
  {
    id: 'break',
    date: '2026-12-21',
    end: '2027-01-01',
    title: 'Winter break',
    kind: 'closed',
  },
  // A busy start to a week, whose fourth event has a day to itself.
  {
    id: 'fire',
    date: '2027-01-04',
    end: '2027-01-05',
    title: 'Big firing',
    kind: 'class',
  },
  {
    id: 'glazes',
    date: '2027-01-04',
    end: '2027-01-05',
    title: 'Mixing glazes',
    kind: 'class',
  },
  {
    id: 'clay',
    date: '2027-01-04',
    end: '2027-01-05',
    title: 'Clay delivery',
    kind: 'closed',
  },
  {
    id: 'open',
    date: '2027-01-05',
    end: '2027-01-07',
    title: 'Open studio',
    kind: 'show',
  },
];

// `?locale=de` shows the month in another locale.
const LOCALE =
  new URLSearchParams(window.location.search).get('locale') ?? undefined;

// The block on its own, as an invented pottery studio's month.
export default function App() {
  const [day, setDay] = useState<string>();
  return (
    <LocaleProvider locale={LOCALE}>
      <MemoryRouter>
        <Section>
          <Container>
            <MonthCalendar
              events={EVENTS}
              kinds={KINDS}
              today="2026-12-16"
              defaultMonth="2026-12-01"
              selectedDay={day}
              onDayClick={setDay}
            />
          </Container>
        </Section>
      </MemoryRouter>
    </LocaleProvider>
  );
}
