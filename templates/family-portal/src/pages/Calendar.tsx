import { useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  Icon,
  Span,
} from '@allxsmith/bestax-bulma';
import { EventList } from '../blocks/event-list';
import { saveFile } from '../blocks/file-save';
import { MonthCalendar, type CalendarKind } from '../blocks/month-calendar';
import { SectionBox } from '../blocks/section-box';
import { EVENTS, TODAY } from '../data/seed';
import { addDays, shortDay } from '../dates';
import { PageHeader } from '../composites/PageHeader';

const KINDS: Record<string, CalendarKind> = {
  ollie: { label: 'Ollie', color: 'link' },
  mila: { label: 'Mila', color: 'success' },
  school: { label: 'School', color: 'primary' },
  pta: { label: 'PTA', color: 'danger' },
  off: { label: 'No school', color: 'info' },
  early: { label: 'Early release', color: 'warning' },
};

const TOMORROW = addDays(TODAY, 1);

/** Text as iCalendar writes it, with its commas and breaks escaped. */
const escaped = (text: string) =>
  text.replace(/[\\;,]/g, mark => `\\${mark}`).replace(/\n/g, '\\n');

/** The calendar as an .ics file, a day to an event, which any calendar app opens. */
const calendarFile = () =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Thimbleberry Elementary//Family portal//EN',
    ...EVENTS.flatMap(e => [
      'BEGIN:VEVENT',
      `UID:${e.id}@thimbleberry.example`,
      `DTSTAMP:${TODAY.replaceAll('-', '')}T120000Z`,
      `DTSTART;VALUE=DATE:${e.date.replaceAll('-', '')}`,
      `DTEND;VALUE=DATE:${addDays(e.end ?? e.date, 1).replaceAll('-', '')}`,
      `SUMMARY:${escaped([e.title, e.time].filter(Boolean).join(', '))}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n');

export function Calendar() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('month');
  const month = /^\d{4}-\d{2}$/.test(asked ?? '') ? `${asked}-01` : TODAY;
  const running = EVENTS.filter(
    e => e.date <= TOMORROW && (e.end ?? e.date) >= TOMORROW
  );
  return (
    <>
      <PageHeader
        title="Calendar"
        description="School days off, events, and what’s due for Ollie and Mila."
        actions={
          <Button
            onClick={() =>
              saveFile(
                'thimbleberry-families.ics',
                calendarFile(),
                'text/calendar'
              )
            }
          >
            <Icon name="calendar-plus" />
            <Span>Save the calendar</Span>
          </Button>
        }
      />
      <Box mb="5">
        <MonthCalendar
          events={EVENTS}
          kinds={KINDS}
          today={TODAY}
          month={month}
          onMonthChange={next =>
            setParams(
              { month: next.slice(0, 7) },
              { replace: true, preventScrollReset: true }
            )
          }
        />
      </Box>
      <Columns isMultiline>
        <Column sizeTablet="full" sizeDesktop="half">
          <SectionBox icon="star" title={`Tomorrow, ${shortDay(TOMORROW)}`}>
            <EventList
              label="Tomorrow"
              layout="lines"
              tile={false}
              items={running}
            />
          </SectionBox>
        </Column>
        <Column sizeTablet="full" sizeDesktop="half">
          <SectionBox icon="umbrella-beach" title="Days off">
            <DescriptionList>
              <DescriptionList.Item
                label="Winter break"
                value="December 21 to January 1"
              />
              <DescriptionList.Item
                label="School starts again"
                value="Monday, January 4"
              />
              <DescriptionList.Item
                label="Staff day, no school"
                value="Monday, January 18"
              />
              <DescriptionList.Item
                label="Early release"
                value="Every Wednesday at 1:20 PM"
              />
            </DescriptionList>
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}
