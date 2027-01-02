import { useMemo } from 'react';
import {
  Calendar,
  Icon,
  IconButton,
  Modal,
  Paragraph,
  Popover,
} from '@allxsmith/bestax-bulma';
import { fromDate, toDate } from './days';

/**
 * A calendar that knows which days a channel has messages on, and goes there.
 * It hangs from its own button, or on a phone stands over the page, opened
 * from the menu there.
 */
export function DayPicker({
  days,
  today,
  picked,
  isOpen,
  onOpenChange,
  onPick,
  isOverPage,
}: {
  /** The dates with messages, as 2027-01-08. */
  days: Set<string>;
  today: string;
  picked?: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onPick: (day: string) => void;
  isOverPage: boolean;
}) {
  const [min, max] = useMemo(
    () => [[...days].sort()[0] ?? today, today].map(toDate),
    [days, today]
  );
  const calendar = (
    <>
      <Calendar
        key={picked ?? today}
        aria-label="Days in this channel"
        locale="en-US"
        value={toDate(picked ?? today)}
        min={min}
        max={max}
        shouldDisableDate={date => !days.has(fromDate(date))}
        dayTemplate={date =>
          days.has(fromDate(date)) && (
            <span className="day-picker-dot" aria-hidden="true" />
          )
        }
        onChange={date => {
          // A click on the day that's already picked clears it, and still
          // means that day here.
          onPick(date ? fromDate(date) : (picked ?? today));
        }}
      />
      <Paragraph textSize="7" className="is-quiet" mt="2" mb="0">
        Days with a dot have messages here.
      </Paragraph>
    </>
  );
  if (isOverPage)
    return (
      <Modal
        active={isOpen}
        onClose={() => onOpenChange(false)}
        aria-label="Jump to a day"
      >
        <div className="day-picker day-picker-over">{calendar}</div>
      </Modal>
    );
  return (
    <Popover
      open={isOpen}
      onOpenChange={onOpenChange}
      position="bottom-right"
      trapFocus
      ariaLabel="Jump to a day"
      contentClassName="day-picker"
      trigger={
        <IconButton
          color="ghost"
          icon={<Icon name="calendar-day" />}
          aria-label="Jump to a day"
        />
      }
    >
      <Popover.Body>{calendar}</Popover.Body>
    </Popover>
  );
}
