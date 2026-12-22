import { DOORS, part, type Show } from '../content';
import { HoldDialog } from './HoldDialog';

/** Holds tickets for a show at its door. */
export function TicketDialog({
  show,
  onClose,
}: {
  show: Show;
  onClose: () => void;
}) {
  return (
    <HoldDialog
      title={`${show.venue}, ${show.city}`}
      line={`${part(show.day, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      })}. Doors ${DOORS}, with ${show.guest}. Pay at the door.`}
      price={show.price}
      unit="ticket"
      held="Give the name at the door, and pay there."
      onClose={onClose}
    />
  );
}
