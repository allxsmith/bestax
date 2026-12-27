import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Box,
  Checkbox,
  Column,
  Columns,
  EventCalendar,
  Icon,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { ClassDialog } from '../composites/ClassDialog';
import { ComingUp } from '../composites/ComingUp';
import { Page } from '../composites/Page';
import {
  CLASS_KINDS,
  comingUp,
  eventsBetween,
  findEvent,
  type ClassKind,
} from '../schedule';

const ALL = Object.keys(CLASS_KINDS) as ClassKind[];

/** The course's calendar, with what's next beside it and a key that filters both. */
export function Schedule() {
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(ALL);
  const [range, setRange] = useState<[start: Date, end: Date]>();
  const events = useMemo(
    () =>
      range
        ? eventsBetween(...range).filter(({ kind }) => shown.includes(kind))
        : [],
    [range, shown]
  );
  // The event that's open is in the address, so a link can point at one.
  const open = (id?: string) =>
    setParams(id ? { event: id } : {}, {
      replace: true,
      preventScrollReset: true,
    });

  return (
    <Page
      title="Schedule"
      text="Live classes, open hours and a new sight every Monday. Times are in your time zone."
    >
      <Columns isDesktop gap="5">
        <Column sizeDesktop="8">
          <EventCalendar
            aria-label="The course’s calendar"
            events={events}
            onRangeChange={(start, end) => setRange([start, end])}
            onEventClick={event => open(event.id)}
            hourFormat="12"
            minTime="10:00"
            maxTime="22:00"
            eventTemplate={(event, { time, layout }) => (
              <span className="noon-event">
                <Icon name={CLASS_KINDS[event.kind].icon} size="small" />
                {/* A month's days hold a short name, and the event's own
                    name and time are in its label and its details. A
                    phone's are too narrow even for that, so the icon
                    stands for them, and the key below names it. */}
                <Span
                  visibilityMobile={layout === 'block' ? undefined : 'hidden'}
                >
                  {layout === 'block'
                    ? `${time} ${event.title}`
                    : CLASS_KINDS[event.kind].short}
                </Span>
              </span>
            )}
            getEventLabel={(event, label) =>
              `${label}, ${CLASS_KINDS[event.kind].label}`
            }
          />
        </Column>
        <Column>
          <Box>
            <Title as="h2" textSize="5" mb="3" id="noon-key">
              What’s on it
            </Title>
            <div role="group" aria-labelledby="noon-key">
              {ALL.map(kind => (
                <Checkbox
                  key={kind}
                  display="flex"
                  alignItems="center"
                  gap="1"
                  mb="2"
                  checked={shown.includes(kind)}
                  onChange={event => {
                    const { checked } = event.target;
                    setShown(now =>
                      checked ? [...now, kind] : now.filter(one => one !== kind)
                    );
                  }}
                >
                  {' '}
                  <Icon name={CLASS_KINDS[kind].icon} size="small" />{' '}
                  {CLASS_KINDS[kind].label}
                </Checkbox>
              ))}
            </div>
          </Box>
          <ComingUp
            events={comingUp(new Date(), 5, shown)}
            onPick={({ id }) => open(id)}
          />
        </Column>
      </Columns>
      <ClassDialog
        event={findEvent(params.get('event'))}
        onClose={() => open()}
      />
    </Page>
  );
}
