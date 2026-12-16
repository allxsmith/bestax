import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { formatTime } from '../blocks/booking-form';
import { nextOpening } from '../schedule';

const dayWord = (offset: number, day: Date) =>
  offset === 0
    ? 'Today'
    : offset === 1
      ? 'Tomorrow'
      : day.toLocaleDateString('en-US', { weekday: 'long' });

/** The soonest open time, under the hero's picture, a click from the booking form. */
export function NextVisit() {
  const next = nextOpening();
  if (!next) return null;
  return (
    <Box mt="4">
      <Flex alignItems="center" gap="3">
        <IconTile name="calendar-check" tone="success" />
        <Block mb="0" flexGrow="1">
          <Paragraph textSize="7" textColor="grey">
            Next free visit
          </Paragraph>
          <Strong>
            {dayWord(next.offset, next.day)}, {formatTime(next.time)}
          </Strong>
        </Block>
        <Button
          as={Link}
          to="/book"
          state={{ start: { day: next.day, time: next.time } }}
          size="small"
          color="primary"
          isOutlined
        >
          <span>Take it</span>
          <Icon name="arrow-right" />
        </Button>
      </Flex>
    </Box>
  );
}
