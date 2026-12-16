import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  EmptyState,
  Flex,
  Icon,
  Notification,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { nearestTables } from '../schedule';

const weekday = (day: Date) =>
  day.toLocaleDateString('en-US', { weekday: 'long' });

const short = (day: Date) =>
  day.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric' });

/**
 * What a day with no table left shows in the reservation form: the nearest
 * open tables on the days after it, and the waitlist. A real site would add
 * the guest to its waitlist here; the template says they're on it.
 */
export function FullDay({ day, last }: { day: Date; last: Date }) {
  const navigate = useNavigate();
  const [listed, setListed] = useState(false);
  const tables = nearestTables(day, last);
  return (
    <EmptyState
      size="small"
      icon={<Icon name="calendar-xmark" />}
      title={`${weekday(day)} is fully booked`}
      description="Join the waitlist and we text you if a table opens. Or try one of these:"
    >
      <Flex flexDirection="column" gap="2">
        {tables.map(table => (
          <Button
            key={table.day.toDateString()}
            size="small"
            isFullwidth
            onClick={() =>
              navigate('/reserve', {
                state: { start: { day: table.day, time: table.time } },
              })
            }
          >
            <Icon name="clock" />
            <span>
              {short(table.day)}, {formatTime(table.time)}
            </span>
          </Button>
        ))}
        {listed ? (
          <Notification color="success" isLight role="status" p="3" mb="0">
            You're on the waitlist for {weekday(day)}.
          </Notification>
        ) : (
          <Button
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
