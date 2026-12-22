import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import type { EventItem } from '../blocks/event-list';
import { saveEvents } from './calendar';

/** Saves one event as a calendar file. */
export function AddToCalendar({ event }: { event: EventItem }) {
  return (
    <IconButton
      color="ghost"
      aria-label={`Add ${event.title} to your calendar`}
      icon={<Icon name="calendar-plus" />}
      onClick={() => saveEvents(`${event.id}.ics`, [event])}
    />
  );
}
