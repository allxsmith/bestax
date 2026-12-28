import { useState } from 'react';
import { Button, EmptyState, Flex, Icon } from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { formatTime } from '../blocks/booking-form';
import { nearestTables } from '../schedule';

const weekday = (day: Date) =>
  day.toLocaleDateString('en-US', { weekday: 'long' });

/** "Sunday 20": the weekday, then the date. */
const short = (day: Date) => `${weekday(day)} ${day.getDate()}`;

/**
 * What a day with no table left shows in the reservation form: the nearest
 * open tables on the days after it, which `pick` moves the form to, and the
 * waitlist. Today, once the last table has gone, there's no waitlist to
 * join. A real site would add the guest to its waitlist here; the template
 * says they're on it.
 */
export function FullDay({
  day,
  last,
  pick,
}: {
  day: Date;
  last: Date;
  pick: (day: Date, time: string) => void;
}) {
  const [listed, setListed] = useState(false);
  const tables = nearestTables(day, last);
  const today = day.toDateString() === new Date().toDateString();
  return (
    <EmptyState
      size="small"
      icon={<Icon name="calendar-xmark" />}
      title={
        today ? 'No more tables tonight' : `${weekday(day)} is fully booked`
      }
      description={
        today
          ? 'The bar keeps seats for walk-ins until 9 PM. Or try one of these:'
          : 'Join the waitlist and we text you if a table opens. Or try one of these:'
      }
    >
      <Flex flexDirection="column" gap="2">
        {tables.map(table => (
          <Button
            key={table.day.toDateString()}
            type="button"
            size="small"
            isFullwidth
            onClick={() => pick(table.day, table.time)}
          >
            <Icon name="clock" />
            <span>
              {short(table.day)}, {formatTime(table.time)}
            </span>
          </Button>
        ))}
        {today ? null : listed ? (
          <PaleNotice color="success" role="status" p="3" mb="0">
            You're on the waitlist for {weekday(day)}.
          </PaleNotice>
        ) : (
          <Button
            type="button"
            color="primary"
            size="small"
            isFullwidth
            onClick={() => setListed(true)}
          >
            <Icon name="bell" />
            <span>Join the waitlist for {weekday(day)}</span>
          </Button>
        )}
      </Flex>
    </EmptyState>
  );
}
