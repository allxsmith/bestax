import { Link, useSearchParams } from 'react-router';
import { Block, Button, Icon, SegmentedControl } from '@allxsmith/bestax-bulma';
import { EventList, type EventItem } from '../blocks/event-list';
import { Band } from '../blocks/marketing-kit';
import { AddToCalendar } from '../composites/AddToCalendar';
import { saveEvents } from '../composites/calendar';
import { PageHead } from '../composites/PageHead';
import { EVENTS, KINDS } from '../content';

const MONTHS = [
  ['2026-12', 'December'],
  ['2027-01', 'January'],
  ['2027-04', 'April'],
];

const ALL = 'All';

export function Events() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('kind') ?? ALL;
  const kind = Object.keys(KINDS).includes(asked) ? asked : ALL;
  const shown = EVENTS.filter(({ tag }) => kind === ALL || tag?.label === kind);
  const actions = (event: EventItem) => (
    <>
      {event.note && (
        <Button
          as={Link}
          to="/volunteer"
          size="small"
          aria-label={`Volunteer: ${event.title}`}
        >
          <Icon name="hand" />
          <span>Volunteer</span>
        </Button>
      )}
      <AddToCalendar event={event} />
    </>
  );
  return (
    <>
      <PageHead
        title="Events"
        text="Family nights, fundraisers and meetings for the school year. Everyone is welcome, members or not."
      >
        <Button onClick={() => saveEvents('pta-events.ics', EVENTS)}>
          <Icon name="calendar-plus" />
          <span>Add them all to a calendar</span>
        </Button>
      </PageHead>
      <Band aria-label="Events by month">
        <Block mb="5">
          <SegmentedControl
            aria-label="Kind of event"
            color="primary"
            hasAddons={false}
            value={kind}
            onChange={next =>
              setParams(next === ALL ? {} : { kind: next }, { replace: true })
            }
          >
            {[ALL, ...Object.keys(KINDS)].map(name => (
              <SegmentedControl.Segment key={name} value={name}>
                {name}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Block>
        <EventList
          groups={MONTHS.map(([month, heading]) => ({
            heading,
            items: shown.filter(({ date }) => date?.startsWith(month)),
          })).filter(({ items }) => items.length > 0)}
          actions={actions}
        />
      </Band>
    </>
  );
}
