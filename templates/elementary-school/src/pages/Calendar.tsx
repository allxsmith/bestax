import { useState } from 'react';
import { Button, Icon, IconButton, Title } from '@allxsmith/bestax-bulma';
import { EventList } from '../blocks/event-list';
import { Band } from '../blocks/marketing-kit';
import { MonthCalendar } from '../blocks/month-calendar';
import { saveEvents } from '../composites/files';
import { PageHead } from '../composites/PageHead';
import { AHEAD, asItem, EVENTS, KINDS, sayDay, TODAY } from '../content';

export function Calendar() {
  const [kinds, setKinds] = useState(Object.keys(KINDS));
  const next = AHEAD.filter(event => kinds.includes(event.kind)).slice(0, 6);
  return (
    <>
      <PageHead
        title="Calendar"
        icon="calendar-days"
        text="School days, days off, early releases and what the PTA has planned, in one place."
        actions={
          <Button
            onClick={() => saveEvents('thimbleberry-calendar.ics', EVENTS)}
          >
            <Icon name="calendar-plus" />
            <span>Add it all to my calendar</span>
          </Button>
        }
      />
      <Band aria-label="The month">
        <MonthCalendar
          events={EVENTS}
          kinds={KINDS}
          today={TODAY}
          defaultMonth={TODAY}
          selectedKinds={kinds}
          onKindsChange={setKinds}
        />
      </Band>
      {next.length > 0 && (
        // On a phone the calendar lists the month itself, these among it.
        <Band
          tone="muted"
          aria-labelledby="next-up"
          className="is-hidden-mobile"
        >
          <Title as="h2" id="next-up" textSize="4" mb="5">
            Next up
          </Title>
          <EventList
            label="Next up"
            layout="cards"
            level="h3"
            items={next.map(asItem)}
            actions={item => (
              <IconButton
                color="ghost"
                aria-label={`Add ${item.title}, ${sayDay(item.date!)}, to your calendar`}
                icon={<Icon name="calendar-plus" />}
                onClick={() =>
                  saveEvents(
                    `${item.id}.ics`,
                    EVENTS.filter(event => event.id === item.id)
                  )
                }
              />
            )}
          />
        </Band>
      )}
    </>
  );
}
